import { readFileSync } from 'node:fs';
import { formatDiagnostics } from 'typescript/sync';
import { ScriptTarget } from 'typescript/ast';
import { toRootedDirectoryPath } from 'typescript/path';
import { Files } from '../shared/files';
import { Paths } from '../shared/paths';
import { Json } from '../shared/json';
import { isRecord } from '../shared/type-predicates';
import { Logger } from '../logging/logger';
import { diagnosticsHost } from './diagnostics';
import { ConfigurationError } from '../shared/errors';
import { defaultSourceDirectory, defaultOutDirectory, defaultEntryPoint, defaultEntryFile, Encoding } from '../shared/constants';
import { compilerOptionOverrides } from './compiler-options';
import { type PackageJson, inferEntryPoints, normalizeEntryPoints } from './entry-points';
import type { API, Diagnostic } from 'typescript/sync';
import type { BuildOutputStyle } from '../logging/build-output-style';
import type { AbsolutePath, RelativePath, EntryPoints, JsonString } from '../shared/types';
import type { BuildOptions, ProjectOptions, TypeScriptConfiguration, TypeScriptOptions } from './types';

const Platform = { NODE: 'node', BROWSER: 'browser', NEUTRAL: 'neutral' } as const;
type ReadConfigResult = { config: TypeScriptOptions; error: undefined } | { config: undefined; error: Diagnostic };

const domPredicate = (lib: string) => [ 'DOM', 'LIB.DOM.D.TS' ].includes(lib.toUpperCase());
const jsonTsbuildKeys = [ 'entryPoints', 'platform', 'bundle', 'clean', 'outputStyle', 'packages', 'external', 'noExternal', 'dts', 'env', 'sourceMap', 'splitting', 'banner', 'footer', 'plugins', 'iife' ] as const;
const jsonDtsKeys = [ 'entryPoints', 'resolve' ] as const;
const jsonBannerFooterKeys = [ 'js', 'css' ] as const;
const jsonIifeKeys = [ 'globalName' ] as const;
const declarationFileExpression = /\.d\.(?:[^./]+\.)?ts$/;

/**
 * Computes the deepest directory containing every non-declaration root file.
 * TypeScript 7 no longer infers this layout root for `outDir` and reports TS5011 instead, so tsbuild supplies it as the implicit `rootDir`.
 * @param fileNames - Absolute root file names from the parsed configuration
 * @returns The common source directory, or undefined when there are no source roots
 */
function commonSourceDirectory(fileNames: readonly string[]) {
	let common: string[] | undefined;

	for (const fileName of fileNames) {
		if (declarationFileExpression.test(fileName)) { continue }

		const segments = Paths.directoryName(fileName).split('/');

		if (common === undefined) {
			common = segments;
			continue;
		}

		let length = 0;
		while (length < common.length && common[length] === segments[length]) { length++ }

		common.length = length;
	}

	return common && (common.join('/') || '/');
}

/**
 * Finds the nearest tsconfig.json by walking up from a directory.
 * @param directory - Directory to start searching from
 * @returns Absolute path of the nearest tsconfig.json, or undefined when none exists
 */
function findConfigFile(directory: AbsolutePath): AbsolutePath | undefined {
	for (let current = directory, parent = Paths.directoryName(current); ; current = parent, parent = Paths.directoryName(current)) {
		const candidate = Paths.join(current, 'tsconfig.json');
		if (Files.existsSync(candidate)) { return candidate }
		if (parent === current) { return undefined }
	}
}

/**
 * Reads a UTF-8 file, returning undefined when it cannot be read.
 * @param path - Absolute file path
 */
function readOptionalJsonFile<T>(path: AbsolutePath): JsonString<T> | undefined {
	try { return readFileSync(path, Encoding.utf8) as JsonString<T> } catch { return undefined }
}

/**
 * Rejects unknown keys in a JSON configuration object.
 * @param value - Configuration object to inspect
 * @param path - Dot-delimited path to the object
 * @param keys - Valid keys for the object
 */
function validateJsonObjectKeys(value: unknown, path: string, keys: readonly string[]) {
	if (!isRecord(value)) { return }

	const allowedKeys = new Set(keys);
	for (const key of Object.keys(value)) {
		if (!allowedKeys.has(key)) { throw new ConfigurationError(`Unknown configuration key "${path}.${key}". Valid keys: ${keys.join(', ')}`) }
	}
}

/**
 * Validates the JSON-only tsbuild configuration surface.
 * @param tsbuild - Raw tsbuild value read from tsconfig.json
 */
function validateJsonTsbuildConfiguration(tsbuild: BuildOptions | undefined) {
	if (!isRecord(tsbuild)) { return }

	for (const option of [ 'minify', 'watch' ]) {
		if (option in tsbuild) { throw new ConfigurationError(`Configuration option "tsbuild.${option}" is CLI-only; use the "--${option}" command-line option.`) }
	}

	validateJsonObjectKeys(tsbuild, 'tsbuild', jsonTsbuildKeys);
	validateJsonObjectKeys(tsbuild['dts'], 'tsbuild.dts', jsonDtsKeys);
	validateJsonObjectKeys(tsbuild['banner'], 'tsbuild.banner', jsonBannerFooterKeys);
	validateJsonObjectKeys(tsbuild['footer'], 'tsbuild.footer', jsonBannerFooterKeys);
	validateJsonObjectKeys(tsbuild['iife'], 'tsbuild.iife', jsonIifeKeys);
}

/**
 * Resolves configuration by merging options with tsconfig.json.
 * @param api - TypeScript API session used to read and parse the configuration
 * @param directory - Project root directory
 * @param options - Project options to merge, including CLI-only runtime options in `cli`
 * @returns Resolved configuration and TypeScript parser results
 */
export function resolveConfiguration(api: API, directory: AbsolutePath, { cli: { minify = false, watch = false, noEmit, outputStyle } = {}, ...typeScriptOptions }: ProjectOptions): TypeScriptConfiguration {
	const configFile = findConfigFile(directory) ?? Paths.join(directory, './tsconfig.json');
	const configResult = api.readConfigFile(configFile) as ReadConfigResult;
	const { target: apiTarget, ...apiCompilerOptions } = typeScriptOptions.compilerOptions ?? {};

	if (configResult.error !== undefined) { throw new ConfigurationError(formatDiagnostics([configResult.error], diagnosticsHost)) }

	validateJsonTsbuildConfiguration(configResult.config.tsbuild);

	// Options are merged once with precedence API > tsconfig.json; CLI options are applied in the build configuration below
	const tsbuild = { ...configResult.config.tsbuild, ...typeScriptOptions.tsbuild, dts: { ...configResult.config.tsbuild?.dts, ...typeScriptOptions.tsbuild?.dts } };
	const compilerOptions = { outDir: defaultOutDirectory, noEmit: false, sourceMap: false, ...configResult.config.compilerOptions, ...apiCompilerOptions, ...(noEmit !== undefined && { noEmit }) };
	// Resolve relative to the requested project directory even when the config was found in an ancestor; TypeScript still needs a config file name to accept `incremental`
	const { options, fileNames, errors } = api.parseJsonConfigFileContent({ ...configResult.config, compilerOptions }, { configFileName: Paths.join(directory, Paths.baseName(configFile)) });
	const bundle = tsbuild.bundle ?? true;
	const platform = tsbuild.platform ?? (options.lib?.some(domPredicate) ? Platform.BROWSER : Platform.NODE);
	const noExternal = tsbuild.noExternal ?? [];

	// When no entry points are explicitly configured, infer them from package.json (bundled or not)
	let inferredEntryPoints: EntryPoints<RelativePath> | undefined;
	if (tsbuild.entryPoints === undefined) {
		const packageJsonPath = Paths.join(directory, 'package.json');
		const packageJsonContent = readOptionalJsonFile<PackageJson>(packageJsonPath);

		if (packageJsonContent) {
			try {
				const pkgJson = Json.parse<PackageJson>(packageJsonContent);
				const outDir = compilerOptions.outDir;

				inferredEntryPoints = inferEntryPoints(pkgJson, outDir);
				if ((pkgJson.exports !== undefined || pkgJson.bin !== undefined || pkgJson.main !== undefined || pkgJson.module !== undefined) && inferredEntryPoints === undefined) {
					Logger.warn(`Could not infer entry points from package.json exports (output paths do not match outDir "${outDir}"). Add explicit entryPoints to your tsconfig.json tsbuild configuration.`);
				}
			} catch {
				Logger.warn(`Could not parse package.json at "${packageJsonPath}" while inferring entry points. Configure explicit entryPoints in your tsconfig.json tsbuild configuration.`);
			}
		}
	}

	const dts = { resolve: platform !== Platform.NODE, entryPoints: bundle ? undefined : [], ...tsbuild.dts };
	const buildConfiguration = {
		splitting: bundle,
		bundle,
		sourceMap: compilerOptions.sourceMap,
		noExternal,
		packages: noExternal.length > 0 ? undefined : (platform === Platform.BROWSER ? 'bundle' as const : 'external' as const),
		platform,
		entryPoints: inferredEntryPoints ?? (bundle ? { [defaultEntryPoint]: defaultEntryFile } : { src: defaultSourceDirectory }),
		...tsbuild,
		minify,
		outputStyle: (outputStyle ?? tsbuild.outputStyle) as BuildOutputStyle,
		dts,
		watch: { enabled: watch, recursive: true, emitInitial: false, persistent: true, renameTimeout: 150 }
	};

	// Auto-inject 'node' only on Node platform — browser/neutral builds shouldn't pay the cost of loading @types/node (~3 MB of declarations).
	// Users can still opt in by listing 'node' explicitly in their tsconfig types array.
	const types = [ ...new Set([ ...(platform === Platform.NODE ? [ 'node' ] : []), ...(configResult.config.compilerOptions?.types ?? []), ...(apiCompilerOptions.types ?? []) ]) ];
	const rootDir = options.rootDir ?? commonSourceDirectory(fileNames);

	// Build final configuration with all required fields
	// Note: compilerOptionOverrides must be spread last to ensure they take precedence
	return {
		...configResult.config,
		clean: tsbuild.clean ?? true,
		tsbuild: { ...buildConfiguration, entryPoints: normalizeEntryPoints(buildConfiguration.entryPoints) },
		compilerOptions: {
			...options,
			target: apiTarget ?? options.target ?? ScriptTarget.ESNext,
			lib: options.lib ?? [],
			types,
			...(rootDir === undefined ? {} : { rootDir: toRootedDirectoryPath(rootDir, undefined) }),
			...compilerOptionOverrides
		},
		directory,
		configFilePath: configFile,
		rootNames: fileNames,
		configFileParsingDiagnostics: errors
	};
}
