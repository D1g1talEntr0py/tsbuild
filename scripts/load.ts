// Load a separate guard module that compiles a probe while Function is blocked to select the CSP fallback.
export type Module = typeof import('../src/shared/type-guard');

// The query string makes a separate module instance; a URL keeps TypeScript from resolving it as a static specifier.
const fallbackUrl = new URL('../src/shared/type-guard.ts?fallback', import.meta.url).href;

export const loadFallback = async (): Promise<Module> => {
	const RealFunction = globalThis.Function;
	const blocked = (): never => { throw new EvalError('Code generation from strings disallowed') };
	globalThis.Function = new Proxy(RealFunction, { construct: blocked, apply: blocked });

	try {
		const module = await (import(fallbackUrl) as Promise<Module>);

		module.predicateOfShape({ probe: String });

		return module;
	} finally {
		globalThis.Function = RealFunction;
	}
};

/**
 * Whether a module instance generates its checks (generated shape checks name their keys as string literals).
 * @param m The guard module instance to inspect.
 * @returns `true` when the instance compiles shapes with `new Function`.
 */
export const usesGeneratedCode = (m: Module): boolean => String(m.predicateOfShape({ probe: String })).includes('"probe"');
