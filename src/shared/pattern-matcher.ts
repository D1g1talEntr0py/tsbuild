import type { Pattern } from './types';

const alwaysFalse = () => false;

/**
 * Builds an efficient matcher for string/RegExp pattern arrays.
 *
 * String patterns support exact matches by default.
 * With `allowSubpaths: true`, `pattern` also matches `pattern/...`.
 * Stateful RegExp patterns are matched from the start without modifying the original.
 * @param patterns An array of string or RegExp patterns to match against.
 * @param allowSubpaths Whether to allow subpath matches for string patterns.
 * @returns A function that takes a string and returns true if it matches any of the patterns.
 */
export function createPatternMatcher(patterns: readonly Pattern[], allowSubpaths: boolean = true): (id: string) => boolean {
	const exact = new Set<string>();
	const prefixes: string[] = [];
	const regexps: RegExp[] = [];

	for (const pattern of patterns) {
		if (typeof pattern === 'string') {
			exact.add(pattern);
			if (allowSubpaths) { prefixes.push(pattern + '/') }
		} else {
			regexps.push(pattern.global || pattern.sticky ? new RegExp(pattern.source, pattern.flags) : pattern);
		}
	}

	if (exact.size === 0 && regexps.length === 0) { return alwaysFalse }

	return (id: string) => {
		if (exact.has(id)) { return true }

		// Check for subpath matches using the prefixes array
		for (let i = 0, length = prefixes.length; i < length; i++) {
			if (id.startsWith(prefixes[i])) { return true }
		}

		// Check for RegExp matches using the regexps array
		for (let i = 0, length = regexps.length; i < length; i++) {
			const regexp = regexps[i];
			if (regexp.global || regexp.sticky) { regexp.lastIndex = 0 }
			if (regexp.test(id)) { return true }
		}

		return false;
	};
}