import { TextFormat } from '../text-formatter';
import { PerformancePhase } from '../performance-phase';
import { displayFileStatistics } from '../format';
import { logOverhead, logPhase, treeBranch, treeContinuation } from './tree';
import type { ReportStyle } from './report-model';

/**
 * Build phases and every generated file as one tree, without per-phase file listings under the bundle step.
 * @param model - The report model containing top-level phases and output groups
 */
export const detailedStyle: ReportStyle = (model) => {
	const { outputGroups } = model;

	console.log(`${model.status} in ${model.durationText}`);
	console.log(`\n  ${TextFormat.bold('BUILD')}`);

	for (const item of model.topLevelPhases) { logPhase(item, model, '  ', item.name === PerformancePhase.BUNDLE, false) }

	console.log(`\n  ${TextFormat.bold('OUTPUTS')}`);

	for (let index = 0, length = outputGroups.length; index < length; index++) {
		const { files, label } = outputGroups[index];
		const isLast = index === length - 1;

		console.log(`  ${treeBranch(isLast)} ${TextFormat.blue(label)}`);
		displayFileStatistics(files, `  ${treeContinuation(isLast)}`);
	}

	logOverhead(model);
};
