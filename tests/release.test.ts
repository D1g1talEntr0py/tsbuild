import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

const root = fileURLToPath(new URL('..', import.meta.url));
const config = join(root, 'cliff.toml');
const cliff = process.env['GIT_CLIFF'] ?? 'git-cliff';
const cliffAvailable = spawnSync(cliff, ['--version']).status === 0;
let fixture: string;
let api: ChildProcess;
let apiUrl: string;

function run(command: string, args: string[], env: NodeJS.ProcessEnv = {}): string {
	const result = spawnSync(command, args, { cwd: fixture, encoding: 'utf8', env: { ...process.env, GITHUB_API_URL: apiUrl, GITHUB_REPOSITORY: 'fixture/repository', ...env } });
	if (result.status !== 0) { throw new Error(`${command} ${args.join(' ')} (${apiUrl}): ${result.stderr}`); }
	return result.stdout.trim();
}

function commit(subject: string, body?: string): string {
	run('git', body ? ['commit', '--allow-empty', '-m', subject, '-m', body] : ['commit', '--allow-empty', '-m', subject]);
	return run('git', ['rev-parse', 'HEAD']);
}

function workflowStep(id: string): string {
	const lines = readFileSync(join(root, '.github/workflows/publish.yml'), 'utf8').split('\n');
	const step = lines.findIndex(line => line.trim() === `- id: ${id}`);
	if (step < 0) { throw new Error(`Workflow step ${id} not found`); }
	const run = lines.findIndex((line, index) => index > step && line.trim() === 'run: |');
	const indent = /^ */.exec(lines[run])?.[0].length ?? 0;
	const code: string[] = [];
	for (const line of lines.slice(run + 1)) {
		if (line.trim() && (/^ */.exec(line)?.[0].length ?? 0) <= indent) { break; }
		code.push(line.slice(indent + 2));
	}
	return code.join('\n');
}

function stepOutput(id: string, env: NodeJS.ProcessEnv = {}): Record<string, string> {
	const output = join(fixture, `${id}-output`);
	rmSync(output, { force: true });
	writeFileSync(output, '');
	run('bash', ['-e', '-o', 'pipefail', '-c', workflowStep(id)], { GITHUB_OUTPUT: output, ...env });
	return Object.fromEntries(readFileSync(output, 'utf8').split('\n').filter(Boolean).map(line => {
		const separator = line.indexOf('=');
		return [line.slice(0, separator), line.slice(separator + 1)];
	}));
}

function eligible(): boolean {
	return stepOutput('eligibility')['eligible'] === 'true';
}

function version(env: NodeJS.ProcessEnv = {}): string {
	const eligibility = stepOutput('eligibility');
	if (eligibility['eligible'] !== 'true') { return ''; }
	return stepOutput('version', { LATEST_TAG: eligibility['latest_tag'], ...env })['version'] ?? '';
}

beforeAll(async () => {
	api = spawn(process.execPath, ['-e', `const server = require('node:http').createServer((_request, response) => { response.setHeader('content-type', 'application/json'); response.end('[]'); }); server.listen(0, '127.0.0.1', () => process.stdout.write(String(server.address().port)));`]);
	const port = await new Promise<string>((resolve, reject) => {
		api.once('error', reject);
		api.once('exit', code => { reject(new Error(`GitHub fixture exited: ${code}`)); });
		api.stdout?.once('data', (data: Buffer) => { resolve(data.toString().trim()); });
	});
	if (!/^\d+$/.test(port)) { throw new Error(`Invalid GitHub fixture port: ${JSON.stringify(port)}`); }
	apiUrl = `http://127.0.0.1:${port}`;
});

afterAll(() => { api.kill(); });

beforeEach(() => {
	fixture = mkdtempSync(join(tmpdir(), 'tsbuild-release-'));
	run('git', ['init', '--initial-branch=main']);
	run('git', ['config', 'user.name', 'Release Fixture']);
	run('git', ['config', 'user.email', 'release@example.com']);
	commit('chore: baseline');
	run('git', ['tag', 'v1.2.3']);
	copyFileSync(config, join(fixture, 'cliff.toml'));
	writeFileSync(join(fixture, 'package.json'), '{"version":"1.2.3"}');
});

afterEach(() => { rmSync(fixture, { recursive: true, force: true }); });

describe('release eligibility', () => {
	it.each([
		['feat: feature', undefined],
		['feat(api): scoped feature', undefined],
		['fix: fix', undefined],
		['fix(api): scoped fix', undefined],
		['perf: performance', undefined],
		['perf(api): scoped performance', undefined],
		['revert: revert', undefined],
		['revert(api): scoped revert', undefined],
		['refactor!: breaking refactor', undefined],
		['chore(api)!: breaking chore', undefined],
		['custom-type(scope)!: breaking custom type', undefined],
		['docs: breaking documentation', 'BREAKING CHANGE: change behavior'],
		['style(api): breaking style', 'BREAKING-CHANGE: change behavior'],
		['test: breaking test', 'Refs: #1\nBREAKING CHANGE: change behavior'],
	])('accepts %s', (subject, body) => {
		commit('docs: unrelated');
		commit(subject, body);
		expect(eligible()).toBe(true);
	});

	it.each([
		['refactor: refactor', undefined],
		['refactor(api): scoped refactor', undefined],
		['docs: documentation', undefined],
		['style(api): style', undefined],
		['chore: chore', undefined],
		['test(api): tests', undefined],
		['build: build', undefined],
		['ci(api): CI', undefined],
		['custom(api): custom', undefined],
		['plain commit', 'BREAKING CHANGE: not a conventional commit'],
		['fixup! plain commit', undefined],
		['feat-like: not a feature', undefined],
		['docs: documentation', 'ordinary text\nBREAKING CHANGE: not a footer'],
	])('rejects %s', (subject, body) => {
		commit(subject, body);
		expect(eligible()).toBe(false);
	});

	it('examines only commits after the latest tag, and supports a repository without tags', () => {
		expect(eligible()).toBe(false);
		commit('fix: tagged fix');
		run('git', ['tag', 'v1.2.4']);
		commit('refactor: pending');
		expect(eligible()).toBe(false);
		run('git', ['tag', '-d', 'v1.2.4', 'v1.2.3']);
		expect(eligible()).toBe(true);
	});

	it('selects the highest eligible bump and reports the latest stable tag', () => {
		commit('fix: patch');
		commit('feat: minor');
		commit('refactor: no release');
		expect(stepOutput('eligibility')).toEqual({ eligible: 'true', bump: 'minor', latest_tag: 'v1.2.3' });
		commit('docs: breaking', 'BREAKING CHANGE: major');
		expect(stepOutput('eligibility')).toEqual({ eligible: 'true', bump: 'major', latest_tag: 'v1.2.3' });
	});
});

describe('release freshness gate', () => {
	beforeEach(() => {
		const remote = join(fixture, 'remote.git');
		run('git', ['init', '--bare', '--initial-branch=main', remote]);
		run('git', ['remote', 'add', 'origin', remote]);
		run('git', ['push', '--quiet', 'origin', 'main']);
	});

	it.each(['freshness', 'recheck'])('%s proceeds only while the tested commit is the tip of main', (step) => {
		const tested = commit('fix: tested');
		run('git', ['push', '--quiet', 'origin', 'main']);
		expect(stepOutput(step, { HEAD_SHA: tested })).toEqual({ current: 'true' });
		commit('fix: newer');
		run('git', ['push', '--quiet', 'origin', 'main']);
		run('git', ['checkout', '--quiet', '--detach', tested]);
		expect(stepOutput(step, { HEAD_SHA: tested })).toEqual({ current: 'false' });
	});
});

describe('release version handling', () => {
	function mockCliff(output: string, status = 0, stderr = ''): NodeJS.ProcessEnv {
		const bin = join(fixture, 'bin');
		mkdirSync(bin);
		writeFileSync(join(bin, 'git-cliff'), `#!/usr/bin/env bash\nprintf '%s' '${output}'\nprintf '%s' '${stderr}' >&2\nexit ${status}\n`, { mode: 0o755 });
		return { PATH: `${bin}:${process.env['PATH']}` };
	}

	it('skips non-release commits without calling git-cliff', () => {
		commit('refactor: refactor');
		expect(version(mockCliff('v9.0.0'))).toBe('');
	});

	it.each([
		['', 0, ''],
		['v1.2.3', 0, ''],
		['v1.2.3', 0, 'There is nothing to bump'],
		['', 1, 'There is nothing to bump'],
	])('safely skips empty, unchanged, and nothing-to-bump output (%s, %s, %s)', (output, status, stderr) => {
		commit('fix: fix');
		expect(version(mockCliff(output, status, stderr))).toBe('');
	});

	it('returns a stripped version and preserves real failures', () => {
		commit('fix: fix');
		const env = mockCliff('v1.2.4');
		expect(version(env)).toBe('1.2.4');
		writeFileSync(join(fixture, 'bin/git-cliff'), '#!/usr/bin/env bash\nprintf "unexpected failure" >&2\nexit 2\n', { mode: 0o755 });
		expect(() => version(env)).toThrow('unexpected failure');
	});
});

describe.skipIf(!cliffAvailable)('git-cliff release integration', () => {
	const remote = ['--github-repo', 'fixture/repository'];

	it.each([
		['feat(api): feature', undefined, 'v1.3.0'],
		['fix(api): fix', undefined, 'v1.2.4'],
		['perf: performance', undefined, 'v1.2.4'],
		['revert(api): revert', undefined, 'v1.2.4'],
		['refactor(api)!: breaking refactor', undefined, 'v2.0.0'],
		['docs: documentation', 'BREAKING CHANGE: change behavior', 'v2.0.0'],
		['chore(api): chore', 'BREAKING-CHANGE: change behavior', 'v2.0.0'],
	])('bumps %s', (subject, body, version) => {
		commit('refactor: accompanying refactor');
		commit(subject, body);
		expect(eligible()).toBe(true);
		expect(run(cliff, [...remote, '--bumped-version'])).toBe(version);
	});

	it('uses the stripped version from the workflow step', () => {
		commit('fix(api): fix');
		expect(version({ PATH: `${dirname(cliff)}:${process.env['PATH']}` })).toBe('1.2.4');
	});

	it('includes every commit once, with grouped headings and repository-aware links', () => {
		const commits = [
			['feat(api): feature', undefined, 'Features'],
			['feat: another feature', undefined, 'Features'],
			['fix(api): fix', undefined, 'Bug Fixes'],
			['fix: another fix', undefined, 'Bug Fixes'],
			['perf(api): performance', undefined, 'Performance Improvements'],
			['revert: revert', undefined, 'Reverts'],
			['docs(api): documentation', undefined, 'Documentation'],
			['style: style', undefined, 'Styles'],
			['chore(api): chore', undefined, 'Chores'],
			['refactor(api): refactor', undefined, 'Code Refactoring'],
			['test: test', undefined, 'Tests'],
			['build(api): build', undefined, 'Build System'],
			['ci: CI', undefined, 'Continuous Integration'],
			['custom(api): custom', undefined, 'Other Changes'],
			['plain commit', undefined, 'Other Changes'],
			['chore!: breaking chore', undefined, 'Breaking Changes'],
			['docs: breaking documentation', 'BREAKING CHANGE: important details', 'Breaking Changes'],
		] as const;
		const ids = [run('git', ['rev-parse', 'HEAD']), ...commits.map(([subject, body]) => commit(subject, body))];
		const full = run(cliff, [...remote, '--tag', 'v2.0.0']);
		const notes = run(cliff, [...remote, '--tag', 'v2.0.0', '--unreleased', '--strip', 'header']);

		expect(full).toContain('# Changelog');
		expect(full).toContain('## [2.0.0](https://github.com/fixture/repository/compare/v1.2.3...v2.0.0)');
		expect(full).toContain('## [1.2.3](https://github.com/fixture/repository/commits/v1.2.3)');
		expect(notes).not.toContain('# Changelog');
		expect(notes).not.toContain('## [1.2.3]');
		expect(notes).toContain('**api:** feature');
		expect(notes).toContain('important details');
		expect(notes).toContain('plain commit');
		for (const id of ids) { expect(full.split(`/commit/${id})`)).toHaveLength(2); }
		for (const group of new Set(commits.map(([, , group]) => group))) { expect(notes.split(`### ${group}\n`)).toHaveLength(2); }
	});

	it('reports no bump for a tagged HEAD and for an empty version fixture', () => {
		expect(run(cliff, [...remote, '--bumped-version'])).toBe('v1.2.3');
		commit('docs: documentation');
		expect(eligible()).toBe(false);
	});
});
