import { TextFormat } from '../text-formatter';
import { displayFileStatistics } from '../format';
import type { PerformanceSubStep } from '../types';
import type { ReportModel } from './report-model';

/**
 * Gets the dimmed branch glyph of a tree row.
 * @param isLast - Whether the row is the last of its siblings.
 */
const treeBranch = (isLast: boolean): string => TextFormat.dim(isLast ? '└─' : '├─');

/**
 * Gets the indentation that lines up a row's children under its branch glyph.
 * @param isLast - Whether the row is the last of its siblings.
 */
const treeContinuation = (isLast: boolean): string => isLast ? '   ' : '│  ';

/**
 * Formats a phase name followed by its highlighted duration.
 * @param item - The performance phase to format.
 */
const formatPhaseTiming = (item: PerformanceSubStep): string => `${item.name} ${TextFormat.cyan(item.duration)}`;

/**
 * Logs the output phases (declarations, transpile) as a tree, optionally listing each phase's files.
 * @param outputPhases - The output phases to log.
 * @param indentation - Prefix applied before each branch glyph.
 * @param includeFiles - Whether to list the written files below each phase.
 */
const logOutputPhases = (outputPhases: PerformanceSubStep[], indentation: string, includeFiles: boolean = true): void => {
	for (let index = 0; index < outputPhases.length; index++) {
		const child = outputPhases[index];
		const isLast = index === outputPhases.length - 1;

		console.log(`${indentation}${treeBranch(isLast)} ${TextFormat.bold(child.name)} ${TextFormat.dim(`(${child.duration})`)}`);

		if (includeFiles && child.result?.length) { displayFileStatistics(child.result, `${indentation}${treeContinuation(isLast)}`) }
	}
};

/**
 * Logs a completed phase with a check mark and, when requested, the output phases nested below it.
 * @param item - The phase to log.
 * @param model - The report model providing the output phases.
 * @param indentation - Prefix applied before the check mark.
 * @param includeChildren - Whether to log the output phases below the phase.
 * @param includeChildFiles - Whether to list the written files of the nested output phases.
 */
const logPhase = (item: PerformanceSubStep, { outputPhases }: ReportModel, indentation: string = '  ', includeChildren: boolean = false, includeChildFiles: boolean = true): void => {
	console.log(`${indentation}${TextFormat.green('✓')} ${TextFormat.bold(item.name)} ${TextFormat.cyan(item.duration)}`);

	if (includeChildren) { logOutputPhases(outputPhases, `${indentation}  `, includeChildFiles) }
};

/**
 * Logs the build overhead on its own line, when it was measured.
 * @param model - The report model.
 */
const logOverhead = ({ overhead }: ReportModel): void => {
	if (overhead !== undefined) { console.log(`\n  Overhead ${TextFormat.yellow(overhead)}`) }
};

export { formatPhaseTiming, logOutputPhases, logOverhead, logPhase, treeBranch, treeContinuation };
