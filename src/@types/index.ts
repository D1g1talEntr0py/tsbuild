import type { WriteFileOptions } from 'node:fs';
import type { Plugin, TsconfigRaw } from 'esbuild';
import type { FileSystemEvent, WatchrOptions } from '@d1g1tal/watchr';
import type { CompilerOptions, Diagnostic, ProjectReference } from 'typescript/sync';
import type { ScriptTarget } from 'typescript/ast';
import type { PerformanceEntry, PerformanceMeasureOptions } from 'node:perf_hooks';
import type { PerformancePhase } from '../performance-phase';
import type { BuildOutputStyle } from '../build-output-style';

declare global {
	interface ImportMeta {
		env?: { tsbuild_version?: string };
	}
}

type Expand<T> = T extends infer U ? { [K in keyof U]: U[K] } : never;
type KnownKeys<T> = keyof RemoveIndex<T>;
type MarkRequired<T, K extends keyof T> = Expand<T & { [P in K]-?: T[P] }>;
type RemoveIndex<T> = { [K in keyof T as string extends K ? never : number extends K ? never : K]: T[K] };
type Modify<T, R extends Partial<Record<keyof T, unknown>>> = Omit<T, keyof R> & R;
type ExpandedModify<T, R extends Partial<Record<keyof T, unknown>>> = Expand<Omit<T, keyof R> & R>;

type Optional<T> = T | undefined | void;
type OptionalReturn<T extends (...args: any[]) => any> = Optional<ReturnType<T>>;

type Mutable<T> = Expand<{
  -readonly [K in keyof T]: T[K];
}>;

type VoidFunction = () => void;
type TypedFunction<T extends (...args: any[]) => any> = (...args: Parameters<T>) => ReturnType<T>;
/**
 * Type representing a method function signature with typed this, arguments, and return type.
 * Used to avoid inlining the method signature type repeatedly in decorator code.
 *
 * @template T - The type of 'this' context for the method
 * @template A - The types of the method arguments as a tuple
 * @template R - The return type of the method
 */
type MethodFunction<T = any, A extends any[] = any[], R = any> = (this: T, ...args: A) => R;
type Constructor<P extends unknown[] = unknown[], R = unknown> = new (...args: P) => R;

interface Closable { close: () => void | Promise<void> };
type ClosableConstructor = Constructor<any[], Closable>;

type PerformanceSubStep = { name: string; duration: string; ms: number; result?: WrittenFile[] };
type PerformanceEntryDetail<T = unknown[]> = { phase: PerformancePhase, result?: T, steps?: PerformanceSubStep[], phases?: PerformanceSubStep[], outputStyle?: BuildOutputStyle, interactive?: boolean, buildPhase?: boolean, notes?: string[], overheadMs?: number };
type DetailedPerformanceMeasureOptions<R> = Modify<PerformanceMeasureOptions, { detail: PerformanceEntryDetail<R> }>;

interface DetailedPerformanceEntry<D> extends PerformanceEntry {
	detail: PerformanceEntryDetail<D>
};

type Pattern = string | RegExp;

const ES_VERSIONS = [6, 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026] as const;
type EsVersion = typeof ES_VERSIONS[number];
type EsTarget = `ES${EsVersion}` | 'ESNext';

type BannerOrFooter = { [type in 'js' | 'css']?: string };

declare const BrandTag: unique symbol;

interface Branded<Tag> {
  readonly [BrandTag]: Tag;
}

/**
 * Creates a "branded" type with nominal typing.
 * This adds a unique, non-existent property to 'T' to make it
 * incompatible with other types that are structurally the same.
 *
 * @template BaseType - The base type to brand
 * @template Tag - A readable brand identifier
 *
 * @example
 * type Path = Brand<BaseType, 'Path'>;
 *
 * @example Generic brands:
 * type JsonString<T> = Brand<string, T>;
 */
type Brand<BaseType, Tag> = BaseType & Branded<Tag>;

// Branded path types for type safety without runtime overhead

/** An absolute file system path (e.g., `/home/user/project`) */
type AbsolutePath = Brand<string, 'AbsolutePath'>;

/** A relative file system path (e.g., `./src` or `../lib`) */
type RelativePath = Brand<string, 'RelativePath'>;

/** A file system path that can be either absolute or relative */
type Path = AbsolutePath | RelativePath;

type PathDescriptor = string | AbsolutePath | RelativePath;

/** A module specifier loaded by Node rather than treated as a filesystem path, usually a package name. */
type PackageSpecifier = Brand<string, 'PackageSpecifier'>;

/** A plugin location: either a bare module specifier or a filesystem path. */
type PluginSpecifier = PackageSpecifier | Path;

type ConditionalPath<T extends PathDescriptor> = T extends AbsolutePath ? AbsolutePath : T extends RelativePath ? RelativePath : string;
type JoinedPath<T extends PathDescriptor> = T extends AbsolutePath ? AbsolutePath : T extends RelativePath ? Path : string;
type AppendedPath<T extends PathDescriptor> = T extends AbsolutePath ? AbsolutePath : T extends RelativePath ? Path : string;

// JSON types
type JsonString<T> = Brand<string, T>;

type DtsOptions = {
	/** Names of the projects `entryPoints` to be used to generate the DTS files */
	entryPoints?: string[];
	/** Resolve external types used in dts files from node_modules */
	resolve?: boolean;
};
type DtsConfiguration = MarkRequired<DtsOptions, 'resolve'>;

type IifeOptions = {
	/** Global variable name for the IIFE bundle (e.g., 'MyLib' becomes `globalThis.MyLib`) */
	globalName?: string;
};

type WatchOptions = ExpandedModify<Omit<WatchrOptions, 'handlers'>, { enabled: boolean, recursive?: boolean, persistent?: boolean, emitInitial?: boolean, ignore?: string[] }>;
type WatchConfiguration = MarkRequired<WatchOptions, 'recursive' | 'persistent' | 'emitInitial'>;
type PendingFileChange = { event: FileSystemEvent; path: AbsolutePath; nextPath?: AbsolutePath; };
type JsxRenderingMode = NonNullable<Required<TsconfigRaw>['compilerOptions']['jsx']>;

/** User-facing tsbuild configuration (excludes TypeScript compiler options like target, outDir, sourceMap) */
type BuildOptions = {
	entryPoints?: EntryPoints | string[];
	/** Platform target. Auto-detected from tsconfig lib (DOM = browser, no DOM = node) */
	platform?: 'browser' | 'node' | 'neutral';
	bundle?: boolean;
	/** Remove all files from the output directory before building. Defaults to true */
	clean?: boolean;
	/** Build report layout: dashboard, pipeline, artifacts, summary (default), or detailed */
	outputStyle?: BuildOutputStyle;
	/** Default behavior for node_modules dependencies */
	packages?: 'bundle' | 'external';
	/** Specific dependencies to externalize (don't bundle) */
	external?: Pattern[];
	/** Specific dependencies to bundle (override packages setting) */
	noExternal?: Pattern[];
	splitting?: boolean;
	/** Source map options. Overrides the value in tsconfig.json CompilerOptions */
	sourceMap?: boolean | 'inline' | 'external' | 'both';
	banner?: BannerOrFooter;
	footer?: BannerOrFooter;
	env?: Record<string, string>;
	dts?: DtsOptions;
	/** Produce additional IIFE output alongside ESM. Set to `true` for default IIFE or provide options. */
	iife?: boolean | IifeOptions;
	/** Custom esbuild plugins (Plugin objects via programmatic API, or string/tuple references via config) */
	plugins?: Array<Plugin | PluginIdentifier>;
};

/** Raw plugin reference accepted from tsconfig.json or the programmatic API. */
type PluginIdentifier = string | [string, Record<string, unknown>];

/** A plugin descriptor representing a normalized plugin reference, including its specifier and optional configuration options. */
type PluginDescriptor = PluginSpecifier | [PluginSpecifier, Record<string, unknown>];

type PluginFactory = (options: Record<string, unknown> | undefined) => unknown;

/** Command-line options; unset values defer to the project configuration. */
type CommandLineOptions = {
	watch?: boolean;
	minify?: boolean;
	noEmit?: boolean;
	outputStyle?: string;
};

type BuildConfiguration = ExpandedModify<MarkRequired<BuildOptions, 'entryPoints' | 'splitting' | 'bundle' | 'noExternal' | 'sourceMap'>, { entryPoints: EntryPoints<Path>, minify: boolean, watch: WatchConfiguration, dts: DtsConfiguration }>;

type EntryPoints<out T extends string = string> = Record<string, T>;

/** Project build options used internally (includes values from both tsbuild config and compiler options) */
type ProjectBuildConfiguration = Expand<Readonly<Modify<BuildConfiguration, { entryPoints?: Promise<EntryPoints<AbsolutePath>> }> & {
	target: EsTarget,
	outDir: AbsolutePath,
	sourceMap: boolean | 'inline' | 'external' | 'both'
}>>;

/** Compiler options accepted programmatically; like `tsconfig.json`, path options are plain strings resolved against the config directory */
type TypeScriptCompilerOptions = Modify<Pick<CompilerOptions, KnownKeys<CompilerOptions>>, { target?: ScriptTarget; declarationDir?: string; outDir?: string; rootDir?: string; rootDirs?: string[]; typeRoots?: string[]; tsBuildInfoFile?: string; project?: string; configFilePath?: string }>;

type TypeScriptOptions = {
	compilerOptions?: TypeScriptCompilerOptions;
	tsbuild?: BuildOptions;
};

/** Options accepted by the `TypeScriptProject` constructor */
type ProjectOptions = Expand<TypeScriptOptions & { cli?: CommandLineOptions }>;

/** Cached declaration file with pre-processed code and extracted references */
type CachedDeclaration = {
	code: string;
	/** Triple-slash type reference directives extracted during pre-processing */
	typeReferences: ReadonlySet<string>;
	/** Triple-slash file reference directives extracted during pre-processing */
	fileReferences: ReadonlySet<string>;
};

type TypeScriptConfiguration = Readonly<Modify<TypeScriptOptions, {
	clean: boolean;
	compilerOptions: CompilerOptions;
	tsbuild: BuildConfiguration;
	directory: AbsolutePath;
	/** Absolute path to the resolved tsconfig.json used for this project (passed to tsnode as the plugin scope's tsconfig) */
	configFilePath: AbsolutePath;
	/** Absolute paths of root names used to create the TypeScript program */
	rootNames: string[];
	configFileParsingDiagnostics: Diagnostic[];
	include?: string[];
	exclude?: string[];
	files?: string[];
	extends?: string;
	projectReferences?: ProjectReference[];
}>>;

type ReadConfigSuccess = { config: TypeScriptOptions; error: undefined };
type ReadConfigError = { config: undefined; error: Diagnostic };
type ReadConfigResult = ReadConfigSuccess | ReadConfigError;

type WrittenFile = {
	readonly path: RelativePath;
	readonly size: number;
};

type SourceFile = {
	readonly path: AbsolutePath;
	readonly data: string | NodeJS.ArrayBufferView;
	readonly size: number;
	readonly options?: WriteFileOptions;
};

// Compiler option overrides type
type CompilerOptionOverrides = Readonly<{
	noEmitOnError: false;
	allowJs: false;
	checkJs: false;
	declarationMap: false;
	skipLibCheck: true;
	preserveSymlinks: false;
}>;

// Text formatting function type
type FormatSupplier = (text: string) => string;
type LogEntryType = 'info' | 'success' | 'done' | 'error' | 'warn';

export type {
	Expand,
	VoidFunction,
	TypedFunction,
	Brand,
	MethodFunction,
	OptionalReturn,
	Mutable,
	JsonString,
	DetailedPerformanceMeasureOptions as PerformanceMeasureOptions,
	DetailedPerformanceEntry,
	ReadConfigResult,
	EntryPoints,
	TypeScriptOptions,
	ProjectOptions,
	TypeScriptConfiguration,
	ProjectBuildConfiguration,
	BuildConfiguration,
	WrittenFile,
	SourceFile,
	Pattern,
	Closable,
	ClosableConstructor,
	CompilerOptionOverrides,
	PerformanceSubStep,
	PendingFileChange,
	JsxRenderingMode,
	FormatSupplier,
	Path,
	AbsolutePath,
	RelativePath,
	PathDescriptor,
	PackageSpecifier,
	PluginSpecifier,
	ConditionalPath,
	JoinedPath,
	AppendedPath,
	LogEntryType,
	EsTarget,
	CachedDeclaration,
	PluginDescriptor,
	PluginIdentifier,
	PluginFactory,
	CommandLineOptions,
	IifeOptions,
	Plugin
}