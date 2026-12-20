import { createHash } from 'node:crypto';
import { performance } from 'node:perf_hooks';
import { Files } from '../shared/files';
import { isMissingPathError } from '../shared/errors';
import type { WatchrStats, FileSystemEvent } from '@d1g1tal/watchr';
import type { AbsolutePath, Closable } from '../shared/types';
import type { PendingFileChange } from './types';

type ContentChangeSnapshot = { size: number; modifiedTimeMs: number };
type ContentChangeState = { digest: string; stats?: ContentChangeSnapshot };

interface QueuedPendingChange extends PendingFileChange {
	version: number;
}

const ordinaryChangeDelayMs = 25;

/** Inputs needed to filter watcher events and dispatch serial rebuilds. */
export type RebuildQueueOptions = {
	renameTimeoutMs: number;
	sourceText: (path: AbsolutePath) => string | undefined;
	rebuild: (changes: ReadonlyArray<PendingFileChange>) => Promise<void>;
	/** Reports a failed rebuild attempt (change collection or the rebuild callback); the queue stays usable and keeps scheduling later changes. */
	onError: (error: unknown) => void;
};

const pendingChangeKey = (event: FileSystemEvent, path: AbsolutePath): string => `${event}:${path}`;
const isRenameSuppressedEvent = (event: FileSystemEvent): boolean => event === 'change' || event === 'add' || event === 'addDir' || event === 'unlink' || event === 'unlinkDir';
const isRenameEventFilter = ({ event, nextPath }: PendingFileChange) => nextPath !== undefined && isRenameEvent(event);
const hasRenameChanges = (changes: ReadonlyArray<PendingFileChange>): boolean => changes.some(isRenameEventFilter);

/**
 * Returns whether a watcher event renames a file or directory.
 * @param event - Watcher event type
 */
export function isRenameEvent(event: FileSystemEvent): event is 'rename' | 'renameDir' {
	return event === 'rename' || event === 'renameDir';
}

/**
 * Formats the observed watcher-change summary for rebuild logging.
 * @param changes - Filtered watcher changes that will be applied to the rebuild
 */
export function formatPendingChangeSummary(changes: ReadonlyArray<PendingFileChange>): string {
	let renamedFiles = 0;
	for (const change of changes) {
		if (isRenameEventFilter(change)) { renamedFiles++ }
	}

	if (renamedFiles > 0) { return `${renamedFiles} file${renamedFiles === 1 ? '' : 's'} renamed detected.` }

	return `${changes.length} file change${changes.length === 1 ? '' : 's'} detected.`;
}

/** Owns watcher-event deduplication, content filtering, and serial rebuild scheduling. */
export class RebuildQueue implements Closable, Disposable {
	#rebuildDispatch: NodeJS.Timeout | undefined;
	#rebuildDispatchUsesRenameDelay = false;
	#renameCycleTimer: NodeJS.Timeout | undefined;
	#renameCycleDeadline = 0;
	#queueRevision = 0;
	#dispatchRevision = 0;
	#rebuildInFlight = false;
	#rebuildPending = false;
	#stopped = false;
	/** Confirmed changes collected by a rebuild attempt that yielded to newer events; replayed by the next attempt. */
	#deferredChanges: QueuedPendingChange[] = [];
	readonly #options: RebuildQueueOptions;
	readonly #renameCyclePaths = new Set<AbsolutePath>();
	readonly #pendingChanges = new Map<string, QueuedPendingChange>();
	readonly #pendingChangeKeysByPath = new Map<AbsolutePath, string>();
	readonly #pendingChangeStats = new Map<AbsolutePath, ContentChangeSnapshot>();
	readonly #pendingChangeVersions = new Map<AbsolutePath, number>();
	readonly #contentStates = new Map<AbsolutePath, ContentChangeState>();

	/**
	 * Creates a queue with the watcher rename-pairing timeout and project callbacks.
	 * @param options - Rename timeout, source-text lookup, and asynchronous rebuild callback
	 */
	constructor(options: RebuildQueueOptions) {
		this.#options = options;
	}

	/**
	 * Enqueues a watcher event, retaining the latest metadata for each path.
	 * Follow-up events for renamed paths are suppressed without dropping unrelated changes.
	 * @param event - Watcher event type
	 * @param stats - Watcher file stats snapshot
	 * @param path - Absolute path of changed file
	 * @param nextPath - Absolute rename target when applicable
	 */
	enqueue(event: FileSystemEvent, stats: WatchrStats | undefined, path: AbsolutePath, nextPath?: AbsolutePath): void {
		if (this.#stopped) { return }

		const renameCycleActive = this.#isRenameCycleActive();
		const followsActiveRename = this.#renameCyclePaths.has(path) || (nextPath !== undefined && this.#renameCyclePaths.has(nextPath));

		if (followsActiveRename && (this.#rebuildInFlight || renameCycleActive)) { return }

		if (!renameCycleActive && this.#renameCyclePaths.size > 0) { this.#renameCyclePaths.clear() }

		if (isRenameEvent(event)) {
			this.#activateRenameCycle();
			this.#renameCyclePaths.add(path);

			if (nextPath !== undefined) { this.#renameCyclePaths.add(nextPath) }
		} else if (this.#renameCyclePaths.has(path) || (nextPath !== undefined && this.#renameCyclePaths.has(nextPath))) {
			return;
		}

		const version = (this.#pendingChangeVersions.get(path) ?? 0) + 1;
		this.#pendingChangeVersions.set(path, version);

		if (stats !== undefined) {
			this.#pendingChangeStats.set(path, { size: stats.size, modifiedTimeMs: stats.modifiedTimeMs });
		} else {
			this.#pendingChangeStats.delete(path);
		}

		const relatedKeys = new Set<string>();
		const pathKey = this.#pendingChangeKeysByPath.get(path);

		if (pathKey !== undefined) { relatedKeys.add(pathKey) }

		if (nextPath !== undefined) {
			const nextPathKey = this.#pendingChangeKeysByPath.get(nextPath);

			if (nextPathKey !== undefined) { relatedKeys.add(nextPathKey) }
		}

		if (isRenameSuppressedEvent(event)) {
			for (const relatedKey of relatedKeys) {
				if (this.#pendingChanges.get(relatedKey)?.nextPath !== undefined) { return }
			}
		}

		for (const key of relatedKeys) { this.#deletePendingChange(key) }

		const key = pendingChangeKey(event, path);

		this.#pendingChanges.set(key, { event, path, nextPath, version });
		this.#pendingChangeKeysByPath.set(path, key);

		if (nextPath !== undefined) { this.#pendingChangeKeysByPath.set(nextPath, key) }

		this.#queueRevision++;
		this.#requestRebuild();
	}

	/** Permanently closes the queue and synchronously cancels delayed dispatch. */
	close(): void {
		this.#stopped = true;

		if (this.#rebuildDispatch !== undefined) {
			clearTimeout(this.#rebuildDispatch);
			this.#rebuildDispatch = undefined;
		}

		this.#rebuildDispatchUsesRenameDelay = false;

		if (this.#renameCycleTimer !== undefined) {
			clearTimeout(this.#renameCycleTimer);
			this.#renameCycleTimer = undefined;
		}

		this.#rebuildPending = false;
	}

	/** Stops future work; retained state remains until the owner drains and disposes the queue. */
	stop(): void {
		this.close();
	}

	/** Stops future work and releases retained state without waiting for active callbacks or reads. */
	[Symbol.dispose](): void {
		this.close();
		this.clear();
	}

	/** Releases retained state after the owner has stopped the queue and drained its build. */
	clear(): void {
		this.#renameCyclePaths.clear();
		this.#queueRevision = 0;
		this.#dispatchRevision = 0;
		this.#pendingChangeStats.clear();
		this.#pendingChangeVersions.clear();
		this.#pendingChangeKeysByPath.clear();
		this.#contentStates.clear();
		this.#pendingChanges.clear();
		this.#deferredChanges = [];
	}

	/**
	 * Transfers rename content state or forgets an unlink once the project applies that operation.
	 * The owner acknowledges renames after context invalidation and unlinks only when removing a root.
	 * @param change - Applied rename or root unlink
	 */
	markApplied(change: PendingFileChange): void {
		if (this.#stopped) { return }

		const { event, path, nextPath } = change;

		if (nextPath !== undefined && isRenameEvent(event)) {
			const previousState = this.#contentStates.get(path);
			if (previousState !== undefined) {
				this.#contentStates.delete(path);
				this.#contentStates.set(nextPath, previousState);
			}
		} else if (event === 'unlink') {
			this.#contentStates.delete(path);
		}
	}

	/**
	 * Removes a queued change and its path-index entries.
	 * @param key - Pending-change map key to remove
	 */
	#deletePendingChange(key: string) {
		const change = this.#pendingChanges.get(key);

		if (change === undefined) { return }

		this.#pendingChanges.delete(key);

		if (this.#pendingChangeKeysByPath.get(change.path) === key) { this.#pendingChangeKeysByPath.delete(change.path) }

		if (change.nextPath !== undefined && this.#pendingChangeKeysByPath.get(change.nextPath) === key) { this.#pendingChangeKeysByPath.delete(change.nextPath) }
	}

	/** Starts or extends the suppression window for follow-up edits to renamed paths. */
	#activateRenameCycle() {
		if (this.#stopped) { return }

		const timeoutMs = this.#options.renameTimeoutMs;
		this.#renameCycleDeadline = performance.now() + timeoutMs;

		if (this.#renameCycleTimer !== undefined) { clearTimeout(this.#renameCycleTimer) }

		this.#renameCycleTimer = setTimeout(() => {
			if (!this.#isRenameCycleActive()) {
				this.#renameCyclePaths.clear();
				this.#renameCycleTimer = undefined;
			}
		}, timeoutMs + 1);
	}

	/** Returns whether the rename suppression deadline has not yet passed. */
	#isRenameCycleActive() {
		return performance.now() <= this.#renameCycleDeadline;
	}

	/** Returns whether the work needs Watchr's rename-pairing window instead of the ordinary edit delay. */
	#usesRenameDelay(): boolean {
		if (this.#isRenameCycleActive() || this.#deferredChanges.some(({ event }) => event !== 'change')) { return true }

		for (const { event } of this.#pendingChanges.values()) {
			if (event !== 'change') { return true }
		}

		return false;
	}

	/** Queues one rebuild; ordinary edits never reset an already scheduled short timer. */
	#requestRebuild() {
		if (this.#stopped) { return }

		if (this.#rebuildInFlight) {
			this.#rebuildPending = true;
			return;
		}

		if (!this.#hasPendingWork()) { return }

		const usesRenameDelay = this.#usesRenameDelay();

		if (this.#rebuildDispatch !== undefined) {
			if (!this.#isRenameCycleActive() && (!usesRenameDelay || this.#rebuildDispatchUsesRenameDelay)) { return }

			clearTimeout(this.#rebuildDispatch);
			this.#rebuildDispatch = undefined;
		}

		this.#rebuildDispatchUsesRenameDelay = usesRenameDelay;
		this.#rebuildDispatch = setTimeout(() => {
			this.#rebuildDispatch = undefined;
			this.#rebuildDispatchUsesRenameDelay = false;
			this.#dispatchRevision = this.#queueRevision;
			void this.#triggerRebuild(this.#dispatchRevision);
		}, usesRenameDelay ? this.#options.renameTimeoutMs + 1 : ordinaryChangeDelayMs);
	}

	/**
	 * Waits one event-loop turn and confirms the queue has not changed.
	 * @param expectedRevision - Queue revision captured after collection
	 */
	async #awaitQueueStability(expectedRevision: number): Promise<boolean> {
		await new Promise<void>((resolve) => setImmediate(resolve));

		return this.#queueRevision === expectedRevision;
	}

	/**
	 * Drains and stabilizes pending events before invoking the serial rebuild callback.
	 * @param expectedRevision - Queue revision captured at dispatch
	 */
	async #triggerRebuild(expectedRevision: number) {
		if (this.#stopped || !this.#hasPendingWork()) { return }

		if (this.#queueRevision !== expectedRevision) { return this.#requestRebuild() }

		if (this.#rebuildInFlight) {
			this.#rebuildPending = true;

			return;
		}

		this.#rebuildInFlight = true;
		let includesRenameChange = false;

		try {
			const pendingFileChanges = await this.#collectPendingFileChanges();

			// If the queue changed during collection, schedule another rebuild to catch any new changes.
			if (this.#stopped) { return }

			includesRenameChange = hasRenameChanges(pendingFileChanges);

			if (includesRenameChange) { this.#activateRenameCycle() }

			const settledRevision = this.#queueRevision;
			if (settledRevision !== expectedRevision && this.#pendingChanges.size > 0) {
				this.#deferredChanges = pendingFileChanges;

				return this.#requestRebuild();
			}

			if (pendingFileChanges.length === 0) { return }

			const stable = await this.#awaitQueueStability(settledRevision);

			// If the queue changed during the rebuild, schedule another rebuild to catch any new changes.
			if (this.#stopped) { return }

			if (!stable) {
				this.#deferredChanges = pendingFileChanges;

				return this.#requestRebuild();
			}

			await this.#options.rebuild(pendingFileChanges);
		} catch (error) {
			// Dispatched with `void`, so a rejection here would be unhandled; report it and let the finally block keep the queue running
			this.#options.onError(error);
		} finally {
			this.#rebuildInFlight = false;

			if (includesRenameChange) { this.#activateRenameCycle() }

			if (!this.#isRenameCycleActive()) { this.#renameCyclePaths.clear() }

			if (this.#rebuildPending) {
				this.#rebuildPending = false;
				this.#requestRebuild();
			}
		}
	}

	/** Returns whether queued or deferred changes still need a rebuild. */
	#hasPendingWork() {
		return this.#pendingChanges.size > 0 || this.#deferredChanges.length > 0;
	}

	/**
	 * Drains queued watcher events, including events arriving during content hashing.
	 * Changes deferred by an earlier yielded attempt come first, minus plain content changes superseded by a newer event for the same path.
	 */
	async #collectPendingFileChanges() {
		const deferredChanges = this.#deferredChanges;
		this.#deferredChanges = [];

		const pendingFileChanges: QueuedPendingChange[] = [];

		while (this.#pendingChanges.size > 0) {
			const queuedChanges = [ ...this.#pendingChanges.values() ];

			this.#pendingChanges.clear();
			this.#pendingChangeKeysByPath.clear();

			for (const change of queuedChanges) {
				const modified = await this.#isContentModified(change);

				if (this.#stopped) { return [] }

				if (modified) { pendingFileChanges.push(change) }
			}
		}

		if (deferredChanges.length === 0) { return pendingFileChanges }

		const touchedPaths = new Set<AbsolutePath>();
		for (const { path } of pendingFileChanges) { touchedPaths.add(path) }

		const changes: QueuedPendingChange[] = [];
		for (const change of deferredChanges) {
			if (change.nextPath !== undefined || change.event !== 'change' || !touchedPaths.has(change.path)) { changes.push(change) }
		}

		for (const change of pendingFileChanges) { changes.push(change) }

		return changes;
	}

	/**
	 * Filters unchanged size/mtime or bytes, ignoring superseded hashes and missing paths.
	 * Size changes bypass hashing; other read failures remain meaningful changes.
	 * @param change - Versioned pending watcher event
	 */
	async #isContentModified(change: QueuedPendingChange) {
		const { event, path, nextPath, version } = change;

		if (nextPath !== undefined || event !== 'change') { return true }

		try {
			if (this.#pendingChangeVersions.get(path) !== version) { return false }

			const stats = this.#pendingChangeStats.get(path);
			const previousState = this.#contentStates.get(path);

			if (stats?.size !== undefined && stats.modifiedTimeMs !== undefined && previousState?.stats?.size === stats.size && previousState.stats.modifiedTimeMs === stats.modifiedTimeMs) {
				if (this.#pendingChangeVersions.get(path) === version) { this.#pendingChangeStats.delete(path) }

				return false;
			}

			if (stats?.size !== undefined && previousState?.stats?.size !== undefined && previousState.stats.size !== stats.size) {
				this.#contentStates.set(path, { digest: previousState.digest, stats });

				if (this.#pendingChangeVersions.get(path) === version) { this.#pendingChangeStats.delete(path) }

				return true;
			}

			const digest = createHash('sha1').update(await Files.read(path)).digest('hex');

			if (this.#stopped || this.#pendingChangeVersions.get(path) !== version) { return false }

			if (previousState === undefined) {
				const sourceText = this.#options.sourceText(path);

				if (sourceText !== undefined && digest === createHash('sha1').update(sourceText).digest('hex')) {
					this.#contentStates.set(path, { digest, stats });
					this.#pendingChangeStats.delete(path);

					return false;
				}
			}

			this.#contentStates.set(path, { digest, stats });
			this.#pendingChangeStats.delete(path);

			return previousState === undefined || previousState.digest !== digest;
		} catch (error) {
			if (this.#stopped) { return false }

			if (isMissingPathError(error)) {
				if (this.#pendingChangeVersions.get(path) === version) { this.#pendingChangeStats.delete(path) }

				return false;
			}

			if (this.#pendingChangeVersions.get(path) === version) { this.#pendingChangeStats.delete(path) }

			return true;
		}
	}
}