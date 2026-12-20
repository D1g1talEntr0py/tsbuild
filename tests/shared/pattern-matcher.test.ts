import { describe, expect, it } from 'vitest';
import { createPatternMatcher } from '../../src/shared/pattern-matcher';

describe('createPatternMatcher', () => {
	it('matches exact string patterns', () => {
		const matcher = createPatternMatcher(['pkg'], false);

		expect(matcher('pkg')).toBe(true);
		expect(matcher('pkg/subpath')).toBe(false);
		expect(matcher('pkg2')).toBe(false);
	});

	it('supports allowSubpaths for exact string patterns', () => {
		const matcher = createPatternMatcher(['pkg']);

		expect(matcher('pkg')).toBe(true);
		expect(matcher('pkg/subpath')).toBe(true);
		expect(matcher('pkg2/subpath')).toBe(false);
	});

	it('disables subpath matching when allowSubpaths is false', () => {
		const matcher = createPatternMatcher(['pkg'], false);

		expect(matcher('pkg')).toBe(true);
		expect(matcher('pkg/subpath')).toBe(false);
	});

	it('matches scoped packages and their subpaths', () => {
		const matcher = createPatternMatcher(['@scope/pkg']);

		expect(matcher('@scope/pkg')).toBe(true);
		expect(matcher('@scope/pkg/subpath')).toBe(true);
		expect(matcher('@scope/pkg2/subpath')).toBe(false);
	});

	it('matches regexp patterns', () => {
		const matcher = createPatternMatcher([/^foo-[a-z]+$/]);

		expect(matcher('foo-bar')).toBe(true);
		expect(matcher('foo-123')).toBe(false);
		expect(matcher('bar-baz')).toBe(false);
	});

	it.each(['g', 'y', 'gy'])('reuses %s regexp patterns without changing the original', (flags) => {
		const pattern = new RegExp('foo', flags);
		pattern.lastIndex = 2;
		const matcher = createPatternMatcher([pattern]);

		expect(matcher('foo')).toBe(true);
		expect(matcher('foo')).toBe(true);
		expect(matcher('bar')).toBe(false);
		expect(matcher('foo')).toBe(true);
		expect(pattern.lastIndex).toBe(2);
		expect(matcher('xfoo')).toBe(!flags.includes('y'));
	});

	it('supports mixed string and regexp patterns', () => {
		const matcher = createPatternMatcher(['pkg', /^@scope\/.+$/]);

		expect(matcher('pkg')).toBe(true);
		expect(matcher('pkg/subpath')).toBe(true);
		expect(matcher('@scope/feature')).toBe(true);
		expect(matcher('@scope/feature/subpath')).toBe(true);
		expect(matcher('other')).toBe(false);
	});
});
