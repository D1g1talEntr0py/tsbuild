import { describe, it, expect } from 'vitest';
import { JsxEmit } from 'typescript/sync';
import { ScriptTarget } from 'typescript/ast';
import { compilerOptionOverrides, toEsTarget, toJsxRenderingMode } from '../../src/project/compiler-options';

describe('compiler-options', () => {
	describe('toEsTarget', () => {
		const targetMatrix: [ScriptTarget, string][] = [
			[ScriptTarget.ES2015, 'ES2015'],
			[ScriptTarget.ES2016, 'ES2016'],
			[ScriptTarget.ES2017, 'ES2017'],
			[ScriptTarget.ES2018, 'ES2018'],
			[ScriptTarget.ES2019, 'ES2019'],
			[ScriptTarget.ES2020, 'ES2020'],
			[ScriptTarget.ES2021, 'ES2021'],
			[ScriptTarget.ES2022, 'ES2022'],
			[ScriptTarget.ES2023, 'ES2023'],
			[ScriptTarget.ES2024, 'ES2024'],
			[ScriptTarget.ES2025, 'ES2025'],
			[ScriptTarget.ES2026, 'ESNext'],
			[ScriptTarget.ESNext, 'ESNext'],
			[ScriptTarget.JSON, 'ESNext'],
		];

		it.each(targetMatrix)('maps ScriptTarget %i to %s', (target, expected) => {
			expect(toEsTarget(target)).toBe(expected);
		});

		it('defaults to ESNext when no target is given', () => {
			expect(toEsTarget()).toBe('ESNext');
		});
	});

	describe('toJsxRenderingMode', () => {
		const jsxMatrix: [JsxEmit, string | undefined][] = [
			[JsxEmit.Preserve, 'preserve'],
			[JsxEmit.React, 'react'],
			[JsxEmit.ReactNative, 'react-native'],
			[JsxEmit.ReactJSX, 'react-jsx'],
			[JsxEmit.ReactJSXDev, 'react-jsxdev'],
			[JsxEmit.None, undefined],
		];

		it.each(jsxMatrix)('maps JsxEmit %i to %s', (jsxEmit, expected) => {
			expect(toJsxRenderingMode(jsxEmit)).toBe(expected);
		});

		it('returns undefined when jsxEmit is undefined', () => {
			expect(toJsxRenderingMode(undefined)).toBeUndefined();
		});
	});

	describe('compilerOptionOverrides', () => {
		it('pins the overrides that tsbuild relies on', () => {
			expect(compilerOptionOverrides).toEqual({
				noEmitOnError: false,
				allowJs: false,
				checkJs: false,
				declarationMap: false,
				skipLibCheck: true,
				preserveSymlinks: false
			});
		});
	});
});
