import { describe, it, expect, afterEach, vi, type MockInstance } from 'vitest';
import { access, copyFile, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { context, type BuildContext } from 'esbuild';
import { TypeScriptProject } from '../../src/project/type-script-project';
import { Files } from '../../src/shared/files';
import { Logger } from '../../src/logging/logger';
import { Paths } from '../../src/shared/paths';
import { processManager } from '../../src/runtime/process-manager';
import { TestHelper } from '../helpers/test-helper';
import { alwaysUndefined } from '../../src/shared/constants';
import { PerformancePhase } from '../../src/logging/performance-phase';
import { bundleDeclarations } from '../../src/dts/declaration-bundler';
import { EsbuildRunner } from '../../src/project/esbuild-runner';
import { flushPerformanceLog } from '../../src/decorators/performance-logger';
import { API, ModuleKind, ModuleResolutionKind } from 'typescript/sync';
import { ScriptTarget } from 'typescript/ast';

vi.mock('esbuild', async (importOriginal) => {
	const actual = await importOriginal<typeof import('esbuild')>();
	return { ...actual, context: vi.fn(actual.context) };
});

vi.mock('../../src/dts/declaration-bundler', async (importOriginal) => {
	const actual = await importOriginal<typeof import('../../src/dts/declaration-bundler')>();
	return { ...actual, bundleDeclarations: vi.fn(actual.bundleDeclarations) };
});

// Temporary fixture removal may cause operational errors during cleanup.
vi.mock('@d1g1tal/watchr', async (importOriginal) => {
	const actual = await importOriginal<typeof import('@d1g1tal/watchr')>();
	class SafeWatchr extends actual.Watchr {
		constructor(...args: ConstructorParameters<typeof actual.Watchr>) {
			super(args[0], { ...args[1], handlers: { ...args[1]?.handlers, error: () => {} } });
		}
	}
	return { ...actual, Watchr: SafeWatchr };
});

describe('TypeScriptProject', () => {
	let cleanup: (() => Promise<void>) | undefined;

	afterEach(async () => {
		processManager.close();
		await cleanup?.();
		cleanup = undefined;
		process.exitCode = undefined;
	});

	describe('build', () => {
		it.each([
			{ label: 'JSON target', target: 'ES2018', apiTarget: undefined, preservesModernSyntax: false },
			{ label: 'API target', target: 'ES2022', apiTarget: ScriptTarget.ES2018, preservesModernSyntax: false },
			{ label: 'default target', target: undefined, apiTarget: undefined, preservesModernSyntax: true }
		])('uses the $label for JavaScript output', async ({ target, apiTarget, preservesModernSyntax }) => {
			const { dir, cleanup: c } = await TestHelper.createTempProject({
				files: { 'src/index.ts': 'export function read(input?: { value?: string }): string { return input?.value ?? "fallback"; }' },
				tsconfig: { compilerOptions: { target, declaration: false } }
			});
			cleanup = c;

			const project = new TypeScriptProject(dir, apiTarget === undefined ? {} : { compilerOptions: { target: apiTarget } });
			try {
				await project.build();
				expect(process.exitCode).toBeUndefined();
				const output = await readFile(join(dir, 'dist/index.js'), 'utf8');
				expect(output.includes('?.')).toBe(preservesModernSyntax);
				expect(output.includes('??')).toBe(preservesModernSyntax);
				const module = await TestHelper.importOutput<{ read(input?: { value?: string }): string }>(join(dir, 'dist/index.js'));
				expect(module.read()).toBe('fallback');
				expect(module.read({ value: 'value' })).toBe('value');
			} finally {
				await project.close();
			}
		});

		it('runs output phases on every build and rebuilds when an artifact disappears', async () => {
			const { dir, cleanup: c } = await TestHelper.createTempProject({
				files: { 'src/index.ts': 'export const value: number = 1;' },
				tsconfig: { compilerOptions: { declaration: true }, tsbuild: { clean: false } }
			});
			cleanup = c;
			const transpile = vi.spyOn(EsbuildRunner.prototype, 'run');
			const project = new TypeScriptProject(dir);
			try {
				await project.build();
				const original = await readFile(join(dir, 'dist/index.d.ts'), 'utf8');
				transpile.mockClear();
				const declarationsBefore = vi.mocked(bundleDeclarations).mock.calls.length;
				await project.build();
				expect(transpile).toHaveBeenCalledOnce();
				expect(vi.mocked(bundleDeclarations).mock.calls).toHaveLength(declarationsBefore + 1);
				await rm(join(dir, 'dist/index.d.ts'));
				transpile.mockClear();
				await project.build();
				expect(transpile).toHaveBeenCalledOnce();
				expect(await readFile(join(dir, 'dist/index.d.ts'), 'utf8')).toBe(original);
				expect(process.exitCode).toBeUndefined();
			} finally {
				await project.close();
				transpile.mockRestore();
			}
		});

		it('logs initialization first and reconciles displayed build overhead', async () => {
			const { dir, cleanup: c } = await TestHelper.createTempProject();
			cleanup = c;
			const reportSpy = vi.spyOn(Logger, 'buildReport').mockImplementation(() => {});

			try {
				const project = new TypeScriptProject(dir);
				await project.build();
				flushPerformanceLog();
				await project.close();

				const report = reportSpy.mock.calls[0][0];
				const phaseDuration = (name: string) => report.phases.find(phase => phase.name === name)?.ms ?? 0;

				expect(report).toMatchObject({ style: 'summary', success: true });
				expect(report.phases.map(({ name }) => name)).toEqual([ PerformancePhase.INITIALIZATION, PerformancePhase.COMPILE, PerformancePhase.BUNDLE, PerformancePhase.DECLARATIONS, PerformancePhase.TRANSPILE ]);
				expect(report.durationMs).toBe(phaseDuration(PerformancePhase.INITIALIZATION) + phaseDuration(PerformancePhase.COMPILE) + phaseDuration(PerformancePhase.BUNDLE) + (report.overheadMs ?? 0));
			} finally {
				reportSpy.mockRestore();
			}
		});

		it('starts declaration bundling and transpilation concurrently', async () => {
			const { dir, cleanup: c } = await TestHelper.createTempProject({
				files: { 'src/index.ts': 'export const value = 1;' },
				tsconfig: { compilerOptions: { declaration: true }, tsbuild: { clean: false } }
			});
			cleanup = c;
			const declarationStarted = Promise.withResolvers<void>();
			const transpileStarted = Promise.withResolvers<void>();
			const declarationSpy = vi.mocked(bundleDeclarations).mockImplementationOnce(async () => {
				declarationStarted.resolve();
				await transpileStarted.promise;
				return [];
			});
			const transpileSpy = vi.spyOn(EsbuildRunner.prototype, 'run').mockImplementationOnce(async () => {
				transpileStarted.resolve();
				await declarationStarted.promise;
				return [];
			});

			try {
				const project = new TypeScriptProject(dir);
				await project.build();
				await project.close();

				expect(declarationSpy).toHaveBeenCalledOnce();
				expect(transpileSpy).toHaveBeenCalledOnce();
			} finally {
				declarationSpy.mockRestore();
				transpileSpy.mockRestore();
			}
		});

		it('emits JS output for a simple ESM project', async () => {
			const { dir, cleanup: c } = await TestHelper.createTempProject({
				files: { 'src/index.ts': 'export const hello = "world";' }
			});
			cleanup = c;

			const project = new TypeScriptProject(dir);
			await project.build();
			project.close();

			const output = await TestHelper.importOutput<{ hello: string }>(join(dir, 'dist/index.js'));
			expect(output.hello).toBe('world');
		});

		it('clears project-owned declaration syntax trees on close', async () => {
			const { dir, cleanup: c } = await TestHelper.createTempProject({
				files: { 'src/index.ts': 'export const value: number = 1;' }
			});
			cleanup = c;
			const project = new TypeScriptProject(dir);

			try {
				await project.build();
				const syntaxCache = vi.mocked(bundleDeclarations).mock.calls.at(-1)?.[0].sourceFileCache;
				expect(syntaxCache).toBeDefined();
				const clearSpy = vi.spyOn(syntaxCache!, 'clear');
				try {
					await project.close();
					expect(clearSpy).toHaveBeenCalledOnce();
				} finally { clearSpy.mockRestore() }
			} finally {
				await project.close();
			}
		});

		it('does not share syntax trees or cache disposal between live project instances', async () => {
			const { dir, cleanup: c } = await TestHelper.createTempProject({
				files: { 'src/index.ts': 'export interface Shape { before: string }' },
				// Exercise identical declaration paths without overlapping declaration processing.
				tsconfig: { compilerOptions: { incremental: false }, tsbuild: { clean: false } }
			});
			cleanup = c;
			const first = new TypeScriptProject(dir);
			let second: TypeScriptProject | undefined;
			try {
				await first.build();
				const firstCache = vi.mocked(bundleDeclarations).mock.calls.at(-1)![0].sourceFileCache!;
				const path = Paths.absolute(dir, 'dist/index.d.ts');
				const firstTree = firstCache.get(path)!.sourceFile;
				await writeFile(join(dir, 'src/index.ts'), 'export interface Shape { after: number }');
				second = new TypeScriptProject(dir);
				await second.build();
				const secondCache = vi.mocked(bundleDeclarations).mock.calls.at(-1)![0].sourceFileCache!;
				expect(secondCache).not.toBe(firstCache);
				expect(secondCache.get(path)!.sourceFile).not.toBe(firstTree);
				expect(secondCache.get(path)!.text).toContain('after: number');
				expect(firstCache.get(path)!.sourceFile).toBe(firstTree);
				expect(firstCache.get(path)!.text).toContain('before: string');
				await first.close();
				expect(firstCache.size).toBe(0);
				expect(secondCache.size).toBe(1);
				await second.close();
				expect(secondCache.size).toBe(0);
				expect(process.exitCode).toBeUndefined();
			} finally {
				await Promise.all([ first.close(), second?.close() ]);
			}
		});

		it('runs a scoped TypeScript plugin with non-erasable syntax and project path aliases', async () => {
			const { dir, cleanup: c } = await TestHelper.createTempProject({
				files: {
					'src/index.ts': 'export const hello = "world";',
					'build-support/message.ts': 'export const message = "plugin-ran";',
					'build/plugin.ts': [
						'import { writeFile } from "node:fs/promises";',
						'import { join } from "node:path";',
						'import { message } from "@plugin/message";',
						'import type { Plugin } from "esbuild";',
						'enum Output { Marker = "plugin-output.txt" }',
						'export default function (): Plugin {',
						'  return {',
						'    name: "scoped-typescript-plugin",',
						'    setup(build) {',
						'      build.onEnd(() => writeFile(join(build.initialOptions.absWorkingDir!, Output.Marker), message));',
						'    },',
						'  };',
						'}'
					].join('\n')
				},
				tsconfig: {
					compilerOptions: {
						paths: { '@plugin/*': [ './build-support/*' ] }
					},
					tsbuild: { plugins: [ './build/plugin.ts' ] }
				}
			});
			cleanup = c;

			const project = new TypeScriptProject(dir);
			await project.build();
			project.close();

			await expect(readFile(join(dir, 'plugin-output.txt'), 'utf8')).resolves.toBe('plugin-ran');
			expect(process.exitCode).toBeUndefined();
		});

		it('emits bundled .d.ts when declaration is true', async () => {
			const { dir, cleanup: c } = await TestHelper.createTempProject({
				files: { 'src/index.ts': 'export const value: number = 42;' },
				tsconfig: { compilerOptions: { declaration: true, outDir: './dist' } }
			});
			cleanup = c;

			const project = new TypeScriptProject(dir);
			await project.build();
			project.close();

			const dts = await readFile(join(dir, 'dist/index.d.ts'), 'utf8');
			expect(dts).toContain('value');
		});

		it('builds its public declarations without exposing internal guards or introducing cycles', async () => {
			const { dir, cleanup: c } = await TestHelper.createTempProject();
			cleanup = c;
			const warn = vi.spyOn(Logger, 'warn').mockImplementation(() => {});

			try {
				await copyFile('package.json', join(dir, 'package.json'));
				await using project = new TypeScriptProject(process.cwd(), {
					compilerOptions: { outDir: join(dir, 'dist'), incremental: false },
					tsbuild: { clean: false }
				});
				await project.build();
				expect(process.exitCode).toBeUndefined();
				expect(warn).not.toHaveBeenCalledWith(expect.stringContaining('Circular dependency detected:'));

				const consumer = join(dir, 'consumer.ts');
				await writeFile(consumer, `import type { TypeScriptProject } from '@d1g1tal/tsbuild';
// @ts-expect-error Guard factories are internal.
import { predicateOfShape } from '@d1g1tal/tsbuild';
// @ts-expect-error Guard factories are internal.
import { predicateOfTuple } from '@d1g1tal/tsbuild';
// @ts-expect-error Guard types are internal.
import type { TypePredicate } from '@d1g1tal/tsbuild';
// @ts-expect-error There is no public guard entry point.
import * as guards from '@d1g1tal/tsbuild/type-guard';
type Options = NonNullable<ConstructorParameters<typeof TypeScriptProject>[1]>;
const styles = ['dashboard', 'pipeline', 'artifacts', 'summary', 'detailed'] as const;
const options: Options[] = styles.map(outputStyle => ({ tsbuild: { outputStyle } }));
// @ts-expect-error invalid output style
const invalid: Options = { tsbuild: { outputStyle: 'invalid' } };
export { options, invalid };`);

				using api = new API({ cwd: dir });
				using snapshot = api.createSnapshot({
					createPrograms: [ { rootFiles: [ consumer ], compilerOptions: { target: ScriptTarget.ESNext, module: ModuleKind.ESNext, moduleResolution: ModuleResolutionKind.Bundler, strict: true, noEmit: true, skipLibCheck: false, types: [ 'node' ] } } ]
				});
				const [ program ] = snapshot.operation.createdPrograms;
				expect([ ...program.getProgramDiagnostics(), ...program.getSyntacticDiagnostics(), ...program.getGlobalDiagnostics(), ...program.getSemanticDiagnostics() ]).toEqual([]);
			} finally {
				warn.mockRestore();
			}
		});

		it('rebuilds successfully after a phase failure', async () => {
			const { dir, cleanup: c } = await TestHelper.createTempProject({
				files: { 'src/index.ts': 'export const value: number = 42;' },
				tsconfig: { compilerOptions: { declaration: true } }
			});
			cleanup = c;

			let fail = true;
			const plugin = {
				name: 'fail-once',
				setup(build: { onEnd: (callback: () => void) => void }) {
					build.onEnd(() => {
						if (fail) { throw new Error('intentional phase failure') }
					});
				}
			};

			const first = new TypeScriptProject(dir, { tsbuild: { plugins: [ plugin ] } });
			await first.build();
			first.close();

			process.exitCode = undefined;
			fail = false;
			const second = new TypeScriptProject(dir, { tsbuild: { plugins: [ plugin ] } });
			await second.build();
			second.close();

			expect(process.exitCode).toBeUndefined();
			await expect(TestHelper.importOutput<{ value: number }>(join(dir, 'dist/index.js'))).resolves.toMatchObject({ value: 42 });
		});

		it('writes shebang entry points with executable mode from the start', async () => {
			const { dir, cleanup: c } = await TestHelper.createTempProject({
				files: { 'src/index.ts': '#!/usr/bin/env node\nexport const value = 1;' },
				tsconfig: { compilerOptions: { declaration: false } }
			});
			cleanup = c;

			const originalWriteFiles = Files.writeFiles.bind(Files);
			let capturedEntries: Parameters<typeof Files.writeFiles>[1] = [];
			const writeFilesSpy = vi.spyOn(Files, 'writeFiles').mockImplementation(async (projectDirectory, entries) => {
				capturedEntries = entries;
				return await originalWriteFiles(projectDirectory, entries);
			});
			const chmodSpy = vi.spyOn(Files, 'chmod').mockImplementation(async () => {
				throw new Error('chmod should not be used for shebang writes');
			});

			try {
				const project = new TypeScriptProject(dir);
				await project.build();
				project.close();

				const entry = capturedEntries.find((entry) => entry.path === join(dir, 'dist/index.js'));
				expect(entry?.options).toMatchObject({ mode: 0o755 });
			} finally {
				writeFilesSpy.mockRestore();
				chmodSpy.mockRestore();
			}
		});

		it('sets exit code 1 on TypeScript type error', async () => {
			const { dir, cleanup: c } = await TestHelper.createTempProject({
				files: { 'src/index.ts': 'const x: number = "not a number"; export { x };' }
			});
			cleanup = c;

			const project = new TypeScriptProject(dir);
			await project.build();
			project.close();

			expect(process.exitCode).toBe(1);
			await expect(access(join(dir, 'dist/index.js'))).rejects.toThrow();
			await expect(access(join(dir, 'dist/index.d.ts'))).rejects.toThrow();
		});

		it('sets exit code 3 when entry point does not exist', async () => {
			const { dir, cleanup: c } = await TestHelper.createTempProject({
				files: { 'src/index.ts': 'export const x = 1;' },
				tsconfig: { tsbuild: { entryPoints: { index: './src/missing.ts' }, clean: false } }
			});
			cleanup = c;

			const project = new TypeScriptProject(dir);
			await project.build();
			project.close();

			expect(process.exitCode).toBe(3);
		});

		it('respects configured noEmit', async () => {
			const { dir, cleanup: c } = await TestHelper.createTempProject({
				files: { 'src/index.ts': 'export const x = 1;' },
				tsconfig: { compilerOptions: { noEmit: true } }
			});
			cleanup = c;

			const project = new TypeScriptProject(dir);
			await project.build();
			project.close();

			await expect(access(join(dir, 'dist/index.js'))).rejects.toThrow();
		});

		it('sets exit code 1 on type error when noEmit is true', async () => {
			const { dir, cleanup: c } = await TestHelper.createTempProject({
				files: { 'src/index.ts': 'const x: number = "bad"; export { x };' },
				tsconfig: { compilerOptions: { noEmit: true } }
			});
			cleanup = c;

			const project = new TypeScriptProject(dir);
			await project.build();
			project.close();

			expect(process.exitCode).toBe(1);
		});

		it('does not emit .d.ts when declaration is false', async () => {
			const { dir, cleanup: c } = await TestHelper.createTempProject({
				files: { 'src/index.ts': 'export const x = 1;' },
				tsconfig: { compilerOptions: { declaration: false } }
			});
			cleanup = c;

			const project = new TypeScriptProject(dir);
			await project.build();
			project.close();

			const js = await TestHelper.importOutput<{ x: number }>(join(dir, 'dist/index.js'));
			expect(js.x).toBe(1);
			await expect(access(join(dir, 'dist/index.d.ts'))).rejects.toThrow();
		});

		it('injects env vars as import.meta.env.* in output', async () => {
			const { dir, cleanup: c } = await TestHelper.createTempProject({
				files: {
					// Augment ImportMeta so TypeScript accepts import.meta.env.*
					'src/env.d.ts': 'interface ImportMeta { env: Record<string, string>; readonly url: string; }',
					'src/index.ts': 'export const url = import.meta.env.API_URL;'
				},
				tsconfig: { tsbuild: { env: { API_URL: 'https://api.example.com' }, clean: false } }
			});
			cleanup = c;

			const project = new TypeScriptProject(dir);
			await project.build();
			project.close();

			const output = await TestHelper.importOutput<{ url: string }>(join(dir, 'dist/index.js'));
			expect(output.url).toBe('https://api.example.com');
		});

		it('emits JS for multiple entry points', async () => {
			const { dir, cleanup: c } = await TestHelper.createTempProject({
				files: {
					'src/index.ts': 'export const a = 1;',
					'src/utils.ts': 'export const b = 2;'
				},
				tsconfig: { tsbuild: { entryPoints: { index: './src/index.ts', utils: './src/utils.ts' }, clean: false } }
			});
			cleanup = c;

			const project = new TypeScriptProject(dir);
			await project.build();
			project.close();

			await expect(access(join(dir, 'dist/index.js'))).resolves.toBeUndefined();
			await expect(access(join(dir, 'dist/utils.js'))).resolves.toBeUndefined();
		});

		it('names array entry points by source file stem', async () => {
			const { dir, cleanup: c } = await TestHelper.createTempProject({
				files: {
					'src/index.ts': 'export const a = 1;',
					'src/cli.ts': 'export const b = 2;'
				},
				tsconfig: { tsbuild: { entryPoints: ['./src/index.ts', './src/cli.ts'] } }
			});
			cleanup = c;

			const project = new TypeScriptProject(dir);
			await project.build();
			project.close();

			await expect(access(join(dir, 'dist/index.js'))).resolves.toBeUndefined();
			await expect(access(join(dir, 'dist/cli.js'))).resolves.toBeUndefined();
		});

		it('rejects duplicate array entry point stems during construction', async () => {
			const { dir, cleanup: c } = await TestHelper.createTempProject({
				files: { 'src/first/index.ts': 'export const a = 1;', 'src/second/index.ts': 'export const b = 2;' },
				tsconfig: { tsbuild: { entryPoints: ['./src/first/index.ts', './src/second/index.ts'] } }
			});
			cleanup = c;

			expect(() => new TypeScriptProject(dir)).toThrow('Duplicate entry point stem: index');
		});

		it('infers entry point from package.json exports when no tsbuild config', async () => {
			const { dir, cleanup: c } = await TestHelper.createTempProject({
				files: { 'src/index.ts': 'export const x = 1;' },
				tsconfig: {},
				packageJson: {
					name: 'my-lib',
					version: '1.0.0',
					type: 'module',
					exports: { '.': { import: './dist/index.js' } }
				}
			});
			cleanup = c;

			const tsconfigPath = join(dir, 'tsconfig.json');
			const raw = JSON.parse(await readFile(tsconfigPath, 'utf8'));
			delete raw.tsbuild;
			await writeFile(tsconfigPath, JSON.stringify(raw));

			const project = new TypeScriptProject(dir);
			await project.build();
			project.close();

			await expect(access(join(dir, 'dist/index.js'))).resolves.toBeUndefined();
		});

		it.each([ 'cli', 'bin/cli' ])('emits the declared binary output %s without explicit entry points', async (output) => {
			const { dir, cleanup: c } = await TestHelper.createTempProject({
				files: {
					'src/index.ts': 'export const value = 1;',
					[`src/${output}.ts`]: '#!/usr/bin/env node\nexport const value = 2;'
				},
				tsconfig: { tsbuild: { entryPoints: undefined } },
				packageJson: { exports: { '.': './dist/index.js' }, bin: { tsbuild: `./dist/${output}.js` } }
			});
			cleanup = c;

			await using project = new TypeScriptProject(dir);
			await project.build();

			await expect(access(join(dir, 'dist/index.js'))).resolves.toBeUndefined();
			await expect(access(join(dir, 'dist/tsbuild.js'))).rejects.toThrow();
			expect(await TestHelper.importOutput<{ value: number }>(join(dir, 'dist', `${output}.js`))).toMatchObject({ value: 2 });
		});

		it('emits only .d.ts when emitDeclarationOnly is true', async () => {
			const { dir, cleanup: c } = await TestHelper.createTempProject({
				files: { 'src/index.ts': 'export const value: number = 42;' },
				tsconfig: { compilerOptions: { declaration: true, emitDeclarationOnly: true }, tsbuild: { clean: false } }
			});
			cleanup = c;

			const project = new TypeScriptProject(dir);
			await project.build();
			project.close();

			await expect(access(join(dir, 'dist/index.d.ts'))).resolves.toBeUndefined();
			await expect(access(join(dir, 'dist/index.js'))).rejects.toThrow();
		});

		it('bundles a dependency forced via noExternal', async () => {
			const { dir, cleanup: c } = await TestHelper.createTempProject({
				files: { 'src/index.ts': "import MagicString from 'magic-string'; export const out = new MagicString('a').toString();" },
				tsconfig: { tsbuild: { noExternal: ['magic-string'], clean: false }, compilerOptions: { declaration: false } }
			});
			cleanup = c;

			const project = new TypeScriptProject(dir);
			await project.build();
			project.close();

			const output = await readFile(join(dir, 'dist/index.js'), 'utf8');
			expect(output).not.toMatch(/(?:from\s*|import\s*)["']magic-string["']/);
		});

		it('does not read dependency metadata when noExternal is empty', async () => {
			const { dir, cleanup: c } = await TestHelper.createTempProject({
				files: { 'src/index.ts': 'export const value = 1;' },
				tsconfig: { tsbuild: { entryPoints: { index: './src/index.ts' }, clean: false }, compilerOptions: { declaration: false } }
			});
			cleanup = c;
			const packagePath = join(dir, 'package.json');
			const readSpy = vi.spyOn(Files, 'read');

			const project = new TypeScriptProject(dir);
			await project.build();
			project.close();

			expect(readSpy.mock.calls.some(([path]) => path === packagePath)).toBe(false);
			readSpy.mockRestore();
		});

		it('expands a directory entry point into per-file entries', async () => {
			const { dir, cleanup: c } = await TestHelper.createTempProject({
				files: {
					'src/alpha.ts': 'export const alpha = 1;',
					'src/beta.ts': 'export const beta = 2;'
				},
				tsconfig: { tsbuild: { entryPoints: { lib: './src' }, bundle: false, clean: false }, compilerOptions: { declaration: false } }
			});
			cleanup = c;

			const project = new TypeScriptProject(dir);
			await project.build();
			project.close();

			await expect(access(join(dir, 'dist/alpha.js'))).resolves.toBeUndefined();
			await expect(access(join(dir, 'dist/beta.js'))).resolves.toBeUndefined();
		});

		it('emits JavaScript for nested modules of an unbundled directory entry point', async () => {
			const { dir, cleanup: c } = await TestHelper.createTempProject({
				files: {
					'src/list.ts': "import { naturalComparator } from './internal/comparator';\nexport const sort = (values: number[]): number[] => [ ...values ].sort(naturalComparator);",
					'src/internal/comparator.ts': 'export const naturalComparator = (a: number, b: number): number => a - b;'
				},
				tsconfig: { tsbuild: { entryPoints: { src: './src' }, bundle: false, clean: false }, compilerOptions: { declaration: true } }
			});
			cleanup = c;

			const project = new TypeScriptProject(dir);
			await project.build();
			project.close();

			expect(process.exitCode).toBeUndefined();
			await expect(access(join(dir, 'dist/internal/comparator.js'))).resolves.toBeUndefined();
			await expect(access(join(dir, 'dist/internal/comparator.d.ts'))).resolves.toBeUndefined();
			await expect(access(join(dir, 'dist/comparator.js'))).rejects.toThrow();
			expect(await readFile(join(dir, 'dist/list.js'), 'utf8')).toContain('./internal/comparator.js');

			const { sort } = await TestHelper.importOutput<{ sort: (values: number[]) => number[] }>(join(dir, 'dist/list.js'));
			expect(sort([ 3, 1, 2 ])).toEqual([ 1, 2, 3 ]);
		});

		it('sets exit code 3 when legacy decorator options are enabled', async () => {
			const { dir, cleanup: c } = await TestHelper.createTempProject({
				files: { 'src/index.ts': 'export const x = 1;' },
				tsconfig: { compilerOptions: { experimentalDecorators: true, emitDecoratorMetadata: true, declaration: false }, tsbuild: { clean: false } }
			});
			cleanup = c;

			const project = new TypeScriptProject(dir);
			await project.build();
			project.close();

			expect(process.exitCode).toBe(3);
		});

		it('expands ${process.env.*} references in env values', async () => {
			process.env['TSBUILD_TEST_TOKEN'] = 'expanded-secret';
			const { dir, cleanup: c } = await TestHelper.createTempProject({
				files: {
					'src/env.d.ts': 'interface ImportMeta { env: Record<string, string>; readonly url: string; }',
					'src/index.ts': 'export const token = import.meta.env.TOKEN;'
				},
				tsconfig: { tsbuild: { env: { TOKEN: '${process.env.TSBUILD_TEST_TOKEN}' }, clean: false }, compilerOptions: { declaration: false } }
			});
			cleanup = c;

			try {
				const project = new TypeScriptProject(dir);
				await project.build();
				project.close();

				const output = await TestHelper.importOutput<{ token: string }>(join(dir, 'dist/index.js'));
				expect(output.token).toBe('expanded-secret');
			} finally {
				delete process.env['TSBUILD_TEST_TOKEN'];
			}
		});

		it('warns once for each missing environment variable without exposing values', async () => {
			delete process.env['TSBUILD_MISSING_VALUE'];
			const warnSpy = vi.spyOn(Logger, 'warn').mockImplementation(() => {});
			const { dir, cleanup: c } = await TestHelper.createTempProject({
				files: {
					'src/env.d.ts': 'interface ImportMeta { env: Record<string, string>; readonly url: string; }',
					'src/index.ts': 'export const values = [import.meta.env.FIRST, import.meta.env.SECOND];'
				},
				tsconfig: {
					tsbuild: {
						env: {
							FIRST: '${process.env.TSBUILD_MISSING_VALUE}',
							SECOND: 'prefix-${process.env.TSBUILD_MISSING_VALUE}'
						},
						clean: false
					},
					compilerOptions: { declaration: false }
				}
			});
			cleanup = c;

			try {
				const project = new TypeScriptProject(dir);
				await project.build();
				project.close();

				expect(warnSpy).toHaveBeenCalledTimes(1);
				expect(warnSpy).toHaveBeenCalledWith('Environment variable TSBUILD_MISSING_VALUE is not set; substituting an empty string.');
				expect(warnSpy.mock.calls.flat().join(' ')).not.toContain('expanded-secret');
			} finally {
				warnSpy.mockRestore();
			}
		});

		it('warns with the package path when package.json is malformed during entry-point inference', async () => {
			const warnSpy = vi.spyOn(Logger, 'warn').mockImplementation(() => {});
			const { dir, cleanup: c } = await TestHelper.createTempProject({
				files: { 'src/index.ts': 'export const value = 1;' },
				tsconfig: { tsbuild: { entryPoints: undefined } }
			});
			cleanup = c;
			const packageJsonPath = join(dir, 'package.json');
			await writeFile(packageJsonPath, '{"name":');

			try {
				new TypeScriptProject(dir).close();
				expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining(packageJsonPath));
				expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('explicit entryPoints'));
			} finally {
				warnSpy.mockRestore();
			}
		});

		it('does not warn when package.json is absent during entry-point inference', async () => {
			const warnSpy = vi.spyOn(Logger, 'warn').mockImplementation(() => {});
			const { dir, cleanup: c } = await TestHelper.createTempProject({ tsconfig: { tsbuild: { entryPoints: undefined } } });
			cleanup = c;
			await rm(join(dir, 'package.json'));

			try {
				new TypeScriptProject(dir).close();
				expect(warnSpy).not.toHaveBeenCalled();
			} finally {
				warnSpy.mockRestore();
			}
		});

		it('merges explicit compilerOptions.types from tsconfig and constructor options', async () => {
			const { dir, cleanup: c } = await TestHelper.createTempProject({
				files: { 'src/index.ts': 'export const x = 1;' },
				tsconfig: { compilerOptions: { types: ['node'], declaration: false }, tsbuild: { clean: false } }
			});
			cleanup = c;

			const project = new TypeScriptProject(dir, { compilerOptions: { types: ['node'] } });
			await project.build();
			project.close();

			const output = await TestHelper.importOutput<{ x: number }>(join(dir, 'dist/index.js'));
			expect(output.x).toBe(1);
		});

	});

	describe('type-check-only builds', () => {
		it.each(['tsconfig', 'constructor'] as const)('returns the project without validating or cleaning output paths (noEmit from %s)', async (source) => {
			const { dir, cleanup: c } = await TestHelper.createTempProject({
				files: { 'src/index.ts': 'export const value: number = 1;', 'keep.txt': 'keep' },
				tsconfig: { compilerOptions: { noEmit: source === 'tsconfig' }, tsbuild: { clean: true, entryPoints: { index: './missing.ts' } } }
			});
			cleanup = c;
			const closeSpy = vi.spyOn(TypeScriptProject.prototype, 'close');

			try {
				{
					const project = new TypeScriptProject(dir, source === 'constructor' ? { compilerOptions: { noEmit: true } } : {});
					await using checked = await project.build();
					expect(checked).toBe(project);
					expect(process.exitCode).toBeUndefined();
					expect(await readFile(join(dir, 'keep.txt'), 'utf8')).toBe('keep');
					await expect(access(join(dir, 'dist/index.js'))).rejects.toThrow();
					await expect(access(join(dir, 'dist/index.d.ts'))).rejects.toThrow();
				}
				expect(closeSpy).toHaveBeenCalledOnce();
			} finally {
				closeSpy.mockRestore();
			}
		});

		it('preserves outputs when checking and allows a new project to emit', async () => {
			const { dir, cleanup: c } = await TestHelper.createTempProject({
				files: { 'src/index.ts': 'export const value: number = 1;', 'dist/keep.txt': 'keep' },
				tsconfig: { tsbuild: { clean: true } }
			});
			cleanup = c;
			{
				await using project = new TypeScriptProject(dir, { compilerOptions: { noEmit: true } });
				expect(await project.build()).toBe(project);
				await project.build();
			}
			expect(await readFile(join(dir, 'dist/keep.txt'), 'utf8')).toBe('keep');
			await expect(access(join(dir, 'dist/index.js'))).rejects.toThrow();
			await expect(access(join(dir, 'dist/index.d.ts'))).rejects.toThrow();

			await using project = new TypeScriptProject(dir);
			await project.build();
			await expect(access(join(dir, 'dist/keep.txt'))).rejects.toThrow();
			await expect(access(join(dir, 'dist/index.js'))).resolves.toBeUndefined();
			await expect(access(join(dir, 'dist/index.d.ts'))).resolves.toBeUndefined();
			expect(process.exitCode).toBeUndefined();
		});

		it('does not mark existing outputs current after checking changed inputs', async () => {
			const { dir, cleanup: c } = await TestHelper.createTempProject({
				files: { 'src/index.ts': 'export const value: number = 1;' }
			});
			cleanup = c;
			{
				await using project = new TypeScriptProject(dir);
				await project.build();
			}
			const declaration = await readFile(join(dir, 'dist/index.d.ts'), 'utf8');
			await writeFile(join(dir, 'src/index.ts'), 'export const value: string = "updated";');
			{
				await using project = new TypeScriptProject(dir, { compilerOptions: { noEmit: true } });
				await project.build();
			}
			expect(await readFile(join(dir, 'dist/index.d.ts'), 'utf8')).toBe(declaration);
			{
				await using project = new TypeScriptProject(dir);
				await project.build();
			}
			expect(await readFile(join(dir, 'dist/index.d.ts'), 'utf8')).toContain('value: string');
			expect(await readFile(join(dir, 'dist/index.js'), 'utf8')).toContain('updated');
			expect(process.exitCode).toBeUndefined();
		});

		it('returns the project after diagnostics fail so async disposal still runs', async () => {
			const { dir, cleanup: c } = await TestHelper.createTempProject({
				files: { 'src/index.ts': 'export const value: number = "bad";' },
				tsconfig: { compilerOptions: { noEmit: true } }
			});
			cleanup = c;
			const closeSpy = vi.spyOn(TypeScriptProject.prototype, 'close');

			try {
				{
					const project = new TypeScriptProject(dir);
					await using checked = await project.build();
					expect(checked).toBe(project);
					expect(process.exitCode).toBe(1);
				}
				expect(closeSpy).toHaveBeenCalledOnce();
			} finally {
				closeSpy.mockRestore();
			}
		});
	});

	describe('clean', () => {
		it('reuses canonicalized project input paths across validations', async () => {
			const { dir, cleanup: c } = await TestHelper.createTempProject();
			cleanup = c;
			const sourcePath = join(dir, 'src/index.ts');
			const canonicalSpy = vi.spyOn(Paths, 'canonical');
			const project = new TypeScriptProject(dir);

			try {
				await project.build();
				await project.clean();

				expect(canonicalSpy.mock.calls.filter(([path]) => path === sourcePath)).toHaveLength(1);
			} finally {
				project.close();
				canonicalSpy.mockRestore();
			}
		});

		it('allows a dedicated dist directory with clean enabled', async () => {
			const { dir, cleanup: c } = await TestHelper.createTempProject({
				tsconfig: { tsbuild: { clean: true } }
			});
			cleanup = c;
			const { mkdir } = await import('node:fs/promises');
			await mkdir(join(dir, 'dist'), { recursive: true });
			await writeFile(join(dir, 'dist/stale.txt'), 'stale');

			const project = new TypeScriptProject(dir);
			await project.build();
			project.close();

			await expect(access(join(dir, 'dist/index.js'))).resolves.toBeUndefined();
			await expect(access(join(dir, 'dist/stale.txt'))).rejects.toThrow();
			expect(process.exitCode).toBeUndefined();
		});

		it('removes output directory contents', async () => {
			const { dir, cleanup: c } = await TestHelper.createTempProject({
				files: { 'src/index.ts': 'export const x = 1;' },
				tsconfig: { tsbuild: { clean: false } }
			});
			cleanup = c;

			const project = new TypeScriptProject(dir);
			await project.build();
			await expect(access(join(dir, 'dist/index.js'))).resolves.toBeUndefined();

			await project.clean();
			await expect(access(join(dir, 'dist/index.js'))).rejects.toThrow();

			project.close();
		});

		it.each([
			[ 'the project directory', '.' ],
			[ 'a project ancestor', '..' ],
			[ 'a directory containing project inputs', '../' ]
		])('rejects clean output at %s before mutating the filesystem', async (_description, outDir) => {
			const { dir, cleanup: c } = await TestHelper.createTempProject({
				tsconfig: { compilerOptions: { outDir }, tsbuild: { clean: true } }
			});
			cleanup = c;
			const emptySpy = vi.spyOn(Files, 'empty');
			const writeSpy = vi.spyOn(Files, 'writeFiles');

			try {
				const project = new TypeScriptProject(dir);
				await project.build();
				project.close();

				expect(process.exitCode).toBe(3);
				expect(emptySpy).not.toHaveBeenCalled();
				expect(writeSpy).not.toHaveBeenCalled();
			} finally {
				emptySpy.mockRestore();
				writeSpy.mockRestore();
			}
		});

		it('rejects a symlink alias to the project before cleaning', async () => {
			const { dir, cleanup: c } = await TestHelper.createTempProject({
				tsconfig: { compilerOptions: { outDir: './project-alias' }, tsbuild: { clean: true } }
			});
			cleanup = c;
			const { symlink } = await import('node:fs/promises');
			await symlink(dir, join(dir, 'project-alias'));
			const emptySpy = vi.spyOn(Files, 'empty');
			const writeSpy = vi.spyOn(Files, 'writeFiles');

			try {
				const project = new TypeScriptProject(dir);
				await project.build();
				project.close();

				expect(process.exitCode).toBe(3);
				expect(emptySpy).not.toHaveBeenCalled();
				expect(writeSpy).not.toHaveBeenCalled();
			} finally {
				emptySpy.mockRestore();
				writeSpy.mockRestore();
			}
		});

		it('rejects declaration entry names that escape outDir even with clean disabled', async () => {
			const { dir, cleanup: c } = await TestHelper.createTempProject({
				tsconfig: {
					compilerOptions: { outDir: './dist', declaration: true },
					tsbuild: { clean: false, entryPoints: { '../outside': './src/index.ts' } }
				}
			});
			cleanup = c;
			const emptySpy = vi.spyOn(Files, 'empty');
			const writeSpy = vi.spyOn(Files, 'writeFiles');

			try {
				const project = new TypeScriptProject(dir);
				await project.build();
				project.close();

				expect(process.exitCode).toBe(3);
				expect(emptySpy).not.toHaveBeenCalled();
				expect(writeSpy).not.toHaveBeenCalled();
				await expect(access(join(dir, 'outside.d.ts'))).rejects.toThrow();
			} finally {
				emptySpy.mockRestore();
				writeSpy.mockRestore();
			}
		});
	});

	describe('close', () => {
		it('registers exactly once through the decorator', async () => {
			const { dir, cleanup: c } = await TestHelper.createTempProject({
				files: { 'src/index.ts': 'export const x = 1;' }
			});
			cleanup = c;
			const registerSpy = vi.spyOn(processManager, 'addCloseable');
			try {
				const project = new TypeScriptProject(dir);
				expect(registerSpy).toHaveBeenCalledExactlyOnceWith(project);
				await project.close();
			} finally {
				registerSpy.mockRestore();
			}
		});

		it('is idempotent — multiple calls do not throw', async () => {
			const { dir, cleanup: c } = await TestHelper.createTempProject({
				files: { 'src/index.ts': 'export const x = 1;' }
			});
			cleanup = c;

			const project = new TypeScriptProject(dir);
			expect(() => project.close()).not.toThrow();
			expect(() => project.close()).not.toThrow();
		});

		it('removes itself from the process manager so it is not retained after close', async () => {
			const { dir, cleanup: c } = await TestHelper.createTempProject({
				files: { 'src/index.ts': 'export const x = 1;' }
			});
			cleanup = c;

			const removeSpy = vi.spyOn(processManager, 'removeCloseable');
			const project = new TypeScriptProject(dir);
			project.close();

			expect(removeSpy).toHaveBeenCalledWith(project);
			removeSpy.mockRestore();
		});

		it('does not leave closed projects registered for process-exit cleanup (no unbounded growth)', async () => {
			const { dir, cleanup: c } = await TestHelper.createTempProject({
				files: { 'src/index.ts': 'export const x = 1;' }
			});
			cleanup = c;

			const closeSpy = vi.spyOn(TypeScriptProject.prototype, 'close');
			const projects = Array.from({ length: 5 }, () => new TypeScriptProject(dir));
			for (const project of projects) { project.close() }
			closeSpy.mockClear();

			// If closed projects were still retained by the process manager, this would re-invoke close() on each.
			process.emit('exit', 0);
			expect(closeSpy).not.toHaveBeenCalled();
			closeSpy.mockRestore();
		});
	});

	describe('repeated builds', () => {
		it('succeeds on second build with no source changes', async () => {
			const { dir, cleanup: c } = await TestHelper.createTempProject({
				files: { 'src/index.ts': 'export const x = 1;' },
				tsconfig: { tsbuild: { clean: false } }
			});
			cleanup = c;

			const project1 = new TypeScriptProject(dir);
			await project1.build();
			project1.close();

			const output1 = await readFile(join(dir, 'dist/index.js'), 'utf8');

			const project2 = new TypeScriptProject(dir);
			await project2.build();
			project2.close();

			expect(process.exitCode).toBeUndefined();
			const output2 = await readFile(join(dir, 'dist/index.js'), 'utf8');
			expect(output2).toBe(output1);
		});

		it('applies changed build options on a subsequent build', async () => {
			const { dir, cleanup: c } = await TestHelper.createTempProject({
				files: {
					'src/index.ts': 'import type { Greeting } from "./types"; export const hello: Greeting = "world";',
					'src/types.ts': 'export type Greeting = string;'
				},
				tsconfig: { compilerOptions: { declaration: true } }
			});
			cleanup = c;

			const project1 = new TypeScriptProject(dir);
			await project1.build();
			await project1.close();
			const output1 = await readFile(join(dir, 'dist/index.js'), 'utf8');
			const firstModule = await TestHelper.importOutput<{ hello: string }>(join(dir, 'dist/index.js'));

			const project2 = new TypeScriptProject(dir, { cli: { minify: true } });
			await project2.build();
			await project2.close();
			const output2 = await readFile(join(dir, 'dist/index.js'), 'utf8');
			const secondModule = await TestHelper.importOutput<{ hello: string }>(join(dir, 'dist/index.js'));

			expect(firstModule.hello).toBe('world');
			expect(secondModule.hello).toBe('world');
			expect(output2).not.toBe(output1);
			await expect(readFile(join(dir, 'dist/index.d.ts'), 'utf8')).resolves.toContain('type Greeting = string;');
		});

	});

	describe('resolveConfiguration', () => {
		it('detects browser platform from an inherited DOM lib', async () => {
			const { dir, cleanup: c } = await TestHelper.createTempProject({
				files: { 'src/index.ts': 'export const title = document.title;' }
			});
			cleanup = c;

			await writeFile(join(dir, 'base.json'), JSON.stringify({ compilerOptions: { lib: ['ES2022', 'DOM'] } }));
			await writeFile(join(dir, 'tsconfig.json'), JSON.stringify({ extends: './base.json', compilerOptions: { target: 'ES2022', module: 'ESNext', moduleResolution: 'bundler', strict: true, outDir: './dist', declaration: false }, tsbuild: { entryPoints: { index: './src/index.ts' }, clean: false } }));

			const project = new TypeScriptProject(dir);
			await project.build();
			project.close();

			expect(process.exitCode).toBeUndefined();
		});

		it('honors an explicit node platform over inherited DOM detection', async () => {
			const { dir, cleanup: c } = await TestHelper.createTempProject({
				files: { 'src/index.ts': 'export const version = process.version;' }
			});
			cleanup = c;

			await writeFile(join(dir, 'base.json'), JSON.stringify({ compilerOptions: { lib: ['ES2022', 'DOM'] } }));
			await writeFile(join(dir, 'tsconfig.json'), JSON.stringify({ extends: './base.json', compilerOptions: { target: 'ES2022', module: 'ESNext', moduleResolution: 'bundler', strict: true, outDir: './dist', declaration: false }, tsbuild: { platform: 'node', entryPoints: { index: './src/index.ts' }, clean: false } }));

			const project = new TypeScriptProject(dir);
			await project.build();
			project.close();

			expect(process.exitCode).toBeUndefined();
		});

		it('throws ConfigurationError on invalid tsconfig.json', async () => {
			const { dir, cleanup: c } = await TestHelper.createTempProject({
				files: { 'src/index.ts': 'export const x = 1;' }
			});
			cleanup = c;

			await writeFile(join(dir, 'tsconfig.json'), 'invalid json { broken');

			expect(() => new TypeScriptProject(dir)).toThrow();
		});

		it('rejects unknown JSON tsbuild keys with valid-key guidance', async () => {
			const { dir, cleanup: c } = await TestHelper.createTempProject({
				tsconfig: { tsbuild: { entyPoints: {} } }
			});
			cleanup = c;

			expect(() => new TypeScriptProject(dir)).toThrow('Unknown configuration key "tsbuild.entyPoints". Valid keys:');
		});

		it.each([
			[ 'dts', { dts: { entyPoints: [] } }, 'tsbuild.dts.entyPoints' ],
			[ 'banner', { banner: { html: 'banner' } }, 'tsbuild.banner.html' ],
			[ 'footer', { footer: { html: 'footer' } }, 'tsbuild.footer.html' ],
			[ 'iife', { iife: { name: 'Example' } }, 'tsbuild.iife.name' ]
		])('rejects unknown %s keys with their complete path', async (_name, tsbuild, path) => {
			const { dir, cleanup: c } = await TestHelper.createTempProject({ tsconfig: { tsbuild } });
			cleanup = c;

			expect(() => new TypeScriptProject(dir)).toThrow(`Unknown configuration key "${path}"`);
		});

		it.each([
			[ 'minify', true ],
			[ 'watch', true ]
		])('rejects tsconfig %s with CLI guidance', async (option, value) => {
			const { dir, cleanup: c } = await TestHelper.createTempProject({ tsconfig: { tsbuild: { [option]: value } } });
			cleanup = c;

			expect(() => new TypeScriptProject(dir)).toThrow(`Configuration option "tsbuild.${option}" is CLI-only; use the "--${option}" command-line option.`);
		});

		it('validates only the JSON source and preserves programmatic plugin objects', async () => {
			const { dir, cleanup: c } = await TestHelper.createTempProject();
			cleanup = c;
			const plugin = { name: 'programmatic-plugin', setup: alwaysUndefined };

			expect(() => new TypeScriptProject(dir, { tsbuild: { plugins: [ plugin ] } })).not.toThrow();
		});

		it('does not validate tsbuild keys in an extended config', async () => {
			const { dir, cleanup: c } = await TestHelper.createTempProject();
			cleanup = c;

			await writeFile(join(dir, 'base.json'), JSON.stringify({ tsbuild: { unknownInheritedKey: true } }));
			await writeFile(join(dir, 'tsconfig.json'), JSON.stringify({ extends: './base.json', tsbuild: { clean: false } }));

			expect(() => new TypeScriptProject(dir)).not.toThrow();
		});

		it('does not throw when package.json is malformed', async () => {
			const { dir, cleanup: c } = await TestHelper.createTempProject({
				files: { 'src/index.ts': 'export const x = 1;' }
			});
			cleanup = c;

			const tsconfigPath = join(dir, 'tsconfig.json');
			const raw = JSON.parse(await readFile(tsconfigPath, 'utf8'));
			delete raw.tsbuild;
			await writeFile(tsconfigPath, JSON.stringify(raw));
			await writeFile(join(dir, 'package.json'), '{ invalid json }}}');

			expect(() => new TypeScriptProject(dir)).not.toThrow();
		});

		it('warns when package.json export paths do not match outDir', async () => {
			const { dir, cleanup: c } = await TestHelper.createTempProject({
				files: { 'src/index.ts': 'export const x = 1;' },
				tsconfig: {},
				packageJson: {
					name: 'my-lib',
					version: '1.0.0',
					type: 'module',
					exports: { '.': { import: './lib/index.js' } }
				}
			});
			cleanup = c;

			const tsconfigPath = join(dir, 'tsconfig.json');
			const raw = JSON.parse(await readFile(tsconfigPath, 'utf8'));
			delete raw.tsbuild;
			await writeFile(tsconfigPath, JSON.stringify(raw));

			// Export path (./lib) does not match outDir (./dist) → inference fails and warns,
			// but construction still succeeds by falling back to default entry points.
			expect(() => new TypeScriptProject(dir)).not.toThrow();
		});

		it('detects browser platform when lib includes DOM', async () => {
			const { dir, cleanup: c } = await TestHelper.createTempProject({
				files: { 'src/index.ts': 'export const x = 1;' },
				tsconfig: {
					compilerOptions: { lib: ['DOM', 'ESNext'], declaration: false },
					tsbuild: { clean: false, bundle: false }
				}
			});
			cleanup = c;

			const project = new TypeScriptProject(dir);
			await project.build();
			project.close();

			expect(process.exitCode).toBeUndefined();
		});
	});

	describe('watch mode', () => {
		it('starts watching and close() cleans up the watcher', async () => {
			const { dir, cleanup: c } = await TestHelper.createTempProject({
				files: { 'src/index.ts': 'export const x = 1;' },
				tsconfig: { tsbuild: { clean: false } }
			});
			cleanup = c;

			const project = new TypeScriptProject(dir, { tsbuild: { clean: false }, cli: { watch: true } });
			await project.build();
			await new Promise<void>(resolve => setImmediate(resolve));

			expect(() => project.close()).not.toThrow();
		});
	});

	describe('async cleanup', () => {
		it('disposes a context created during shutdown before close resolves without resurrecting the watcher', async () => {
			const { dir, cleanup: cleanupProject } = await TestHelper.createTempProject({
				files: { 'src/index.ts': 'export const value = 1;' },
				tsconfig: { compilerOptions: { declaration: false }, tsbuild: { clean: false } }
			});
			cleanup = cleanupProject;

			const { Watchr } = await import('@d1g1tal/watchr');
			const contextMock = vi.mocked(context);
			const originalContext = contextMock.getMockImplementation()!;
			const contextEntered = Promise.withResolvers<void>();
			const releaseContext = Promise.withResolvers<void>();
			const disposeEntered = Promise.withResolvers<void>();
			const releaseDispose = Promise.withResolvers<void>();
			const events: string[] = [];
			let disposeSpy: MockInstance<BuildContext['dispose']> | undefined;
			let disposeContext: (() => Promise<void>) | undefined;
			let disposed = false;
			let build: Promise<TypeScriptProject | null> | undefined;
			const watcherStartSpy = vi.spyOn(Watchr.prototype, 'start');
			const project = new TypeScriptProject(dir, { cli: { watch: true } });

			try {
				contextMock.mockImplementation(async (options) => {
					contextEntered.resolve();
					await releaseContext.promise;
					const watchContext = await originalContext(options);
					disposeContext = watchContext.dispose.bind(watchContext);
					disposeSpy = vi.spyOn(watchContext, 'dispose').mockImplementation(async () => {
						disposeEntered.resolve();
						await releaseDispose.promise;
						await disposeContext!();
						disposed = true;
						events.push('disposed');
					});
					return watchContext;
				});
				build = project.build();
				await Promise.race([ contextEntered.promise, build.then(() => { throw new Error('Build completed before entering context creation') }) ]);

				const closing = project.close();
				const closed = closing.then(() => { events.push('closed') });
				expect(project.close()).toBe(closing);
				await Promise.resolve();
				expect(events).toEqual([]);

				releaseContext.resolve();
				await Promise.race([ disposeEntered.promise, closed ]);
				expect(disposeSpy).toHaveBeenCalledOnce();
				expect(events).toEqual([]);
				releaseDispose.resolve();
				await Promise.all([ build, closed ]);

				expect(events).toEqual([ 'disposed', 'closed' ]);
				expect(disposeSpy).toHaveBeenCalledOnce();
				expect(watcherStartSpy).not.toHaveBeenCalled();
				expect(process.exitCode).toBeUndefined();
			} finally {
				releaseContext.resolve();
				releaseDispose.resolve();
				try {
					await Promise.allSettled([ build, project.close() ]);
					if (!disposed) { await disposeContext?.() }
				} finally {
					disposeSpy?.mockRestore();
					watcherStartSpy.mockRestore();
					contextMock.mockImplementation(originalContext);
				}
			}
		});

		it('waits for an in-flight build before releasing state', async () => {
			const { dir, cleanup: c } = await TestHelper.createTempProject({
				files: { 'src/index.ts': 'export const x = 1;' },
				tsconfig: { compilerOptions: { declaration: true }, tsbuild: { clean: false } }
			});
			cleanup = c;

			let releaseClean!: () => void;
			let cleanStarted!: () => void;
			const cleanReady = new Promise<void>((resolve) => { cleanStarted = resolve });
			const pendingClean = new Promise<void>((resolve) => { releaseClean = resolve });
			const originalRun = EsbuildRunner.prototype.run;
			const runSpy = vi.spyOn(EsbuildRunner.prototype, 'run').mockImplementation(async function (this: EsbuildRunner, entryPoints) {
				cleanStarted();
				await pendingClean;
				return originalRun.call(this, entryPoints);
			});

			try {
				const project = new TypeScriptProject(dir);
				const build = project.build();
				await cleanReady;

				const closing = project.close();
				let settled = false;
				void closing.then(() => { settled = true });
				await Promise.resolve();
				expect(settled).toBe(false);

				releaseClean();
				await build;
				await closing;
			} finally {
				runSpy.mockRestore();
			}
		});

		it.each([
			{ esbuildFails: false },
			{ esbuildFails: true }
		])('disposes in order, releases compiler state, and reports the earliest failure (esbuild fails: $esbuildFails)', async ({ esbuildFails }) => {
			const { dir, cleanup: c } = await TestHelper.createTempProject({ tsconfig: { tsbuild: { clean: false } } });
			cleanup = c;
			const compilerError = new Error('compiler disposal failed');
			const esbuildError = new Error('esbuild disposal failed');
			const expected = esbuildFails ? esbuildError : compilerError;
			const events: string[] = [];
			const errorLog = vi.spyOn(Logger, 'error').mockImplementation(() => {});
			const dispose = API.prototype[Symbol.dispose];
			const spy = vi.spyOn(API.prototype, Symbol.dispose).mockImplementation(function (this: API) {
				events.push('compiler');
				dispose.call(this);
				throw compilerError;
			});
			let contextSpy: MockInstance<BuildContext['dispose']> | undefined;
			try {
				const project = new TypeScriptProject(dir, { cli: { watch: true } });
				await project.build();
				const watchContext = await vi.mocked(context).mock.results.at(-1)!.value as BuildContext;
				const disposeContext = watchContext.dispose.bind(watchContext);
				contextSpy = vi.spyOn(watchContext, 'dispose').mockImplementation(async () => {
					events.push('esbuild');
					await disposeContext();
					if (esbuildFails) { throw esbuildError }
				});
				const syntaxCache = vi.mocked(bundleDeclarations).mock.calls.at(-1)![0].sourceFileCache!;
				expect(syntaxCache.size).toBeGreaterThan(0);

				const closing = project.close();
				await expect(closing).rejects.toBe(expected);
				expect(errorLog).toHaveBeenCalledWith(`Graceful shutdown failed: ${expected.message}`);
				expect(events).toEqual([ 'esbuild', 'compiler' ]);
				expect(syntaxCache.size).toBe(0);
				expect(project.close()).toBe(closing);
				expect(contextSpy).toHaveBeenCalledOnce();
				expect(spy).toHaveBeenCalledOnce();
			} finally { contextSpy?.mockRestore(); spy.mockRestore(); errorLog.mockRestore() }
		});

		it('releases compiler state when the in-flight build fails during shutdown', async () => {
			const { dir, cleanup: c } = await TestHelper.createTempProject({ tsconfig: { tsbuild: { clean: false } } });
			cleanup = c;
			const transpileStarted = Promise.withResolvers<void>();
			const releaseTranspile = Promise.withResolvers<void>();
			const contextMock = vi.mocked(context);
			const originalContext = contextMock.getMockImplementation()!;
			const disposed = Promise.withResolvers<void>();
			const dispose = API.prototype[Symbol.dispose];
			const spy = vi.spyOn(API.prototype, Symbol.dispose).mockImplementation(function (this: API) {
				dispose.call(this);
				disposed.resolve();
			});
			const project = new TypeScriptProject(dir, { cli: { watch: true } });
			try {
				contextMock.mockImplementation(async () => {
					transpileStarted.resolve();
					await releaseTranspile.promise;
					throw new Error('transpile failed');
				});
				const build = project.build();
				await transpileStarted.promise;

				const closing = project.close();
				expect(spy).not.toHaveBeenCalled();
				releaseTranspile.resolve();
				await build;
				await closing;
				await disposed.promise;
				expect(spy).toHaveBeenCalledOnce();
			} finally {
				releaseTranspile.resolve();
				contextMock.mockImplementation(originalContext);
				spy.mockRestore();
			}
		});

		it('keeps compiler resources alive after a shutdown timeout until esbuild disposal drains', async () => {
			const { dir, cleanup: c } = await TestHelper.createTempProject();
			cleanup = c;
			const pending = Promise.withResolvers<void>();
			const disposed = Promise.withResolvers<void>();
			const dispose = API.prototype[Symbol.dispose];
			const spy = vi.spyOn(API.prototype, Symbol.dispose).mockImplementation(function (this: API) {
				dispose.call(this);
				disposed.resolve();
			});
			const project = new TypeScriptProject(dir, { cli: { watch: true } });
			let contextSpy: MockInstance<BuildContext['dispose']> | undefined;
			try {
				await project.build();
				const syntaxCache = vi.mocked(bundleDeclarations).mock.calls.at(-1)![0].sourceFileCache!;
				expect(syntaxCache.size).toBeGreaterThan(0);
				const watchContext = await vi.mocked(context).mock.results.at(-1)!.value as BuildContext;
				const disposeContext = watchContext.dispose.bind(watchContext);
				contextSpy = vi.spyOn(watchContext, 'dispose').mockImplementation(async () => {
					await pending.promise;
					await disposeContext();
				});
				const closing = project.close(1);
				await expect(closing).rejects.toThrow('timed out after 1ms');
				expect(spy).not.toHaveBeenCalled();
				expect(syntaxCache.size).toBeGreaterThan(0);
				expect(project.close()).toBe(closing);
				pending.resolve();
				await disposed.promise;
				expect(spy).toHaveBeenCalledOnce();
				expect(syntaxCache.size).toBe(0);
			} finally {
				pending.resolve();
				await disposed.promise;
				contextSpy?.mockRestore();
				spy.mockRestore();
			}
		});

		it('waits for watch context disposal exactly once', async () => {
			const { dir, cleanup: c } = await TestHelper.createTempProject({
				files: { 'src/index.ts': 'export const x = 1;' },
				tsconfig: { tsbuild: { clean: false } }
			});
			cleanup = c;

			const project = new TypeScriptProject(dir, { cli: { watch: true } });
			await project.build();
			const watchContext = await vi.mocked(context).mock.results.at(-1)!.value;
			const dispose = watchContext.dispose.bind(watchContext);
			let release!: () => void;
			const pendingDispose = new Promise<void>((resolve) => { release = resolve });
			const disposeSpy = vi.spyOn(watchContext, 'dispose').mockImplementation(async () => {
				await pendingDispose;
				await dispose();
			});
			try {
				const closing = project.close();
				expect(project.close()).toBe(closing);
				let settled = false;
				void closing.then(() => { settled = true });
				await Promise.resolve();
				expect(disposeSpy).toHaveBeenCalledOnce();
				expect(settled).toBe(false);
				release();
				await closing;
				expect(disposeSpy).toHaveBeenCalledOnce();
			} finally {
				release();
				await project.close();
				disposeSpy.mockRestore();
			}
		});

		it.each([ false, true ])('releases project resources when await using scope exits: %s', async (throws) => {
			const { dir, cleanup: c } = await TestHelper.createTempProject({
				files: { 'src/index.ts': 'export const x = 1;' },
				tsconfig: { compilerOptions: { declaration: true }, tsbuild: { clean: false } }
			});
			cleanup = c;
			const project = new TypeScriptProject(dir);
			await project.build();
			const sourceFileCache = vi.mocked(bundleDeclarations).mock.calls.at(-1)![0].sourceFileCache!;
			const scopeError = new Error('scope failed');
			const outcome = (async () => {
				await using resource = project;
				expect(resource).toBe(project);
				if (throws) { throw scopeError }
			})();

			if (throws) { await expect(outcome).rejects.toBe(scopeError) } else { await expect(outcome).resolves.toBeUndefined() }
			expect(sourceFileCache.size).toBe(0);
		});

		it('rejects invalid timeouts without preventing later cleanup', async () => {
			const { dir, cleanup: c } = await TestHelper.createTempProject({
				files: { 'src/index.ts': 'export const x = 1;' }
			});
			cleanup = c;
			const project = new TypeScriptProject(dir);
			for (const timeout of [ -1, NaN, Infinity ]) {
				await expect(project.close(timeout)).rejects.toThrow('finite non-negative');
			}
			await expect(project.close(0)).resolves.toBeUndefined();
		});
	});
});
