/**
 * Architecture rules for the module layout in `src/`.
 * Imports must point down the layer stack, and the static import graph must stay acyclic.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const sourceRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../src');

/** Layer rank per top-level source location. A module may only import from layers of equal or lower rank. */
const layers: Record<string, number> = {
	shared: 0,
	logging: 1,
	runtime: 2,
	decorators: 3,
	dts: 4,
	plugins: 4,
	watch: 4,
	project: 5,
	index: 6,
	cli: 6
};

/** Same-rank layers that must stay independent of each other (the `project` layer composes them). */
const independentPeers = ['dts', 'plugins', 'watch'];

const layerOf = (file: string): string => {
	const [ first ] = relative(sourceRoot, file).split('/');

	return first.replace(/\.ts$/, '');
};

/** Source files created and removed by other tests (e.g. the CLI test's `src/tsbuild.temp.ts`) are skipped to avoid racing with them. */
const sourceFiles = (directory: string): string[] => readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
	const path = join(directory, entry.name);

	return entry.isDirectory() ? sourceFiles(path) : path.endsWith('.ts') && !path.endsWith('.d.ts') && !path.endsWith('.temp.ts') ? [ path ] : [];
});

const files = new Set(sourceFiles(sourceRoot));

const resolveModule = (from: string, specifier: string): string => {
	const target = resolve(dirname(from), specifier);
	const candidates = [ `${target}.ts`, join(target, 'index.ts') ];

	return candidates.find((candidate) => files.has(candidate)) ?? target;
};

type Dependency = { from: string, to: string, kind: 'static' | 'dynamic' | 'type' };

const staticImport = /^\s*(import|export)\s+(type\s+)?(?:[^'";]*?\sfrom\s+)?['"](\.{1,2}\/[^'"]+)['"]/gm;
const dynamicImport = /\bimport\(\s*['"](\.{1,2}\/[^'"]+)['"]\s*\)/g;

const dependenciesOf = (file: string): Dependency[] => {
	const code = readFileSync(file, 'utf8');
	const dependencies: Dependency[] = [];

	for (const [ , , typeOnly, specifier ] of code.matchAll(staticImport)) {
		dependencies.push({ from: file, to: resolveModule(file, specifier), kind: typeOnly ? 'type' : 'static' });
	}

	for (const [ , specifier ] of code.matchAll(dynamicImport)) {
		dependencies.push({ from: file, to: resolveModule(file, specifier), kind: 'dynamic' });
	}

	return dependencies;
};

const dependencies = [ ...files ].flatMap(dependenciesOf);
const name = (file: string): string => relative(sourceRoot, file);

describe('architecture', () => {
	it('resolves every relative import to a source file', () => {
		const unresolved = dependencies.filter(({ to }) => !files.has(to)).map(({ from, to }) => `${name(from)} -> ${relative(sourceRoot, to)}`);

		expect(unresolved).toEqual([]);
	});

	it('assigns every source file to a known layer', () => {
		const unknown = [ ...files ].filter((file) => !(layerOf(file) in layers)).map(name);

		expect(unknown).toEqual([]);
	});

	it('only imports from the same or a lower layer', () => {
		const violations = dependencies.filter(({ from, to }) => layers[layerOf(to)] > layers[layerOf(from)]).map(({ from, to }) => `${name(from)} -> ${name(to)}`);

		expect(violations).toEqual([]);
	});

	it('keeps the dts, plugins and watch layers independent of each other', () => {
		const violations = dependencies.filter(({ from, to }) => {
			const [ source, target ] = [ layerOf(from), layerOf(to) ];

			return source !== target && independentPeers.includes(source) && independentPeers.includes(target);
		}).map(({ from, to }) => `${name(from)} -> ${name(to)}`);

		expect(violations).toEqual([]);
	});

	it('has no static import cycles', () => {
		const graph = new Map<string, string[]>();

		for (const { from, to, kind } of dependencies) {
			if (kind === 'dynamic') { continue }

			graph.set(from, [ ...graph.get(from) ?? [], to ]);
		}

		const cycles: string[] = [];
		const visited = new Set<string>();

		const visit = (file: string, path: string[]): void => {
			const index = path.indexOf(file);

			if (index !== -1) { return void cycles.push([ ...path.slice(index), file ].map(name).join(' -> ')) }

			if (visited.has(file)) { return }

			visited.add(file);

			for (const next of graph.get(file) ?? []) { visit(next, [ ...path, file ]) }
		};

		for (const file of files) { visit(file, []) }

		expect(cycles).toEqual([]);
	});
});
