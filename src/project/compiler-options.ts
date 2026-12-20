import { JsxEmit } from 'typescript/sync';
import { ScriptTarget } from 'typescript/ast';
import type { EsTarget, JsxRenderingMode } from './types';

// Compiler option overrides type
type CompilerOptionOverrides = Readonly<{
	noEmitOnError: false;
	allowJs: false;
	checkJs: false;
	declarationMap: false;
	skipLibCheck: true;
	preserveSymlinks: false;
}>;

const compilerOptionOverrides: CompilerOptionOverrides = {
	// tsbuild stops on any diagnostic before writing output; the compiler flag would only repeat the declaration diagnostics pass during emit
	noEmitOnError: false,
	// Do not allow JavaScript files to be imported into TypeScript files
	allowJs: false,
	// Skip type-checking JavaScript files
	checkJs: false,
	// Skip declaration map generation. TODO - Would love to figure out how to combine them into a single file / entry point
	declarationMap: false,
	// Skip type-checking all dependencies
	skipLibCheck: true,
	// Ensure TS2742 errors are visible when `true`. TODO - Figure out how to have this work with a value of `true`
	preserveSymlinks: false
};

/** Maps TypeScript ScriptTarget enum to esbuild-compatible EsTarget string */
const scriptTargetToEsTarget: Record<ScriptTarget, EsTarget> = {
	[ScriptTarget.ES2015]: 'ES2015',
	[ScriptTarget.ES2016]: 'ES2016',
	[ScriptTarget.ES2017]: 'ES2017',
	[ScriptTarget.ES2018]: 'ES2018',
	[ScriptTarget.ES2019]: 'ES2019',
	[ScriptTarget.ES2020]: 'ES2020',
	[ScriptTarget.ES2021]: 'ES2021',
	[ScriptTarget.ES2022]: 'ES2022',
	[ScriptTarget.ES2023]: 'ES2023',
	[ScriptTarget.ES2024]: 'ES2024',
	[ScriptTarget.ES2025]: 'ES2025',
	// esbuild has no es2026 target yet
	[ScriptTarget.ES2026]: 'ESNext',
	[ScriptTarget.ESNext]: 'ESNext',
	[ScriptTarget.JSON]: 'ESNext'
};

const jsxEmitMap: Partial<Record<JsxEmit, JsxRenderingMode>> = {
	[JsxEmit.Preserve]: 'preserve',
	[JsxEmit.React]: 'react',
	[JsxEmit.ReactNative]: 'react-native',
	[JsxEmit.ReactJSX]: 'react-jsx',
	[JsxEmit.ReactJSXDev]: 'react-jsxdev'
};

/**
 * Converts TypeScript's ScriptTarget enum to an esbuild-compatible EsTarget string.
 * @param target - The TypeScript ScriptTarget enum value. Defaults to ScriptTarget.ESNext if not provided.
 * @returns The corresponding EsTarget string (e.g., 'ES2022', 'ESNext')
 */
const toEsTarget: (target?: ScriptTarget) => EsTarget = (target: ScriptTarget = ScriptTarget.ESNext) => scriptTargetToEsTarget[target];

/**
 * Converts TypeScript's JsxEmit enum to an esbuild-compatible jsx string.
 * @param jsxEmit - The TypeScript JsxEmit enum value
 * @returns The corresponding jsx string (e.g., 'react', 'preserve'), or undefined for JsxEmit.None
 */
const toJsxRenderingMode: (jsxEmit?: JsxEmit) => JsxRenderingMode | undefined = (jsxEmit?: JsxEmit) => jsxEmit !== undefined ? jsxEmitMap[jsxEmit] : undefined;

export { compilerOptionOverrides, toEsTarget, toJsxRenderingMode };
