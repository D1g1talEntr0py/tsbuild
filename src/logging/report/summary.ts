import { TextFormat } from '../text-formatter';
import { BuildOutputStyle } from '../build-output-style';
import { displayFileStatistics } from '../format';
import { OutputsPrompt, summaryOutputLimit } from '../outputs-prompt';
import { formatPhaseTiming } from './tree';
import type { ReportStyle } from './report-model';

/**
 * One summary line, the phase timings, and the first outputs; the rest are hidden behind a prompt in interactive terminals.
 * @param reportModel - The report model containing the summary line, top-level phases, output files, and interactive flag
 */
export const summaryStyle: ReportStyle = ({ summaryLine, topLevelPhases, outputFiles, interactive }) => {
	console.log(summaryLine);
	console.log(`\n  ${topLevelPhases.map(formatPhaseTiming).join(` ${TextFormat.dim('→')} `)}`);

	const hiddenCount = outputFiles.length - summaryOutputLimit;

	if (outputFiles.length) {
		console.log(`\n${TextFormat.bold('Outputs')}`);
		displayFileStatistics(outputFiles, '  ', 0, summaryOutputLimit);
	}

	if (hiddenCount > 0) {
		if (interactive && OutputsPrompt.show(outputFiles, summaryLine)) { return }

		console.log(`  ${TextFormat.dim(`… and ${hiddenCount} more; use "--outputStyle ${BuildOutputStyle.DETAILED}" to list all outputs`)}`);
	}

	console.log('');
};
