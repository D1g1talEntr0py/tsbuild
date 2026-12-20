import type { Brand } from '../shared/utility-types';
import type { AbsolutePath, Path } from '../shared/types';
import type { API, CompilerOptions } from 'typescript/sync';

type IifeOptions = {
	/** Global variable name for the IIFE bundle (e.g., 'MyLib' becomes `globalThis.MyLib`) */
	globalName?: string;
};

/** A module specifier loaded by Node rather than treated as a filesystem path, usually a package name. */
type PackageSpecifier = Brand<string, 'PackageSpecifier'>;

/** A plugin location: either a bare module specifier or a filesystem path. */
type PluginSpecifier = PackageSpecifier | Path;

/** Raw plugin reference accepted from tsconfig.json or the programmatic API. */
type PluginIdentifier = string | [string, Record<string, unknown>];

/** Per-project options controlling the isolated tsnode scope used to load local TypeScript plugins. */
type PluginScopeOptions = {
	/** Unique namespace identifying this project's plugin module graph to tsnode's scoped loader hooks */
	namespace: string;
	/** Absolute path to the project's tsconfig.json, used by tsnode to resolve path aliases/compiler options for local TS plugins */
	tsconfigPath: AbsolutePath;
	/** Resolved options used by the dependency-tracking fallback */
	compilerOptions: CompilerOptions;
	/** TypeScript API session used by the dependency-tracking fallback */
	api: API;
};

type PluginFactory = (options: Record<string, unknown> | undefined) => unknown;

export type { IifeOptions, PackageSpecifier, PluginSpecifier, PluginIdentifier, PluginScopeOptions, PluginFactory };
