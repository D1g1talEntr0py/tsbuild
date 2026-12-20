import { TextFormat } from '../text-formatter';
import { PerformancePhase } from '../performance-phase';
import { prettyBytes } from '../format';
import type { WrittenFile } from '../../shared/types';
import type { BuildReport, PerformanceSubStep } from '../types';

/** The labeled output files of one output phase, such as the generated declarations. */
type OutputGroup = { label: string; files: WrittenFile[] };

/** The values every report style renders from, derived once per build report. */
type ReportModel = {
	/** Colored status such as `✓ Build succeeded` */
	status: string;
	/** Colored total build duration */
	durationText: string;
	/** One-line summary of status, duration, step and output counts, total size and overhead */
	summaryLine: string;
	overhead?: string;
	/** Whether the "press M for more" prompt may be shown */
	interactive: boolean;
	/** Initialization, compile and bundle phases that ran */
	topLevelPhases: PerformanceSubStep[];
	/** Declaration and transpile phases that ran, which are children of the bundle phase */
	outputPhases: PerformanceSubStep[];
	/** Every written file, declarations first */
	outputFiles: WrittenFile[];
	/** Output phases that wrote at least one file, labeled for display */
	outputGroups: OutputGroup[];
};

/** Renders a build report in one layout (the strategy behind each build output style). */
type ReportStyle = (model: ReportModel) => void;

const phasesNamed = (phases: PerformanceSubStep[], ...names: PerformancePhase[]) => names.flatMap(name => phases.find(item => item.name === name) ?? []);

/**
 * Derives the values the report styles render from.
 * @param report - The completed build report.
 * @returns The report model.
 */
const createReportModel = ({ duration, overhead, phases, success, interactive = false }: BuildReport): ReportModel => {
	const topLevelPhases = phasesNamed(phases, PerformancePhase.INITIALIZATION, PerformancePhase.COMPILE, PerformancePhase.BUNDLE);
	const outputPhases = phasesNamed(phases, PerformancePhase.DECLARATIONS, PerformancePhase.TRANSPILE);
	const outputFiles = outputPhases.flatMap(({ result }) => result ?? []);
	const outputGroups = outputPhases.flatMap(({ name, result }) => result?.length ? [{ label: name === PerformancePhase.DECLARATIONS ? 'Declarations' : 'JavaScript', files: result }] : []);
	const { value, unit } = prettyBytes(outputFiles.reduce((total, file) => total + file.size, 0));
	const status = success ? TextFormat.green('✓ Build succeeded') : TextFormat.red('✗ Build failed');
	const durationText = TextFormat.blueBright(duration);
	const dot = TextFormat.dim('·');
	const summaryLine = `${status} in ${durationText} ${dot} ${topLevelPhases.length} steps ${dot} ${outputFiles.length} outputs ${dot} ${value} ${unit}${overhead === undefined ? '' : ` ${dot} Overhead ${TextFormat.yellow(overhead)}`}`;

	return { status, durationText, summaryLine, overhead, interactive, topLevelPhases, outputPhases, outputFiles, outputGroups };
};

export { createReportModel };
export type { OutputGroup, ReportModel, ReportStyle };
