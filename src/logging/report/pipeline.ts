import { TextFormat } from '../text-formatter';
import { PerformancePhase } from '../performance-phase';
import { logOutputPhases, logOverhead } from './tree';
import type { ReportStyle } from './report-model';

const markers = [ '①', '②', '③' ];

/**
 * The phases as numbered pipeline steps, with the output phases nested below the bundle step.
 * @param model - The report model containing top-level and output phases
 */
export const pipelineStyle: ReportStyle = (model) => {
	const { topLevelPhases, outputPhases } = model;

	for (let index = 0; index < topLevelPhases.length; index++) {
		const item = topLevelPhases[index];
		const marker = markers[index] ?? String(index + 1);

		console.log(`  ${TextFormat.blue(marker)} ${TextFormat.bold(item.name)} ${TextFormat.dim('─'.repeat(4))} ${TextFormat.cyan(item.duration)}`);

		if (item.name === PerformancePhase.BUNDLE) { logOutputPhases(outputPhases, '      ') }
	}

	console.log(`${model.status} ${TextFormat.dim('·')} ${model.durationText}`);
	logOverhead(model);
};
