import type { PerformanceEntry, PerformanceMeasureOptions } from 'node:perf_hooks';
import type { PerformancePhase } from './performance-phase';
import type { BuildOutputStyle } from './build-output-style';
import type { Modify } from '../shared/utility-types';
import type { WrittenFile } from '../shared/types';

type PerformanceSubStep = { name: string; duration: string; ms: number; result?: WrittenFile[] };
type PerformanceEntryDetail<T = unknown[]> = { phase: PerformancePhase, result?: T, steps?: PerformanceSubStep[], phases?: PerformanceSubStep[], outputStyle?: BuildOutputStyle, interactive?: boolean, buildPhase?: boolean, notes?: string[], overheadMs?: number };
type DetailedPerformanceMeasureOptions<R> = Modify<PerformanceMeasureOptions, { detail: PerformanceEntryDetail<R> }>;

/** Everything needed to render a completed build report. */
type BuildReport = {
	style: BuildOutputStyle;
	duration: string;
	durationMs: number;
	overhead?: string;
	overheadMs?: number;
	phases: PerformanceSubStep[];
	success: boolean;
	interactive?: boolean;
};

interface DetailedPerformanceEntry<D> extends PerformanceEntry {
	detail: PerformanceEntryDetail<D>
}

export type { PerformanceSubStep, BuildReport, DetailedPerformanceMeasureOptions, DetailedPerformanceEntry };
