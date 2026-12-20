import { TextFormat } from '../text-formatter';
import { displayFileStatistics } from '../format';
import { formatPhaseTiming, logOverhead } from './tree';
import type { ReportStyle } from './report-model';

/**
 * The generated files grouped by kind, followed by a single line of phase timings.
 * @param model - The report model containing output groups and timing information
 */
export const artifactsStyle: ReportStyle = (model) => {
	console.log(`${model.status} ${TextFormat.dim('·')} ${model.durationText}`);
	console.log(`\n${TextFormat.bold('OUTPUTS')}`);

	for (const { label, files } of model.outputGroups) {
		console.log(`  ${TextFormat.blue(label)}`);
		displayFileStatistics(files, '    ');
	}

	console.log(`\n${TextFormat.bold('TIMING')}`);
	console.log(`  ${model.topLevelPhases.map(formatPhaseTiming).join(TextFormat.dim('  ·  '))}`);
	logOverhead(model);
};
