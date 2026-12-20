import type { Plugin, TsconfigRaw } from 'esbuild';
import type { CompilerOptions, Diagnostic, ProjectReference } from 'typescript/sync';
import type { ScriptTarget } from 'typescript/ast';
import type { BuildOutputStyle } from '../logging/build-output-style';
import type { DtsOptions, DtsConfiguration } from '../dts/types';
import type { IifeOptions, PluginIdentifier } from '../plugins/types';
import type { WatchConfiguration } from '../watch/types';
import type { Expand, ExpandedModify, KnownKeys, MarkRequired, Modify } from '../shared/utility-types';
import type { AbsolutePath, EntryPoints, Path, Pattern } from '../shared/types';

type EsVersion = 6 | 2015 | 2016 | 2017 | 2018 | 2019 | 2020 | 2021 | 2022 | 2023 | 2024 | 2025 | 2026;
type EsTarget = `ES${EsVersion}` | 'ESNext';

type BannerOrFooter = { [type in 'js' | 'css']?: string };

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

/** Command-line options; unset values defer to the project configuration. */
type CommandLineOptions = {
	watch?: boolean;
	minify?: boolean;
	noEmit?: boolean;
	outputStyle?: string;
};

type BuildConfiguration = ExpandedModify<MarkRequired<BuildOptions, 'entryPoints' | 'splitting' | 'bundle' | 'noExternal' | 'sourceMap'>, { entryPoints: EntryPoints<Path>, minify: boolean, watch: WatchConfiguration, dts: DtsConfiguration }>;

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

export type { EsTarget, BannerOrFooter, JsxRenderingMode, BuildOptions, CommandLineOptions, ProjectBuildConfiguration, TypeScriptCompilerOptions, TypeScriptOptions, ProjectOptions, TypeScriptConfiguration };
