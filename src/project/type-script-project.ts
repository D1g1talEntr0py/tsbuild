import { Files } from '../shared/files';
import { Paths } from '../shared/paths';
import { API } from 'typescript/sync';
import { Logger } from '../logging/logger';
import { alwaysUndefined, defaultOutDirectory } from '../shared/constants';
import { PerformancePhase } from '../logging/performance-phase';
import { toEsTarget } from './compiler-options';
import { TextFormat } from '../logging/text-formatter';
import { bundleDeclarations } from '../dts/declaration-bundler';
import { closeOnExit } from '../decorators/close-on-exit';
import { flushPerformanceLog, logPerformance } from '../decorators/performance-logger';
import { setBuildOutputStyle } from '../decorators/build-context';
import { BuildError, ConfigurationError } from '../shared/errors';
import { dedupeDiagnostics, handleTypeErrors } from './diagnostics';
import { resolveConfiguration } from './configuration';
import { OutputPathValidator } from './output-paths';
import { EsbuildRunner } from './esbuild-runner';
import { CompilationContext } from './compilation-context';
import { ProjectWatcher, type FileSystemEventHandler } from '../watch/project-watcher';
import { RebuildQueue, formatPendingChangeSummary, isRenameEvent } from '../watch/rebuild-queue';
import { FileManager } from '../dts/file-manager';
import { processManager } from '../runtime/process-manager';
import { normalizeEntryPoints, resolveEntryPoints, updateEntryPoints } from './entry-points';
import type { SourceDeclaration } from '../dts/types';
import type { Closable, WrittenFile, AbsolutePath, RelativePath, Path, EntryPoints, VoidFunction } from '../shared/types';
import type { ProjectBuildConfiguration, TypeScriptConfiguration, ProjectOptions } from './types';
import type { PendingFileChange } from '../watch/types';

const defaultCloseTimeoutMs = 5000;
const tsLogo = TextFormat.bgBlue(TextFormat.bold(TextFormat.whiteBright(' TS ')));

/**
 * Unwraps a disposal stack failure chain, where each later failure wraps the earlier ones as `suppressed`.
 * @param error The error thrown by `AsyncDisposableStack.disposeAsync()`.
 * @returns The first failure that occurred during disposal.
 */
const earliestDisposalError = (error: unknown): unknown => error instanceof SuppressedError ? earliestDisposalError(error.suppressed) : error;

/** Class representing a TypeScript project */
@closeOnExit
export class TypeScriptProject implements Closable, AsyncDisposable {
	#activeBuilds = 0;
	#closed = false;
	#entryPoints?: EntryPoints<AbsolutePath>;
	#closePromise?: Promise<void>;
	#buildCompletion?: Promise<void>;
	#buildDependencies?: ReadonlySet<RelativePath>;
	#resolveBuildCompletion?: VoidFunction;
	readonly #api: API;
	readonly #directory: AbsolutePath;
	readonly #fileManager: FileManager;
	readonly #projectWatcher: ProjectWatcher;
	readonly #compilationContext: CompilationContext;
	readonly #rebuildQueue: RebuildQueue;
	readonly #esbuildRunner: EsbuildRunner;
	readonly #outputPathValidator: OutputPathValidator;
	readonly #configuration: TypeScriptConfiguration;
	readonly #buildConfiguration: ProjectBuildConfiguration;
	readonly #configuredEntryPoints: EntryPoints<Path>;
	/** Owns compiler state and synchronous project resources; disposed after build and asynchronous cleanup have drained */
	readonly #resources = new DisposableStack();
	/** Project-lifetime detached ASTs keyed by the exact preprocessed declaration text and path. */
	readonly #declarationSourceFiles = new Map<AbsolutePath, SourceDeclaration>();
	/** Local TypeScript plugin dependencies discovered via the tsnode plugin scope (the plugin module and anything it imports) */
	readonly #pluginDependencies = new Set<RelativePath>();

	/**
	 * Creates a TypeScript project and prepares it for building/bundling.
	 * @param directory - Project root directory (defaults to current working directory)
	 * @param options - Project options to merge with tsconfig.json, plus CLI-only runtime options in `cli`
	 */
	constructor(directory: string | AbsolutePath = process.cwd(), options: ProjectOptions = {}) {
		this.#directory = Paths.absolute(directory);

		try {
			// The API starts its compiler process lazily, on the first request
			this.#api = this.#resources.use(new API({ cwd: this.#directory }));
			this.#configuration = resolveConfiguration(this.#api, this.#directory, options);

			const { rootNames, projectReferences, configFileParsingDiagnostics, tsbuild: { entryPoints, ...tsbuildOptions }, compilerOptions: { target, outDir } } = this.#configuration;

			this.#fileManager = new FileManager(this.#api);
			this.#compilationContext = this.#resources.use(new CompilationContext({ api: this.#api, directory: this.#directory, compilerOptions: this.#configuration.compilerOptions, rootNames, projectReferences, configFileParsingDiagnostics }));
			this.#configuredEntryPoints = normalizeEntryPoints(entryPoints);
			this.#buildConfiguration = { target: toEsTarget(target), outDir: Paths.absolute(this.#directory, outDir ?? defaultOutDirectory), ...tsbuildOptions };
			this.#outputPathValidator = new OutputPathValidator(this.#directory, this.#configuration.configFilePath, rootNames, this.#buildConfiguration.outDir);
			this.#esbuildRunner = new EsbuildRunner({ api: this.#api, directory: this.#directory, compilerOptions: this.#configuration.compilerOptions, configFilePath: this.#configuration.configFilePath, buildOptions: this.#buildConfiguration });
			this.#rebuildQueue = this.#resources.use(new RebuildQueue({
				renameTimeoutMs: this.#buildConfiguration.watch.renameTimeout ?? 50,
				sourceText: (path) => this.#compilationContext.sourceText(path),
				rebuild: (changes) => this.#triggerRebuild(changes),
				onError: (error) => this.#handleBuildError(error)
			}));
			this.#projectWatcher = this.#resources.use(new ProjectWatcher({ directory: this.#directory, include: this.#configuration.include, exclude: this.#configuration.exclude, watch: this.#buildConfiguration.watch, onChange: this.#onChangeHandler }));
		} catch (error) {
			this.#resources.dispose();
			throw error;
		}
	}

	/**
	 * Cleans the output directory
	 * @returns A promise that resolves when the cleaning is complete.
	 */
	async clean(): Promise<void> {
		await this.#validateOutputPaths();

		return Files.empty(this.#buildConfiguration.outDir);
	}

	/**
	 * Builds the project, or only type-checks when compilerOptions.noEmit is configured.
	 * @returns This project for async disposal, or null to keep a watch project alive.
	 */
	@logPerformance(PerformancePhase.BUILD)
	async build(): Promise<TypeScriptProject | null> {
		// Increment the active build count and initialize the build completion promise if this is the first active build.
		if (this.#activeBuilds++ === 0) { this.#buildCompletion = new Promise<void>((resolve) => this.#resolveBuildCompletion = resolve) }

		Logger.header(`${tsLogo} tsbuild v${import.meta.env?.tsbuild_version ?? process.env['npm_package_version']}`);
		setBuildOutputStyle(this.#configuration.tsbuild.outputStyle, this.#buildConfiguration.watch.enabled);

		try {
			const cleanEnabled = await this.#resolveBuildPlan();

			flushPerformanceLog();

			this.#compile();

			if (!this.#configuration.compilerOptions.noEmit) {
				if (cleanEnabled) { await this.clean() }
				this.#reportOutputErrors(await this.#bundle());
			}
		} catch (error) {
			this.#handleBuildError(error);
		} finally {
			try {
				// In watch mode, populate buildDependencies from TypeScript program's source files.
				// Esbuild inputs are only available after transpile(), which may not run for declaration-only builds.
				if (this.#buildConfiguration.watch.enabled && !this.#closed) {
					this.#buildDependencies = this.#compilationContext.dependencies;

					// Reconcile watcher targets after every build because a plugin rebuild may add or remove local imports outside the project's source include tree.
					await this.#projectWatcher.reconcile(this.#pluginDependencies);
				}
			} finally {
				if (--this.#activeBuilds === 0) {
					this.#resolveBuildCompletion?.();
					this.#resolveBuildCompletion = undefined;
					this.#buildCompletion = undefined;
				}
			}
		}

		return this.#buildConfiguration.watch.enabled ? null : this;
	}

	/**
	 * Stops scheduling immediately, then drains active builds and I/O before releasing resources.
	 * @param timeoutMs Maximum time to wait for asynchronous cleanup in milliseconds.
	 * @returns The shared promise for cleanup completion.
	 * @throws {Error} When cleanup fails or exceeds the timeout.
	 */
	close(timeoutMs: number = defaultCloseTimeoutMs): Promise<void> {
		if (this.#closePromise !== undefined) { return this.#closePromise }

		if (timeoutMs < 0 ||!Number.isFinite(timeoutMs)) { return Promise.reject(new ConfigurationError(`Shutdown timeout must be a finite non-negative number of milliseconds; received ${timeoutMs}.`)) }

		this.#closed = true;

		// Remove this project from the process manager's closeable resources before shutting down.
		processManager.removeCloseable(this);

		this.#rebuildQueue.close();

		// Disposal runs in reverse registration order: esbuild context, declaration state, then compiler state.
		const disposableStack = new AsyncDisposableStack();
		disposableStack.defer(() => this.#clearRuntimeState());
		disposableStack.defer(() => this.#fileManager.close());
		disposableStack.use(this.#esbuildRunner);

		const dispose = () => disposableStack.disposeAsync();

		this.#closePromise = this.#executeGracefulShutdown(this.#buildCompletion?.then(dispose, dispose) ?? dispose(), timeoutMs);
		void this.#closePromise.catch(alwaysUndefined);
		this.#projectWatcher.close();

		return this.#closePromise;
	}

	/** Closes the project when an `await using` scope ends. */
	[Symbol.asyncDispose](): Promise<void> {
		return this.close();
	}

	/** Runs declaration bundling and transpilation concurrently. */
	@logPerformance(PerformancePhase.BUNDLE, PerformancePhase.DECLARATIONS, PerformancePhase.TRANSPILE)
	#bundle() {
		const processes: Array<Promise<WrittenFile[]>> = [];

		if (this.#configuration.compilerOptions.declaration) { processes.push(this.#processDeclarations()) }

		if (!this.#configuration.compilerOptions.emitDeclarationOnly) { processes.push(this.#transpile()) }

		return Promise.allSettled(processes);
	}

	/** Clears state after all asynchronous build and cleanup work has stopped. */
	#clearRuntimeState() {
		this.#buildDependencies = undefined;
		this.#pluginDependencies.clear();
		this.#declarationSourceFiles.clear();
		this.#resources.dispose();
	}

	/**
	 * Reports rejected declaration/transpile phase results.
	 * @param settled - Settled declaration/transpile phase results
	 */
	#reportOutputErrors(settled: ReadonlyArray<PromiseSettledResult<WrittenFile[]>>): void {
		for (const result of settled) {
			if (result.status === 'rejected') { this.#handleBuildError(result.reason) }
		}
	}

	/**
	 * Handles filesystem change events for the project.
	 * @param event - Type of filesystem event
	 * @param stats - Filesystem statistics for the affected path
	 * @param path - Absolute path of the affected file or directory
	 * @param nextPath - Absolute path of the next location for rename events, if applicable
	 */
	#onChangeHandler: FileSystemEventHandler = (event, stats, path, nextPath) => {
		const relativePath = Paths.relative(this.#directory, path);

		if (this.#configuration.compilerOptions.noEmit || this.#buildDependencies?.has(relativePath) || this.#pluginDependencies.has(relativePath)) {
			this.#rebuildQueue.enqueue(event, stats, path, nextPath);
		}
	};

	/**
	 * Validates output paths and determines whether the output directory should be cleaned.
	 * @returns Whether cleanup is enabled for this build
	 */
	@logPerformance(PerformancePhase.INITIALIZATION)
	async #resolveBuildPlan(): Promise<boolean> {
		const { noEmit } = this.#configuration.compilerOptions;
		if (!noEmit) { await this.#validateOutputPaths() }

		return this.#configuration.clean && !noEmit;
	}

	/**
	 * Validates cleanup and declaration output paths before filesystem mutation.
	 * @throws {ConfigurationError} when a path can remove inputs or escape the output directory
	 */
	async #validateOutputPaths() {
		const outputDirectory = await this.#outputPathValidator.validateOutputDirectory();

		if (!this.#configuration.compilerOptions.declaration) { return }

		const declarationEntries = this.#fileManager.resolveEntryPoints(await this.#currentEntryPoints(), this.#buildConfiguration.dts.entryPoints);
		await this.#outputPathValidator.validateDeclarationPaths(outputDirectory, Object.keys(declarationEntries));
	}

	/**
	 * Type-checks the project and emits declaration files when enabled.
	 */
	@logPerformance(PerformancePhase.COMPILE)
	#compile() {
		const { diagnostics, declarations } = this.#compilationContext.compile();

		if (diagnostics.length > 0) { handleTypeErrors('Type-checking failed', dedupeDiagnostics(diagnostics), this.#directory) }

		this.#fileManager.ingest(declarations);
	}

	/**
	 * Transpiles the project using esbuild.
	 * @returns A promise that resolves to an array of written files after transpilation.
	 */
	@logPerformance(PerformancePhase.TRANSPILE)
	async #transpile() {
		try { return await this.#esbuildRunner.run(await this.#currentEntryPoints()) } finally {
			this.#pluginDependencies.clear();
			for (const dependency of this.#esbuildRunner.pluginDependencies) { this.#pluginDependencies.add(Paths.relative(this.#directory, dependency)) }
		}
	}

	/**
	 * Returns the entry point map, resolving it once on first use.
	 * @returns Mutable entry point map for the current build cycle
	 */
	async #currentEntryPoints() {
		return this.#entryPoints ??= { ...(await resolveEntryPoints(this.#directory, this.#configuredEntryPoints)) };
	}

	/**
	 * Waits for esbuild disposal within the shutdown deadline.
	 * @param drain Pending disposal of the esbuild context and compiler state.
	 * @param timeoutMs Maximum time to wait for asynchronous cleanup in milliseconds.
	 * @returns A promise that resolves when all cleanup operations settle.
	 * @throws {Error} The earliest disposal failure, or a timeout error.
	 */
	async #executeGracefulShutdown(drain: Promise<void>, timeoutMs: number) {
		try {
			const { promise, reject } = Promise.withResolvers<never>();

			using _timeout = setTimeout(() => reject(new Error(`Graceful shutdown timed out after ${timeoutMs}ms. Pending esbuild cleanup may still be running.`)), timeoutMs);

			// Wait for either the drain to complete or the timeout to occur.
			await Promise.race([ drain, promise ]);
		} catch (error) {
			const cause = earliestDisposalError(error);
			const failure = Error.isError(cause) ? cause : new Error(String(cause));

			Logger.error(`Graceful shutdown failed: ${failure.message}`);

			throw failure;
		}
	}

	/**
	 * Processes declaration files.
	 * @returns A promise that resolves to an array of written files after processing declarations.
	 */
	@logPerformance(PerformancePhase.DECLARATIONS)
	async #processDeclarations() {
		// If not bundling, just write declaration files to disk
		if (!this.#buildConfiguration.bundle) { return this.#fileManager.writeFiles(this.#directory) }

		return bundleDeclarations({
			api: this.#api,
			currentDirectory: this.#directory,
			declarationFiles: this.#fileManager.getDeclarationFiles(),
			sourceFileCache: this.#declarationSourceFiles,
			entryPoints: this.#fileManager.resolveEntryPoints(await this.#currentEntryPoints(), this.#buildConfiguration.dts.entryPoints),
			resolve: this.#buildConfiguration.dts.resolve,
			external: this.#buildConfiguration.external ?? [],
			noExternal: this.#buildConfiguration.noExternal,
			// Extract only the minimal compiler options needed for DTS bundling from configuration
			// All these properties are guaranteed to exist in TypeScriptConfiguration
			compilerOptions: {
				paths: this.#configuration.compilerOptions.paths,
				rootDir: this.#configuration.compilerOptions.rootDir === undefined ? undefined : Paths.absolute(this.#configuration.compilerOptions.rootDir),
				outDir: this.#buildConfiguration.outDir,
				moduleResolution: this.#configuration.compilerOptions.moduleResolution,
				configFilePath: this.#configuration.configFilePath
			},
			// Only yield to event loop if transpile is running in parallel
			parallelTranspile: !this.#configuration.compilerOptions.emitDeclarationOnly
		});
	}

	/**
	 * Applies filtered watcher events and rebuilds the project.
	 * @param pendingFileChanges - Meaningful watcher changes selected by the rebuild queue
	 */
	async #triggerRebuild(pendingFileChanges: ReadonlyArray<PendingFileChange>): Promise<void> {
		Logger.clear();
		Logger.info(`Rebuilding project: ${formatPendingChangeSummary(pendingFileChanges)}`);

		this.#compilationContext.rebuild(await this.#applyPendingFileChanges(pendingFileChanges, this.#compilationContext.rootNames));

		await this.build();
	}

	/**
	 * Applies watcher changes to dependency tracking and rootNames, acknowledging content-state changes.
	 * @param pendingFileChanges - Filtered pending watcher changes
	 * @param rootNames - Mutable rootNames array used to recreate the incremental program
	 */
	async #applyPendingFileChanges(pendingFileChanges: ReadonlyArray<PendingFileChange>, rootNames: string[]) {
		let renamedDependencies: Set<RelativePath> | undefined;

		for (const { event, path, nextPath } of pendingFileChanges) {
			// Invalidate only the files confirmed changed; every other file (including lib/@types) is reused from the previous snapshot.
			this.#compilationContext.notify(event, path, nextPath);

			// If a file or directory is renamed, update the path in the dependencies set
			if (nextPath !== undefined && isRenameEvent(event)) {
				renamedDependencies ??= new Set(this.#buildDependencies);
				renamedDependencies.delete(Paths.relative(this.#directory, path));
				renamedDependencies.add(Paths.relative(this.#directory, nextPath));
				this.#buildDependencies = renamedDependencies;

				if (Object.values(this.#entryPoints ?? {}).includes(path)) { await this.#esbuildRunner.invalidateContext() }

				updateEntryPoints(this.#entryPoints, path, nextPath);

				this.#rebuildQueue.markApplied({ event, path, nextPath });

				// If a root file was renamed, update it in the root names array
				const index = rootNames.indexOf(path);
				if (index !== -1) { rootNames.splice(index, 1, nextPath) }

				continue;
			}

			// Only remove from rootNames if it's an unlink event; push new files on add
			const index = rootNames.indexOf(path);
			if (event === 'unlink' && index !== -1) {
				rootNames.splice(index, 1);
				this.#rebuildQueue.markApplied({ event, path });
			} else if (event === 'add' && index === -1) {
				rootNames.push(path);
			}
		}

		return rootNames;
	}

	/**
	 * Handles build errors by logging unexpected errors and setting appropriate exit codes.
	 * Expected build failures (TypeCheckError, BundleError) are already logged when they occur,
	 * so this method only logs unexpected errors to avoid duplicate output.
	 * @param error - The error to handle
	 */
	#handleBuildError(error: unknown) {
		// ConfigurationError is not logged before being thrown, so log it here
		if (error instanceof ConfigurationError) {
			Logger.error(error.message);

			if (!this.#buildConfiguration.watch.enabled) { process.exitCode = error.code }

			return;
		}

		// TypeCheckError and BundleError are already logged when they occur - just set the exit code
		if (error instanceof BuildError) {
			if (!this.#buildConfiguration.watch.enabled) { process.exitCode = error.code }

			return;
		}

		// Unexpected errors need to be logged with full context
		Logger.error('Build failed', error);

		if (!this.#buildConfiguration.watch.enabled) { process.exitCode = 1 }
	}
}