import { setTimeout as delay } from 'node:timers/promises';
import { Logger } from '../logging/logger';
import type { Closable } from '../shared/types';

const sigintCleanupTimeoutMs = 5000;
const ProcessEvent = {
	beforeExit: 'beforeExit',
	sigint: 'SIGINT',
	uncaughtException: 'uncaughtException'
} as const;

/**
 * Manages process events and allows registering closeable classes to be closed on exit.
 * Importing this module has no side effects on the host process; the CLI opts in with {@link ProcessManager.install}.
 */
class ProcessManager implements Closable, Disposable {
	#listeners: DisposableStack | undefined;
	#hasHandledExit = false;
	readonly #closeableClasses: Closable[] = [];

	/**
	 * Attaches the beforeExit, SIGINT and uncaught-exception handlers to the process. Idempotent.
	 * Intended for the command-line entry point: the handlers close registered resources, and exit the process on SIGINT (0) and uncaught exceptions (99).
	 */
	install(): void {
		if (this.#listeners !== undefined) { return }

		this.#hasHandledExit = false;
		this.#listeners = new DisposableStack();

		for (const [ event, listener ] of [ [ ProcessEvent.beforeExit, this.#handleBeforeExit ], [ ProcessEvent.sigint, this.#consoleExit ], [ ProcessEvent.uncaughtException, this.#handleUncaughtException ] ] as const) {
			process.addListener(event, listener);
			this.#listeners.defer(() => process.removeListener(event, listener));
		}
	}

	/**
	 * Adds a closeable class to be closed on exit.
	 * @param closeable The closeable class to add.
	 */
	addCloseable(closeable: Closable): void {
		this.#closeableClasses.push(closeable);
	}

	/**
	 * Removes a previously added closeable so it is no longer retained or closed on exit.
	 * No-op if the closeable was not registered.
	 * @param closeable The closeable class to remove.
	 */
	removeCloseable(closeable: Closable): void {
		const index = this.#closeableClasses.indexOf(closeable);
		if (index !== -1) { this.#closeableClasses.splice(index, 1) }
	}

	/** Detaches process listeners and releases registrations without closing registered resources. */
	close(): void {
		this.#closeableClasses.length = 0;
		this.#listeners?.dispose();
		this.#listeners = undefined;
	}

	/** Detaches the manager when a `using` scope ends; does not close registered resources. */
	[Symbol.dispose](): void {
		this.close();
	}

	/** Starts cleanup while the event loop can still process asynchronous close operations. */
	#handleBeforeExit = () => {
		if (this.#hasHandledExit) { return }

		this.#hasHandledExit = true;
		void this.#runCleanup().catch((error: unknown) => Logger.error('Error while closing resource...', Error.isError(error) ? error.stack : error));
	};

	/** Handles SIGINT (ctrl+c) */
	#consoleExit = () => {
		if (this.#hasHandledExit) { return }

		this.#hasHandledExit = true;

		// Exit gracefully so package managers do not report a failed lifecycle when a user stops watch mode.
		void Promise.race([ this.#runCleanup(), delay(sigintCleanupTimeoutMs, undefined, { ref: false }) ]).then(() => process.exit(0), (error: unknown) => {
			Logger.error('Error while closing resource...', Error.isError(error) ? error.stack : error);
			process.exit(0);
		});
	};

	/** Performs closeable cleanup and detaches process listeners. */
	async #runCleanup() {
		const pendingCleanup: Promise<void>[] = [];

		// Iterate over all registered closeable resources and attempt to close them.
		// Use a copy of the array to avoid issues if closeable resources are removed during iteration.
		for (const [ index, closeable ] of [ ...this.#closeableClasses ].entries()) {
			const resourceLabel = `${closeable.constructor.name || 'anonymous resource'} #${index + 1}`;

			try {
				const result = closeable.close();

				if (result !== undefined) {
					pendingCleanup.push(result.catch((error: unknown) => Logger.error(`Error while closing ${resourceLabel}...`, Error.isError(error) ? error.stack : error)));
				}
			} catch (error) { Logger.error(`Error while closing ${resourceLabel}...`, Error.isError(error) ? error.stack : error) }
		}

		this.close();
		await Promise.all(pendingCleanup);
	}

	/**
	 * Handles uncaught exceptions and exits the process.
	 * @param e The error that was uncaught.
	 */
	#handleUncaughtException = (e: Error) => {
		Logger.error('Uncaught Exception...', e.stack);
		if (this.#hasHandledExit) { process.exit(99) }

		this.#hasHandledExit = true;

		// Attempt to run cleanup before exiting.
		void Promise.race([ this.#runCleanup(), delay(sigintCleanupTimeoutMs) ]).then(() => process.exit(99), (error: unknown) => {
			Logger.error('Error while closing resource...', Error.isError(error) ? error.stack : error);
			process.exit(99);
		});
	};
}

const processManager: ProcessManager = new ProcessManager();

export { processManager };