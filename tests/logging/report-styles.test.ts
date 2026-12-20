import { readFileSync } from 'node:fs';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { Logger } from '../../src/logging/logger';
import { PerformancePhase } from '../../src/logging/performance-phase';
import { buildOutputStyles } from '../../src/logging/build-output-style';
import { reportStyles } from '../../src/logging/report';
import type { RelativePath } from '../../src/shared/types';
import type { PerformanceSubStep } from '../../src/logging/types';

const file = (path: string, size: number) => ({ path: path as RelativePath, size });
const step = (name: PerformancePhase, duration: string, ms: number, result?: PerformanceSubStep['result']): PerformanceSubStep => ({ name, duration, ms, result });

const initialization = step(PerformancePhase.INITIALIZATION, '5ms', 5);
const compile = step(PerformancePhase.COMPILE, '189ms', 189);
const bundle = step(PerformancePhase.BUNDLE, '29ms', 29);
const declarations = step(PerformancePhase.DECLARATIONS, '14ms', 14, [ file('dist/index.d.ts', 6760), file('dist/types.d.ts', 14000) ]);
const transpile = step(PerformancePhase.TRANSPILE, '29ms', 29, [ file('dist/index.js', 198000), file('dist/cli.js', 1760), file('dist/chunk.js', 0) ]);
const manyFiles = Array.from({ length: 20 }, (_, index) => file(`dist/output-${index + 1}.js`, 1024 * (index + 1)));
type ReportScenario = { success: boolean; overhead?: string; phases: PerformanceSubStep[] };

const scenarios: Record<string, ReportScenario> = {
	'a successful build with declarations, JavaScript and overhead': { success: true, overhead: '6ms', phases: [ initialization, compile, bundle, declarations, transpile ] },
	'a failed build without outputs or overhead': { success: false, phases: [ initialization, compile ] },
	'a successful build without declarations': { success: true, overhead: '2ms', phases: [ initialization, compile, bundle, step(PerformancePhase.DECLARATIONS, '0ms', 0, []), transpile ] },
	'a successful build with more outputs than the summary lists': { success: true, overhead: '3ms', phases: [ initialization, compile, bundle, declarations, { ...transpile, result: manyFiles } ] },
	'a build report without phases': { success: true, phases: [] }
};

/** Renders the console output with escape characters made visible so color and weight changes show up in the snapshot. */
const render = (calls: unknown[][]) => calls.map(([ line ]) => String(line).replaceAll('\x1b', '␛')).join('\n');

describe('build report styles', () => {
	let consoleSpy: ReturnType<typeof vi.spyOn>;

	beforeEach(() => { consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {}) });
	afterEach(() => { consoleSpy.mockRestore() });

	describe.each(Object.entries(scenarios))('%s', (_, { success, overhead, phases }) => {
		it.each(buildOutputStyles)('renders the %s style', (style) => {
			Logger.buildReport({ style, duration: '229ms', durationMs: 229, overhead, overheadMs: overhead === undefined ? undefined : Number.parseInt(overhead), phases, success });

			expect(render(consoleSpy.mock.calls)).toMatchSnapshot();
		});
	});

	it('has a layout for every supported output style, matching the schema enum', () => {
		const { properties } = JSON.parse(readFileSync(new URL('../../schema.json', import.meta.url), 'utf8')).definitions.options;

		expect(Object.keys(reportStyles).sort()).toEqual([ ...buildOutputStyles ].sort());
		expect([ ...properties.outputStyle.enum ].sort()).toEqual([ ...buildOutputStyles ].sort());
	});
});
