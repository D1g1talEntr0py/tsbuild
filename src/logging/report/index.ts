import { BuildOutputStyle } from '../build-output-style';
import { artifactsStyle } from './artifacts';
import { dashboardStyle } from './dashboard';
import { detailedStyle } from './detailed';
import { pipelineStyle } from './pipeline';
import { summaryStyle } from './summary';
import type { ReportStyle } from './report-model';

/** The report layout for every build output style; the key type makes a missing layout a compile error. */
export const reportStyles: Record<BuildOutputStyle, ReportStyle> = {
	[BuildOutputStyle.DASHBOARD]: dashboardStyle,
	[BuildOutputStyle.PIPELINE]: pipelineStyle,
	[BuildOutputStyle.ARTIFACTS]: artifactsStyle,
	[BuildOutputStyle.SUMMARY]: summaryStyle,
	[BuildOutputStyle.DETAILED]: detailedStyle
};

export { createReportModel } from './report-model';
