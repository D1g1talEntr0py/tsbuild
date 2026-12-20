import { TextFormat } from '../text-formatter';
import { PerformancePhase } from '../performance-phase';
import { logOverhead, logPhase } from './tree';
import type { ReportStyle } from './report-model';

/**
 * A compact status line followed by the phase timings, with the output phases nested below the bundle phase.
 * @param model - The report model containing top-level phases and timing information
 */
export const dashboardStyle: ReportStyle = (model) => {
	console.log(`${model.status} ${TextFormat.dim('·')} Completed in ${model.durationText}`);

	for (const item of model.topLevelPhases) { logPhase(item, model, '  ', item.name === PerformancePhase.BUNDLE) }

	logOverhead(model);
};
