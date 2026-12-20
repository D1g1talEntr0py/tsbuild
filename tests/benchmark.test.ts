import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ChildProcess, execFile, execFileSync, execSync, spawnSync, type ExecFileException } from 'node:child_process';
import { vol } from 'memfs';
import { measure } from 'mitata';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createToolBenchmark, ensureTsbuildBuilt, measureToolMemory, parseTsbuildPhases, renderPhaseBreakdown, toolsForMode, type BenchmarkScenario, type Tool } from '../scripts/benchmark';

vi.mock('node:child_process', async importOriginal => ({
	...await importOriginal<typeof import('node:child_process')>(),
	execFile: vi.fn(),
	execFileSync: vi.fn(),
	execSync: vi.fn(),
	spawnSync: vi.fn(),
}));

vi.mock('node:fs', async importOriginal => ({
	...await importOriginal<typeof import('node:fs')>(),
	...(await import('memfs')).fs,
}));

const scenario: BenchmarkScenario = { id: 'standard', label: 'standard', moduleCount: 100, entryCount: 1 };
const tool: Tool = { id: 'build', outDir: 'dist', command: () => [ 'node', [ 'build.js' ] ] };
const root = fileURLToPath(new URL('..', import.meta.url));
let complete: (error?: ExecFileException) => void;

beforeEach(() => {
	vi.resetAllMocks();
	vol.reset();
	vi.useFakeTimers();
	vi.mocked(execFile).mockImplementation((_cmd, _args, _options, callback) => {
		const child = new ChildProcess();
		Object.defineProperty(child, 'pid', { value: 123 });
		complete = error => { callback?.(error ?? null, 'captured stdout', 'captured stderr') };
		return child;
	});
});

afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks() });

describe('benchmark process-tree memory', () => {
	it('takes the peak sum of the build and all descendants, excluding the harness and unrelated processes', async () => {
		vi.mocked(execFileSync)
			.mockReturnValueOnce('999 1 999999\n125 124 30720\n123 999 10240\n126 999 999999\n124 123 20480\n')
			.mockReturnValueOnce('999 1 999999\n123 999 10240\n124 123 10240\n');
		const result = measureToolMemory(tool, '/benchmark', scenario);
		await vi.advanceTimersByTimeAsync(10);
		complete();
		await expect(result).resolves.toBe(60 * 1024 * 1024);
		expect(vi.getTimerCount()).toBe(0);
	});

	it('takes the maximum, not the sum, of sequential type-check and bundle peaks', async () => {
		vi.mocked(execFileSync)
			.mockReturnValueOnce('123 999 10240\n124 123 51200\n')
			.mockReturnValueOnce('123 999 20480\n124 123 61440\n');
		const result = measureToolMemory({ ...tool, typeCheck: true }, '/benchmark', scenario);
		await vi.advanceTimersByTimeAsync(5);
		complete();
		await vi.advanceTimersByTimeAsync(5);
		complete();
		await expect(result).resolves.toBe(80 * 1024 * 1024);
		expect(vi.mocked(execFile).mock.calls.map(([cmd]) => cmd)).toEqual([ 'pnpm', 'node' ]);
		expect(vi.getTimerCount()).toBe(0);
	});

	it('surfaces subprocess failures with captured output and stops sampling', async () => {
		const result = measureToolMemory(tool, '/benchmark', scenario);
		complete(Object.assign(new Error('build failed'), { cmd: 'node build.js' }));
		await expect(result).rejects.toThrow('Memory measurement command failed: node build.js\nstdout:\ncaptured stdout\nstderr:\ncaptured stderr');
		expect(vi.getTimerCount()).toBe(0);
	});

	it('waits for the build to finish and reports sampling failures instead of partial measurements', async () => {
		vi.mocked(execFileSync)
			.mockReturnValueOnce('123 999 10240\n')
			.mockImplementationOnce(() => { throw new Error('ps failed') });
		const result = measureToolMemory(tool, '/benchmark', scenario);
		await vi.advanceTimersByTimeAsync(10);
		expect(vi.getTimerCount()).toBe(0);
		complete();
		await expect(result).rejects.toThrow('Failed to sample process-tree RSS for node.');
	});

	it('does not report zero as a successful measurement when the build exits before sampling', async () => {
		const result = measureToolMemory(tool, '/benchmark', scenario);
		complete();
		await expect(result).rejects.toThrow('No process-tree RSS samples captured for node.');
		expect(vi.getTimerCount()).toBe(0);
	});
});

describe('benchmark phases', () => {
	it('reads detailed current timings and preserves the saved field meanings', () => {
		const output = [
			'\x1b[32m✓\x1b[39m \x1b[1mInitialization\x1b[22m \x1b[36m3ms\x1b[39m',
			'\x1b[32m✓\x1b[39m \x1b[1mCompile\x1b[22m \x1b[36m133ms\x1b[39m',
			'\x1b[32m✓\x1b[39m \x1b[1mBundle\x1b[22m \x1b[36m37ms\x1b[39m',
			'    \x1b[2m├─\x1b[22m \x1b[1mProcess Declarations\x1b[22m \x1b[2m(1s250ms)\x1b[22m',
			'    \x1b[2m└─\x1b[22m \x1b[1mTranspile\x1b[22m \x1b[2m(1m2s3ms)\x1b[22m',
		].join('\n');
		expect(parseTsbuildPhases(output)).toEqual({ typeCheckMs: 133, transpileMs: 62_003, bundleDtsMs: 1_250 });
	});

	it('accepts summary top-level timings and legacy phase labels', () => {
		expect(parseTsbuildPhases('  Initialization 3ms → Compile 1.5s → Bundle 37ms\n  ├─ Process Declarations (0ms)\n  └─ Transpile (2s)'))
			.toEqual({ typeCheckMs: 1_500, transpileMs: 2_000, bundleDtsMs: 0 });
		expect(parseTsbuildPhases('✓ Type-checking/Emit (12ms)\n✓ Transpile (7ms)\n✓ Bundle Declarations (8ms)'))
			.toEqual({ typeCheckMs: 12, transpileMs: 7, bundleDtsMs: 8 });
	});

	it('does not mistake the Bundle parent for declaration processing or accept incomplete reports', () => {
		expect(parseTsbuildPhases('✓ Compile 133ms\n✓ Bundle 37ms\n└─ Transpile (102ms)')).toBeUndefined();
		expect(parseTsbuildPhases('✓ Compile 133ms\n├─ Process Declarations (120ms)')).toBeUndefined();
		expect(parseTsbuildPhases('no timings')).toBeUndefined();
	});

	it('shows parallel children without adding their overlapping timings', () => {
		const log = vi.spyOn(console, 'log').mockImplementation(() => {});
		renderPhaseBreakdown({ typeCheckMs: 133, transpileMs: 102, bundleDtsMs: 120 });
		const output = log.mock.calls.flat().join('\n');
		expect(output).toContain('bundle (parallel; durations overlap)');
		expect(output).toContain('parallel children are not additive');
		expect(output).toContain('process declarations');
		expect(output).not.toContain('total:');
		expect(output).not.toContain('355 ms');
	});

	it('requests the detailed style for both local build modes', () => {
		for (const dts of [ true, false ]) {
			const tsbuild = toolsForMode(dts)[0];
			expect(tsbuild.command('/benchmark', scenario)).toEqual([ process.execPath, [ expect.stringMatching(/dist\/cli\.js$/), '-p', '/benchmark', '-s', 'detailed' ] ]);
		}
	});
});

describe('benchmark tool selection', () => {
	it('selects the named tool in both declaration modes', () => {
		expect(toolsForMode(true, 'tsbuild').map(tool => tool.id)).toEqual([ 'tsbuild' ]);
		expect(toolsForMode(false, 'tsbuild').map(tool => tool.id)).toEqual([ 'tsbuild (compilerOptions.declaration=false)' ]);
		expect(toolsForMode(true, 'tsup').map(tool => tool.id)).toEqual([ 'tsup --dts' ]);
	});

	it.each([ '^tsbuild', '.*', 'ts', '' ])('does not interpret %j as a pattern or partial name', toolName => {
		expect(toolsForMode(true, toolName)).toEqual([]);
		expect(toolsForMode(false, toolName)).toEqual([]);
	});
});

describe('benchmark setup', () => {
	it('regenerates and resets the fixture in every untimed mitata parameter, before spawning the build', async () => {
		vi.useRealTimers();
		vol.mkdirSync('/benchmark', { recursive: true });
		const configure = vi.fn();
		const build = vi.fn();
		vi.mocked(spawnSync).mockImplementation(() => {
			expect(vol.existsSync('/benchmark/dist/stale')).toBe(false);
			expect(vol.existsSync('/benchmark/src/module-000.ts')).toBe(true);
			expect(JSON.parse(vol.readFileSync('/benchmark/tsconfig.json', 'utf8') as string).compilerOptions.declaration).toBe(false);
			build();
			vol.mkdirSync('/benchmark/dist', { recursive: true });
			vol.writeFileSync('/benchmark/dist/stale', 'previous build');
			return { status: 0, signal: null, pid: 123, output: [], stdout: '', stderr: '' };
		});
		const small = { ...scenario, moduleCount: 1 };
		const benchmark = createToolBenchmark('/benchmark', { ...tool, dtsEnabled: false, configure }, small);
		const result = await measure(benchmark, { min_samples: 3, max_samples: 3, min_cpu_time: 0, warmup_threshold: 0, batch_threshold: 0, gc: false });
		expect(result.kind).toBe('yield');
		expect(result.samples).toHaveLength(3);
		expect(configure).toHaveBeenCalledTimes(4);
		expect(build).toHaveBeenCalledTimes(4);
		expect(vi.mocked(spawnSync)).toHaveBeenCalledWith('node', [ 'build.js' ], expect.objectContaining({ cwd: '/benchmark' }));
	});

	it('rebuilds the local CLI from current source by default even when dist exists', () => {
		const cli = join(root, 'dist/cli.js');
		vol.mkdirSync(join(root, 'dist'), { recursive: true });
		vol.writeFileSync(cli, 'stale');
		ensureTsbuildBuilt();
		expect(execSync).toHaveBeenCalledWith('pnpm build', { cwd: root, stdio: 'inherit' });
		vi.mocked(execSync).mockClear();
		ensureTsbuildBuilt(false);
		expect(execSync).not.toHaveBeenCalled();
		vol.unlinkSync(cli);
		ensureTsbuildBuilt(false);
		expect(execSync).toHaveBeenCalledOnce();
	});
});
