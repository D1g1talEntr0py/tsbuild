import { describe, it, expect, afterEach } from 'vitest';
import { join } from 'node:path';
import { build } from 'esbuild';
import { createIifePluginHandle } from '../../src/plugins/iife';
import type { IifePluginHandle } from '../../src/plugins/iife';
import type { BuildResult, PluginBuild } from 'esbuild';
import { TestHelper } from '../helpers/test-helper';

type OnEndCallback = Parameters<PluginBuild['onEnd']>[0];

function getOutputText(instance: IifePluginHandle, suffix: string): string {
	const file = instance.files.find(({ path }) => path.endsWith(suffix));
	expect(file).toBeDefined();
	return file!.text;
}

describe('iifePlugin', () => {
	let cleanup: (() => Promise<void>) | undefined;

	afterEach(async () => {
		await cleanup?.();
		cleanup = undefined;
	});

	describe('factory', () => {
		it('has the correct plugin name', () => {
			expect(createIifePluginHandle().plugin.name).toBe('esbuild:iife');
		});

		it('returns a plugin and an empty files array', () => {
			const instance: IifePluginHandle = createIifePluginHandle();
			expect(typeof instance.plugin.setup).toBe('function');
			expect(instance.files).toEqual([]);
		});

		it('does not register onEnd when outdir is missing', () => {
			const { plugin } = createIifePluginHandle();
			let called = false;
			const build: Partial<PluginBuild> = {
				initialOptions: {} as PluginBuild['initialOptions'],
				onEnd: () => { called = true },
			};
			plugin.setup(build as PluginBuild);
			expect(called).toBe(false);
		});

		it('produces no files when onEnd receives an empty output list', async () => {
			const { plugin, files } = createIifePluginHandle();
			let onEndCallback: OnEndCallback | undefined;
			const build: Partial<PluginBuild> = {
				initialOptions: { outdir: '/tmp/out', entryPoints: { index: '/tmp/src/index.ts' } } as PluginBuild['initialOptions'],
				onEnd: (callback) => { onEndCallback = callback },
			};
			plugin.setup(build as PluginBuild);

			await onEndCallback?.({ outputFiles: [], errors: [], warnings: [] } as unknown as BuildResult);

			expect(files).toEqual([]);
		});

		it('produces no files when there are no configured entry points', async () => {
			const { plugin, files } = createIifePluginHandle();
			let onEndCallback: OnEndCallback | undefined;
			const build: Partial<PluginBuild> = {
				initialOptions: { outdir: '/tmp/out' } as PluginBuild['initialOptions'],
				onEnd: (callback) => { onEndCallback = callback },
			};
			plugin.setup(build as PluginBuild);

			await onEndCallback?.({
				outputFiles: [{ path: '/tmp/out/index.js', text: 'export {};', contents: new Uint8Array(), hash: '' }],
				errors: [],
				warnings: []
			} as unknown as BuildResult);

			expect(files).toEqual([]);
		});
	});

	describe('real esbuild integration', () => {
		it('produces IIFE output alongside the primary build', async () => {
			const { dir, cleanup: c } = await TestHelper.createTempProject({
				files: { 'src/index.ts': 'export const value = 42;' }
			});
			cleanup = c;

			const instance = createIifePluginHandle();
			await build({
				entryPoints: { index: join(dir, 'src/index.ts') },
				outdir: join(dir, 'dist'),
				format: 'esm',
				bundle: true,
				platform: 'node',
				packages: 'external',
				plugins: [instance.plugin],
				logLevel: 'silent',
			});

			expect(instance.files.some(({ path }) => path.endsWith('dist/iife/index.js'))).toBe(true);
			expect(getOutputText(instance, 'dist/iife/index.js')).toContain('value');
		});

		it('wraps exports in named global when globalName is provided', async () => {
			const { dir, cleanup: c } = await TestHelper.createTempProject({
				files: { 'src/index.ts': 'export const value = 42;' }
			});
			cleanup = c;

			const instance = createIifePluginHandle({ globalName: 'MyLib' });
			await build({
				entryPoints: { index: join(dir, 'src/index.ts') },
				outdir: join(dir, 'dist'),
				format: 'esm',
				bundle: true,
				platform: 'node',
				packages: 'external',
				plugins: [instance.plugin],
				logLevel: 'silent',
			});

			expect(getOutputText(instance, 'dist/iife/index.js')).toContain('globalThis.MyLib');
		});

		it('uses flat Object.assign when no globalName is provided', async () => {
			const { dir, cleanup: c } = await TestHelper.createTempProject({
				files: { 'src/index.ts': 'export const value = 42;' }
			});
			cleanup = c;

			const instance = createIifePluginHandle();
			await build({
				entryPoints: { index: join(dir, 'src/index.ts') },
				outdir: join(dir, 'dist'),
				format: 'esm',
				bundle: true,
				platform: 'node',
				packages: 'external',
				plugins: [instance.plugin],
				logLevel: 'silent',
			});

			expect(getOutputText(instance, 'dist/iife/index.js')).toContain('Object.assign(globalThis');
		});

		it('produces source map file when sourcemap is enabled', async () => {
			const { dir, cleanup: c } = await TestHelper.createTempProject({
				files: { 'src/index.ts': 'export const value = 42;' }
			});
			cleanup = c;

			const instance = createIifePluginHandle();
			await build({
				entryPoints: { index: join(dir, 'src/index.ts') },
				outdir: join(dir, 'dist'),
				format: 'esm',
				bundle: true,
				platform: 'node',
				packages: 'external',
				sourcemap: true,
				plugins: [instance.plugin],
				logLevel: 'silent',
			});

			expect(instance.files.some(({ path }) => path.endsWith('dist/iife/index.js.map'))).toBe(true);

			// Non-JS outputs (source maps) must pass through untouched, not run through wrapAsIife.
			const mapFile = instance.files.find(({ path }) => path.endsWith('dist/iife/index.js.map'));
			expect(mapFile?.text).not.toContain('(() => {');
		});

		it('leaves output unwrapped when the entry point has no exports', async () => {
			const { dir, cleanup: c } = await TestHelper.createTempProject({
				files: { 'src/index.ts': 'console.log("side effect only");' }
			});
			cleanup = c;

			const instance = createIifePluginHandle();
			await build({
				entryPoints: { index: join(dir, 'src/index.ts') },
				outdir: join(dir, 'dist'),
				format: 'esm',
				bundle: true,
				platform: 'node',
				packages: 'external',
				plugins: [instance.plugin],
				logLevel: 'silent',
			});

			const iife = getOutputText(instance, 'dist/iife/index.js');
			expect(iife).not.toContain('(() => {');
			expect(iife).toContain('side effect only');
		});

		it('produces minified IIFE output when minify is true', async () => {
			const { dir, cleanup: c } = await TestHelper.createTempProject({
				files: { 'src/index.ts': 'export const value = 42;' }
			});
			cleanup = c;

			const instanceMinified = createIifePluginHandle();
			await build({
				entryPoints: { index: join(dir, 'src/index.ts') },
				outdir: join(dir, 'dist-min'),
				format: 'esm',
				bundle: true,
				platform: 'node',
				packages: 'external',
				minify: true,
				plugins: [instanceMinified.plugin],
				logLevel: 'silent',
			});

			const instanceNormal = createIifePluginHandle();
			await build({
				entryPoints: { index: join(dir, 'src/index.ts') },
				outdir: join(dir, 'dist-normal'),
				format: 'esm',
				bundle: true,
				platform: 'node',
				packages: 'external',
				minify: false,
				plugins: [instanceNormal.plugin],
				logLevel: 'silent',
			});

			const minified = getOutputText(instanceMinified, 'dist-min/iife/index.js');
			const normal = getOutputText(instanceNormal, 'dist-normal/iife/index.js');
			// Minified output should be shorter
			expect(minified.length).toBeLessThan(normal.length);
		});

		it('produces IIFE output for each entry point in a multi-entry build', async () => {
			const { dir, cleanup: c } = await TestHelper.createTempProject({
				files: {
					'src/index.ts': 'export const a = 1;',
					'src/utils.ts': 'export const b = 2;',
				}
			});
			cleanup = c;

			const instance = createIifePluginHandle();
			await build({
				entryPoints: {
					index: join(dir, 'src/index.ts'),
					utils: join(dir, 'src/utils.ts'),
				},
				outdir: join(dir, 'dist'),
				format: 'esm',
				bundle: true,
				platform: 'node',
				packages: 'external',
				plugins: [instance.plugin],
				logLevel: 'silent',
			});

			expect(instance.files.some(({ path }) => path.endsWith('dist/iife/index.js'))).toBe(true);
			expect(instance.files.some(({ path }) => path.endsWith('dist/iife/utils.js'))).toBe(true);
		});

		it('populates the files array with written IIFE output paths', async () => {
			const { dir, cleanup: c } = await TestHelper.createTempProject({
				files: { 'src/index.ts': 'export const value = 42;' }
			});
			cleanup = c;

			const instance = createIifePluginHandle();
			await build({
				entryPoints: { index: join(dir, 'src/index.ts') },
				outdir: join(dir, 'dist'),
				format: 'esm',
				bundle: true,
				platform: 'node',
				packages: 'external',
				plugins: [instance.plugin],
				logLevel: 'silent',
			});

			expect(instance.files.length).toBeGreaterThan(0);
			expect(instance.files.some(f => f.path.includes('iife'))).toBe(true);
		});

		it('supports array-form entry points with string and object entries', async () => {
			const { dir, cleanup: c } = await TestHelper.createTempProject({
				files: {
					'src/index.ts': 'export const a = 1;',
					'src/utils.ts': 'export const b = 2;',
				}
			});
			cleanup = c;

			const instance = createIifePluginHandle();
			await build({
				entryPoints: [
					join(dir, 'src/index.ts'),
					{ in: join(dir, 'src/utils.ts'), out: 'utils' },
				],
				outdir: join(dir, 'dist'),
				format: 'esm',
				bundle: true,
				platform: 'node',
				packages: 'external',
				plugins: [instance.plugin],
				logLevel: 'silent',
			});

			expect(instance.files.some(({ path }) => path.endsWith('dist/iife/index.js'))).toBe(true);
			expect(instance.files.some(({ path }) => path.endsWith('dist/iife/utils.js'))).toBe(true);
		});

		it('inlines split chunks via the virtual loader for self-contained IIFE output', async () => {
			const { dir, cleanup: c } = await TestHelper.createTempProject({
				files: {
					'src/shared.ts': 'export const shared = 10;',
					'src/index.ts': "import { shared } from './shared.js'; export const a = shared + 1;",
					'src/utils.ts': "import { shared } from './shared.js'; export const b = shared + 2;",
				}
			});
			cleanup = c;

			const instance = createIifePluginHandle();
			await build({
				entryPoints: {
					index: join(dir, 'src/index.ts'),
					utils: join(dir, 'src/utils.ts'),
				},
				outdir: join(dir, 'dist'),
				format: 'esm',
				bundle: true,
				splitting: true,
				platform: 'node',
				packages: 'external',
				plugins: [instance.plugin],
				logLevel: 'silent',
			});

			// The split shared chunk must be inlined into each self-contained IIFE entry.
			const iife = getOutputText(instance, 'dist/iife/index.js');
			expect(iife).toContain('10');
			expect(iife).not.toContain('import');
		});

		it('marks bare specifiers as external in the IIFE build', async () => {
			const { dir, cleanup: c } = await TestHelper.createTempProject({
				files: {
					'src/index.ts': "import { dirname } from 'node:path'; export const dir = dirname('/a/b');",
				}
			});
			cleanup = c;

			const instance = createIifePluginHandle();
			await build({
				entryPoints: { index: join(dir, 'src/index.ts') },
				outdir: join(dir, 'dist'),
				format: 'esm',
				bundle: true,
				platform: 'node',
				packages: 'external',
				plugins: [instance.plugin],
				logLevel: 'silent',
			});

			// The bare specifier stays external (imported), not inlined, in the IIFE output.
			const iife = getOutputText(instance, 'dist/iife/index.js');
			expect(iife).toContain('node:path');
		});
	});
});
