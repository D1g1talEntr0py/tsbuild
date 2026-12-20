import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

vi.mock('node:fs', async () => {
	const memfs = await import('memfs');
	return memfs.fs;
});

vi.mock('node:fs/promises', async () => {
	const memfs = await import('memfs');
	return memfs.fs.promises;
});

import { vol, fs as memfs } from 'memfs';
import { join } from 'node:path';
import { createWriteOutputPlugin } from '../../src/plugins/output';
import type { AbsolutePath, WrittenFile } from '../../src/shared/types';
import type { BuildResult, Metafile, OnEndResult, OutputFile, PluginBuild } from 'esbuild';

const outputDir = '/test-output' as AbsolutePath;

function outputImport(path: string): Metafile['outputs'][string]['imports'][number] {
	return { path, kind: 'import-statement' as Metafile['outputs'][string]['imports'][number]['kind'] };
}

function buildResultWith(outputFiles: OutputFile[], outputs: Record<string, Partial<Metafile['outputs'][string]>>): BuildResult {
	const full: Metafile['outputs'] = {};
	for (const [path, meta] of Object.entries(outputs)) {
		full[path] = { bytes: 0, inputs: {}, imports: [], exports: [], ...meta };
	}

	return {
		errors: [],
		warnings: [],
		outputFiles,
		metafile: { inputs: {}, outputs: full },
	} as unknown as BuildResult;
}

function outputFile(path: string, text: string): OutputFile {
	return { path, contents: Buffer.from(text), hash: 'hash', text };
}

function lazyOutputFile(path: string, text: string, onText: () => void): OutputFile {
	const file = { path, contents: Buffer.from(text), hash: 'hash', text } as OutputFile;
	Object.defineProperty(file, 'text', { enumerable: true, get: () => { onText(); return text } });
	return file;
}

describe('outputPlugin', () => {
	let onEndCallback: (result: BuildResult) => Promise<void | OnEndResult>;
	let onWritten: (writtenFiles: WrittenFile[]) => void;

	beforeEach(() => {
		vol.reset();
		vol.mkdirSync(outputDir, { recursive: true });
		onWritten = vi.fn() as unknown as typeof onWritten;

		const build: Partial<PluginBuild> = {
			onEnd: vi.fn((callback) => { onEndCallback = callback }),
		};
		createWriteOutputPlugin(outputDir, onWritten).setup(build as PluginBuild);
	});

	afterEach(() => { vol.reset() });

	it('rejects missing relative imports before writing unbundled output', async () => {
		const filePath = join(outputDir, 'index.js');
		let validationResult: void | OnEndResult;
		const pluginBuild: Partial<PluginBuild> = {
			onEnd: vi.fn((callback) => { onEndCallback = callback })
		};
		createWriteOutputPlugin(outputDir, onWritten, { resolveImports: true }).setup(pluginBuild as PluginBuild);

		validationResult = await onEndCallback(buildResultWith(
			[outputFile(filePath, 'import "./utils.js";')],
			{ 'index.js': { entryPoint: 'src/index.ts', imports: [outputImport('./utils.js')] } }
		));

		expect(validationResult?.errors).toEqual([
			{ text: 'Unbundled output "index.js" imports "./utils.js", but no matching output was generated. Add it to tsbuild.entryPoints alongside the other required entries.' }
		]);
		expect(onWritten).not.toHaveBeenCalled();
		await expect(memfs.promises.access(filePath)).rejects.toThrow();
	});

	it('accepts extensionless relative imports when the rewritten output exists', async () => {
		const indexPath = join(outputDir, 'index.js');
		const depPath = join(outputDir, 'dep.js');
		let validationResult: void | OnEndResult;
		const pluginBuild: Partial<PluginBuild> = {
			onEnd: vi.fn((callback) => { onEndCallback = callback })
		};
		createWriteOutputPlugin(outputDir, onWritten, { resolveImports: true }).setup(pluginBuild as PluginBuild);

		validationResult = await onEndCallback(buildResultWith(
			[outputFile(indexPath, 'import "./dep";'), outputFile(depPath, 'export const value = 1;')],
			{
				'index.js': { entryPoint: 'src/index.ts', imports: [outputImport('./dep')] },
				'dep.js': { entryPoint: 'src/dep.ts' }
			}
		));

		expect(validationResult).toBeUndefined();
		expect(onWritten).toHaveBeenCalledOnce();
		expect(await memfs.promises.readFile(indexPath, 'utf8')).toBe('import "./dep.js";');
	});

	it('resolves extensionless relative imports with query and fragment suffixes', async () => {
		const indexPath = join(outputDir, 'index.js');
		const depPath = join(outputDir, 'dep.js');
		const otherPath = join(outputDir, 'other.js');
		const pluginBuild: Partial<PluginBuild> = {
			onEnd: vi.fn((callback) => { onEndCallback = callback })
		};
		createWriteOutputPlugin(outputDir, onWritten, { resolveImports: true }).setup(pluginBuild as PluginBuild);

		const validationResult = await onEndCallback(buildResultWith(
			[
				outputFile(indexPath, 'import "./dep?raw#section";\nimport "./other#section?mode";'),
				outputFile(depPath, 'export const value = 1;'),
				outputFile(otherPath, 'export const other = 2;')
			],
			{
				'index.js': { entryPoint: 'src/index.ts', imports: [outputImport('./dep?raw#section'), outputImport('./other#section?mode')] },
				'dep.js': { entryPoint: 'src/dep.ts' },
				'other.js': { entryPoint: 'src/other.ts' }
			}
		));

		expect(validationResult).toBeUndefined();
		expect(await memfs.promises.readFile(indexPath, 'utf8')).toBe('import "./dep.js?raw#section";\nimport "./other.js#section?mode";');
	});

	it('does not resolve relative directory specifiers as files', async () => {
		const indexPath = join(outputDir, 'index.js');
		const pluginBuild: Partial<PluginBuild> = {
			onEnd: vi.fn((callback) => { onEndCallback = callback })
		};
		createWriteOutputPlugin(outputDir, onWritten, { resolveImports: true }).setup(pluginBuild as PluginBuild);

		const validationResult = await onEndCallback(buildResultWith(
			[outputFile(indexPath, 'import "./dir/";\nimport "./query-dir/?raw";\nimport "./fragment-dir/#section";')],
			{ 'index.js': { entryPoint: 'src/index.ts', imports: [
				outputImport('./dir/'),
				outputImport('./query-dir/?raw'),
				outputImport('./fragment-dir/#section'),
			] } }
		));

		expect(validationResult).toBeUndefined();
		expect(onWritten).toHaveBeenCalledOnce();
		expect(await memfs.promises.readFile(indexPath, 'utf8')).toBe('import "./dir/";\nimport "./query-dir/?raw";\nimport "./fragment-dir/#section";');
	});

	it('copies relative non-JavaScript imports from beside the source file into unbundled output', async () => {
		const indexPath = join(outputDir, 'index.js');
		const pluginBuild: Partial<PluginBuild> = {
			onEnd: vi.fn((callback) => { onEndCallback = callback })
		};
		vol.fromJSON({ 'src/data/config.json': '{"value":1}' }, outputDir);
		createWriteOutputPlugin(outputDir, onWritten, { resolveImports: true }).setup(pluginBuild as PluginBuild);

		const validationResult = await onEndCallback(buildResultWith(
			[outputFile(indexPath, 'import config from "./data/config.json" with { type: "json" };')],
			{ 'index.js': { entryPoint: 'src/index.ts', imports: [outputImport('./data/config.json'), outputImport('./data/config.json')] } }
		));

		expect(validationResult).toBeUndefined();
		expect(onWritten).toHaveBeenCalledOnce();
		expect(await memfs.promises.readFile(join(outputDir, 'data/config.json'), 'utf8')).toBe('{"value":1}');
	});

	it('rejects relative non-JavaScript imports whose source file does not exist', async () => {
		const indexPath = join(outputDir, 'index.js');
		const pluginBuild: Partial<PluginBuild> = {
			onEnd: vi.fn((callback) => { onEndCallback = callback })
		};
		createWriteOutputPlugin(outputDir, onWritten, { resolveImports: true }).setup(pluginBuild as PluginBuild);

		const validationResult = await onEndCallback(buildResultWith(
			[outputFile(indexPath, 'import "./styles.css";')],
			{ 'index.js': { entryPoint: 'src/index.ts', imports: [outputImport('./styles.css')] } }
		));

		expect(validationResult?.errors).toEqual([
			{ text: expect.stringContaining('Unbundled output imports "src/styles.css", but the file could not be read: ENOENT') }
		]);
		expect(onWritten).not.toHaveBeenCalled();
		await expect(memfs.promises.access(indexPath)).rejects.toThrow();
	});

	it('has the correct name', () => {
		expect(createWriteOutputPlugin(outputDir, onWritten).name).toBe('tsbuild:write-output');
	});

	it('registers an onEnd callback', () => {
		const build: Partial<PluginBuild> = { onEnd: vi.fn() };
		createWriteOutputPlugin(outputDir, onWritten).setup(build as PluginBuild);
		expect(build.onEnd).toHaveBeenCalledWith(expect.any(Function));
	});

	describe('shebang permissions', () => {
		it('sets executable permissions for JS entry points with shebang', async () => {
			const filePath = join(outputDir, 'cli.js');
			await onEndCallback(buildResultWith(
				[outputFile(filePath, '#!/usr/bin/env node\nconsole.log("hi");')],
				{ [filePath]: { entryPoint: 'src/cli.ts' } },
			));

			const stats = await memfs.promises.stat(filePath);
			expect(Number(stats.mode) & 0o777).toBe(0o755);
			expect(onWritten).toHaveBeenCalledWith([
				{ path: 'cli.js', size: Buffer.byteLength('#!/usr/bin/env node\nconsole.log("hi");') },
			]);
		});

		it('handles relative metafile output keys from esbuild', async () => {
			const filePath = join(outputDir, 'cli.js');
			await onEndCallback(buildResultWith(
				[outputFile(filePath, '#!/usr/bin/env node\nconsole.log("hi");')],
				{ 'cli.js': { entryPoint: 'src/cli.ts' } },
			));

			const stats = await memfs.promises.stat(filePath);
			expect(Number(stats.mode) & 0o777).toBe(0o755);
		});

		it('does not change permissions for JS entry points without shebang', async () => {
			const filePath = join(outputDir, 'lib.js');
			await onEndCallback(buildResultWith(
				[outputFile(filePath, 'console.log("hello");')],
				{ [filePath]: { entryPoint: 'src/lib.ts' } },
			));

			const stats = await memfs.promises.stat(filePath);
			expect(Number(stats.mode) & 0o777).toBe(0o666);
		});

		it('skips chunk files (no entryPoint)', async () => {
			const filePath = join(outputDir, 'ABC123.js');
			await memfs.promises.writeFile(filePath, '#!/usr/bin/env node\nchunk code');
			const beforeMode = Number((await memfs.promises.stat(filePath)).mode) & 0o777;

			await onEndCallback(buildResultWith(
				[outputFile(filePath, '#!/usr/bin/env node\nchunk code')],
				{ [filePath]: {} },
			));

			expect(Number((await memfs.promises.stat(filePath)).mode) & 0o777).toBe(beforeMode);
		});

		it('skips non-JS files', async () => {
			const filePath = join(outputDir, 'styles.css');
			await memfs.promises.writeFile(filePath, '#!/usr/bin/env node');
			const beforeMode = Number((await memfs.promises.stat(filePath)).mode) & 0o777;

			await onEndCallback(buildResultWith(
				[outputFile(filePath, '#!/usr/bin/env node')],
				{ [filePath]: { entryPoint: 'src/styles.css' } },
			));

			expect(Number((await memfs.promises.stat(filePath)).mode) & 0o777).toBe(beforeMode);
		});

		it('handles multiple output files', async () => {
			const cli = join(outputDir, 'cli.js');
			const lib = join(outputDir, 'lib.js');
			const chunk = join(outputDir, 'ABC123.js');
			const css = join(outputDir, 'app.css');

			await memfs.promises.writeFile(lib, 'const a = 1;');
			await memfs.promises.writeFile(chunk, 'chunk code');
			await memfs.promises.writeFile(css, 'p { color: blue }');

			const cliModeBefore = 0o666;
			const libMode = Number((await memfs.promises.stat(lib)).mode) & 0o777;
			const chunkMode = Number((await memfs.promises.stat(chunk)).mode) & 0o777;
			const cssMode = Number((await memfs.promises.stat(css)).mode) & 0o777;

			await onEndCallback(buildResultWith(
				[
					outputFile(cli, '#!/usr/bin/env node\n'),
					outputFile(lib, 'const a = 1;'),
					outputFile(chunk, 'chunk code'),
					outputFile(css, 'p { color: blue }'),
				],
				{
					[cli]: { entryPoint: 'src/cli.ts' },
					[lib]: { entryPoint: 'src/lib.ts' },
					[chunk]: {},
					[css]: {},
				},
			));

			expect(cliModeBefore).toBe(0o666);
			expect(Number((await memfs.promises.stat(cli)).mode) & 0o777).toBe(0o755);
			expect(Number((await memfs.promises.stat(lib)).mode) & 0o777).toBe(libMode);
			expect(Number((await memfs.promises.stat(chunk)).mode) & 0o777).toBe(chunkMode);
			expect(Number((await memfs.promises.stat(css)).mode) & 0o777).toBe(cssMode);
		});

		it('handles empty metafile', async () => {
			await onEndCallback({ errors: [], warnings: [] } as unknown as BuildResult);
			expect(onWritten).not.toHaveBeenCalled();
		});

		it('handles missing metafile', async () => {
			await onEndCallback({ errors: [], warnings: [] } as unknown as BuildResult);
			expect(onWritten).not.toHaveBeenCalled();
		});
	});

	describe('specifier rewriting', () => {
		it('does not decode output text when no rewrite is needed', async () => {
			const filePath = join(outputDir, 'index.js');
			const onText = vi.fn();
			await onEndCallback(buildResultWith(
				[lazyOutputFile(filePath, 'export const value = 1;', onText)],
				{ 'index.js': { entryPoint: 'src/index.ts' } },
			));

			expect(onText).not.toHaveBeenCalled();
			expect(await memfs.promises.readFile(filePath, 'utf8')).toBe('export const value = 1;');
		});

		it('adds .js to extension-less relative from/side-effect/dynamic imports', async () => {
			const filePath = join(outputDir, 'index.js');
			await onEndCallback(buildResultWith(
				[outputFile(filePath,
					'import { a } from "./dep";\n' +
					'export { b } from "../pkg/item";\n' +
					'import "./setup";\n' +
					'const m = await import("./lazy/module");\n'
				)],
				{ 'index.js': { entryPoint: 'src/index.ts', imports: [
					outputImport('./dep'),
					outputImport('../pkg/item'),
					outputImport('./setup'),
					outputImport('./lazy/module'),
				] } },
			));

			const rewritten = await memfs.promises.readFile(filePath, 'utf8');
			expect(rewritten).toContain('from "./dep.js"');
			expect(rewritten).toContain('from "../pkg/item.js"');
			expect(rewritten).toContain('import "./setup.js"');
			expect(rewritten).toContain('import("./lazy/module.js")');
		});

		it('rewrites imports without changing comments, strings, or import attributes', async () => {
			const filePath = join(outputDir, 'index.js');
			const code = [
				`const message = 'from "./not-an-import"';`,
				'// import "./also-not-an-import";',
				'import "./real-import";',
				'const data = await import("./config", { with: { type: "json" } });'
			].join('\n');
			await onEndCallback(buildResultWith(
				[outputFile(filePath, code)],
				{ 'index.js': { entryPoint: 'src/index.ts', imports: [outputImport('./real-import'), outputImport('./config')] } }
			));

			expect(await memfs.promises.readFile(filePath, 'utf8')).toBe([
				`const message = 'from "./not-an-import"';`,
				'// import "./also-not-an-import";',
				'import "./real-import.js";',
				'const data = await import("./config.js", { with: { type: "json" } });'
			].join('\n'));
		});

		it('does not rewrite bare specifiers or already-extended relative specifiers', async () => {
			const filePath = join(outputDir, 'index.js');
			await onEndCallback(buildResultWith(
				[outputFile(filePath,
					'import { a } from "pkg";\n' +
					'import { b } from "./dep.js";\n' +
					'import { c } from "./style.css";\n' +
					'const d = await import("./chunk.mjs");\n'
				)],
				{ [filePath]: { entryPoint: 'src/index.ts', imports: [
					outputImport('pkg'),
					outputImport('./dep.js'),
					outputImport('./style.css'),
					outputImport('./chunk.mjs'),
				] } },
			));

			const rewritten = await memfs.promises.readFile(filePath, 'utf8');
			expect(rewritten).toContain('from "pkg"');
			expect(rewritten).toContain('from "./dep.js"');
			expect(rewritten).toContain('from "./style.css"');
			expect(rewritten).toContain('import("./chunk.mjs")');
		});

		it('preserves other specifiers when an extensionless relative import is rewritten', async () => {
			const filePath = join(outputDir, 'index.js');
			const code = [
				'import "./local?raw#section";',
				'import "pkg";',
				'import "./dep.js";',
				'import "./style.css?raw";',
				'import "./dir/#section";'
			].join('\n');
			await onEndCallback(buildResultWith(
				[outputFile(filePath, code)],
				{ [filePath]: { entryPoint: 'src/index.ts', imports: [
					outputImport('./local?raw#section'),
					outputImport('pkg'),
					outputImport('./dep.js'),
					outputImport('./style.css?raw'),
					outputImport('./dir/#section')
				] } }
			));

			expect(await memfs.promises.readFile(filePath, 'utf8')).toBe([
				'import "./local.js?raw#section";',
				'import "pkg";',
				'import "./dep.js";',
				'import "./style.css?raw";',
				'import "./dir/#section";'
			].join('\n'));
		});

		it('rewrites chunk outputs too', async () => {
			const chunkPath = join(outputDir, 'ABC123.js');
			await onEndCallback(buildResultWith(
				[outputFile(chunkPath, 'import { x } from "./shared";\n')],
				{ [chunkPath]: { imports: [outputImport('./shared')] } },
			));

			const rewritten = await memfs.promises.readFile(chunkPath, 'utf8');
			expect(rewritten).toContain('from "./shared.js"');
		});
	});
});
