import { registerHooks } from 'node:module';

// typescript-eslint has no TS 7.1 API support yet (typescript-eslint/typescript-eslint#10940), and pnpm cannot override peer
// dependencies, so `typescript` is redirected to the TS 6 API for typescript-eslint and its helpers only.
const typeScript6Module = { url: import.meta.resolve('typescript6'), shortCircuit: true };
const typeScriptEslintModule = /\/node_modules\/\.pnpm\/(?:typescript-eslint|@typescript-eslint\+|ts-api-utils)[^/]*\//;

registerHooks({
	/**
	 * Resolves the 'typescript' module to the TS 6 API for typescript-eslint and its helpers.
	 * @param specifier The module specifier being resolved.
	 * @param context The context of the module resolution.
	 * @param nextResolve The next resolver in the chain.
	 * @returns The resolved module information or the result of the next resolver.
	 */
	resolve(specifier, context, nextResolve) {
		return specifier === 'typescript' && context.parentURL !== undefined && typeScriptEslintModule.test(context.parentURL) ? typeScript6Module : nextResolve(specifier, context);
	}
});
