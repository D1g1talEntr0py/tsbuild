import { AsyncLocalStorage } from 'node:async_hooks';
import { Logger } from '../logging/logger';
import { BuildOutputStyle, buildOutputStyles, isBuildOutputStyle } from '../logging/build-output-style';
import { PerformancePhase } from '../logging/performance-phase';
import { isPrimitive } from '../shared/type-predicates';
import type { WrittenFile } from '../shared/types';

/** The duration, and any written files, measured for a single build phase. */
export type PhaseMeasurement = { duration: number, result?: WrittenFile[] };

/** Measurements and report settings scoped to the build running in the current async context. */
export type BuildContext = { measurements: Map<PerformancePhase, PhaseMeasurement>, outputStyle: BuildOutputStyle, interactive: boolean };

/** The phases of a build, in the order they are reported. */
export const buildPhaseOrder: PerformancePhase[] = [ PerformancePhase.INITIALIZATION, PerformancePhase.COMPILE, PerformancePhase.BUNDLE, PerformancePhase.DECLARATIONS, PerformancePhase.TRANSPILE ];
export const buildPhases: ReadonlySet<PerformancePhase> = new Set(buildPhaseOrder);

// Async local storage for build contexts, ensuring each build has its own isolated measurements and settings.
const buildContexts = new AsyncLocalStorage<BuildContext>();

/**
 * Runs `callback` with a fresh build context, so phases measured inside it are attributed to one build.
 * @param callback - The work that makes up the build
 * @returns The callback's result
 */
export const runInBuildContext = <R>(callback: () => R): R => buildContexts.run({ measurements: new Map(), outputStyle: BuildOutputStyle.SUMMARY, interactive: false }, callback);

/**
 * Returns the context of the build running in the current async context.
 * @returns The build context, or `undefined` outside a build
 */
export const getBuildContext = (): BuildContext | undefined => buildContexts.getStore();

/**
 * Selects the output layout for the build currently running in this async context.
 * @param outputStyle - The configured build report style.
 * @param interactive - Whether the report may prompt for keyboard input (only while the process is kept alive, e.g. watch mode).
 */
export function setBuildOutputStyle(outputStyle: unknown, interactive: boolean = false): void {
	const buildContext = getBuildContext();

	if (buildContext === undefined) { return }

	if (outputStyle === undefined || isBuildOutputStyle(outputStyle)) {
		buildContext.outputStyle = outputStyle ?? BuildOutputStyle.SUMMARY;
	} else {
		const invalidValue = isPrimitive(outputStyle) ? String(outputStyle) : typeof outputStyle;
		Logger.warn(`Invalid build report style: ${invalidValue}. Valid values: ${buildOutputStyles.join(', ')}. Falling back to "${BuildOutputStyle.SUMMARY}".`);
		buildContext.outputStyle = BuildOutputStyle.SUMMARY;
	}

	buildContext.interactive = interactive;
}

/**
 * Calculates build time not represented by the displayed critical-path phases.
 * @param buildDuration - End-to-end build duration
 * @param measurements - Phase measurements captured within the current build
 * @returns Displayed overhead in milliseconds
 */
export function calculateOverhead(buildDuration: number, measurements: ReadonlyMap<PerformancePhase, PhaseMeasurement>): number {
	const duration = (phase: PerformancePhase): number => Math.trunc(measurements.get(phase)?.duration ?? 0);

	return Math.max(0, Math.trunc(buildDuration) - duration(PerformancePhase.INITIALIZATION) - duration(PerformancePhase.COMPILE) - duration(PerformancePhase.BUNDLE));
}
