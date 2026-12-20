import { Paths } from '../shared/paths';
import { createPatternMatcher } from '../shared/pattern-matcher';
import type { Pattern } from '../shared/types';
import type { OnResolveResult, Plugin } from 'esbuild';

type ExternalModulesPluginOptions = { dependencies?: Pattern[], noExternal?: Pattern[], paths?: Record<string, string[]> };

/**
 * Converts a tsconfig `paths` key to an exact string or wildcard matcher.
 * @param key The tsconfig paths key.
 * @returns An exact string or anchored wildcard pattern.
 */
const createPathAliasPattern = (key: string) => {
	const wildcardIndex = key.indexOf('*');

	// Escape the suffix after the wildcard, if any, and anchor it to the end of the string.
	return wildcardIndex === -1 ? key : new RegExp(`^${RegExp.escape(key.slice(0, wildcardIndex))}.*${RegExp.escape(key.slice(wildcardIndex + 1))}$`);
};

export const externalModulesPlugin = ({ dependencies = [], noExternal = [], paths = {} }: ExternalModulesPluginOptions): Plugin => {
	const external = true;
	const matchNoExternal = createPatternMatcher(noExternal);
	const matchDependencies = createPatternMatcher(dependencies);
	const matchPathAlias = createPatternMatcher(Object.keys(paths).map(createPathAliasPattern), false);

	return {
		name: 'esbuild:external-modules',
		/**
		 * Configure the plugin to handle external modules
		 * @param build The esbuild build instance
		 */
		setup(build) {
			build.onResolve({ filter: /.*/ }, ({ path }): OnResolveResult | undefined => {
				switch (true) {
					case matchNoExternal(path): return;
					case matchPathAlias(path): return;
					case matchDependencies(path): return { external };
					case !Paths.isLocalSpecifier(path): return { path, external };
					default: return;
				}
			});
		}
	};
};