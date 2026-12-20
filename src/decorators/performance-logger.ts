import { TextFormat } from '../logging/text-formatter';
import { Logger } from '../logging/logger';
import { formatDuration } from '../logging/format';
import { Files } from '../shared/files';
import { closeOnExit } from './close-on-exit';
import { PerformanceObserver, performance, type PerformanceEntryList } from 'node:perf_hooks';
import { BuildOutputStyle } from '../logging/build-output-style';
import { PerformancePhase } from '../logging/performance-phase';
import { type BuildContext, buildPhaseOrder, buildPhases, calculateOverhead, getBuildContext, runInBuildContext } from './build-context';
import type { Closable } from '../shared/types';
import type { DetailedPerformanceMeasureOptions, DetailedPerformanceEntry, PerformanceSubStep } from '../logging/types';

/**
 * Type representing a method function signature with typed this, arguments, and return type.
 * Used to avoid inlining the method signature type repeatedly in decorator code.
 *
 * @template T - The type of 'this' context for the method
 * @template A - The types of the method arguments as a tuple
 * @template R - The return type of the method
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- defaults must accept any method shape
type MethodFunction<T = any, A extends any[] = any[], R = any> = (this: T, ...args: A) => R;

const type = 'measure';
const groupedPhases = new Set<PerformancePhase>([ PerformancePhase.DECLARATIONS, PerformancePhase.TRANSPILE ]);

/** A class that logs the performance of methods using the Performance API */
@closeOnExit
class PerformanceLogger implements Closable {
	readonly #performanceObserver: PerformanceObserver;

	constructor() {
		this.#performanceObserver = new PerformanceObserver((list) => this.#logEntries(list.getEntriesByType(type)));
		this.#performanceObserver.observe({ type });
	}

	/**
	 * Measures the performance of a method and logs the result.
	 * @param phase - The performance phase to log with the performance measurement
	 * @param childPhases - Child measurements to render beneath this measurement
	 * @returns A Stage 3 method decorator that measures execution time of the decorated method
	 */
	measure(phase: PerformancePhase, ...childPhases: PerformancePhase[]) {
		const _measure = <R>(propertyKey: string, result: R, startTime: number, options: DetailedPerformanceMeasureOptions<R>, buildContext: BuildContext | undefined): R => {
			// Mark the start time of the performance measurement for the given property key
			({ startTime: options.end } = performance.mark(propertyKey));

			const duration = options.end - startTime;
			const phaseMeasurements = buildContext?.measurements;

			const phaseMapper = (phase: PerformancePhase): PerformanceSubStep[] => {
				const measurement = phaseMeasurements?.get(phase);

				return measurement === undefined ? [] : [{ name: phase, duration: formatDuration(measurement.duration), ms: Math.trunc(measurement.duration), result: measurement.result }];
			};

			if (phase === PerformancePhase.BUILD) {
				if (phaseMeasurements !== undefined) {
					options.detail.overheadMs = calculateOverhead(duration, phaseMeasurements);
					options.detail.outputStyle = buildContext?.outputStyle ?? BuildOutputStyle.SUMMARY;
					options.detail.interactive = buildContext?.interactive;
					options.detail.phases = buildPhaseOrder.flatMap(phaseMapper);
				}
			} else {
				const outputFiles = Files.isWrittenFiles(result) ? result : undefined;

				if (buildContext !== undefined && buildPhases.has(phase)) { options.detail.buildPhase = true }

				phaseMeasurements?.set(phase, { duration, ...(outputFiles === undefined ? {} : { result: outputFiles }) });
			}

			if (childPhases.length > 0) {
				options.detail.steps = childPhases.flatMap(phaseMapper);
			} else {
				options.detail.result = result;
			}

			performance.measure(propertyKey, options);

			return result;
		};

		// Stage 3 decorator function
		return function<T, A extends unknown[], R>(targetMethod: MethodFunction<T, A, R>, context: ClassMethodDecoratorContext<T, MethodFunction<T, A, R>>): MethodFunction<T, A, R> {
			const propertyKey = String(context.name);

			return function(this: T, ...args: A): R {
				const invoke = (): R => {
					const buildContext = getBuildContext();
					const startTime = performance.mark(propertyKey).startTime;
					const options: DetailedPerformanceMeasureOptions<R> = { start: startTime, detail: { phase } };
					const result = targetMethod.apply(this, args);

					// Promise<R> collapses to R at runtime when R is itself a Promise; TS can't express that, hence the cast
					return result instanceof Promise ? result.then((r: R) => _measure(propertyKey, r, startTime, options, buildContext)) as R : _measure(propertyKey, result, startTime, options, buildContext);
				};

				return phase === PerformancePhase.BUILD ? runInBuildContext(invoke) : invoke();
			};
		};
	}

	/** Synchronously logs any measurements still queued for async observer delivery. */
	flush(): void {
		this.#logEntries(this.#performanceObserver.takeRecords());
	}

	/**
	 * Closes the performance logger.
	 */
	close(): void {
		this.#performanceObserver.disconnect();
	}

	/**
	 * Logs measurement entries, most recent first.
	 * @param entries - Chronologically ordered measure entries
	 */
	#logEntries(entries: PerformanceEntryList) {
		// Reverse the list to display the most recent entries first
		for (const { name, duration, detail: { phase, result = [], steps, phases = [], overheadMs, outputStyle, interactive, buildPhase } } of entries.reverse() as DetailedPerformanceEntry<unknown>[]) {
			if (groupedPhases.has(phase) || buildPhase) {
				performance.clearMeasures(name);
				performance.clearMarks(name);
				continue;
			}

			if (phase === PerformancePhase.BUILD) {
				Logger.buildReport({
					style: outputStyle ?? BuildOutputStyle.SUMMARY,
					duration: formatDuration(duration),
					durationMs: Math.trunc(duration),
					overhead: typeof overheadMs === 'number' ? formatDuration(overheadMs) : undefined,
					overheadMs,
					phases,
					success: !process.exitCode,
					interactive
				});
			} else {
				Logger.step(`${phase} ${TextFormat.dim(`(${formatDuration(duration)})`)}`);
				if (steps?.length) { Logger.subSteps(steps, phase === PerformancePhase.BUNDLE) }

				// If there are result files, log them with tree formatting
				if (Files.isWrittenFiles(result) && result.length > 0) { Logger.success('', ...result) }
			}

			// Clear the marks and measures for this entry to avoid memory leaks
			performance.clearMeasures(name);
			performance.clearMarks(name);
		}
	}
}

const performanceLogger = new PerformanceLogger();
const measure: typeof PerformanceLogger.prototype.measure = performanceLogger.measure;

/** Synchronously logs any measurements still queued for async observer delivery. */
const flushPerformanceLog = (): void => performanceLogger.flush();

export { measure as logPerformance, flushPerformanceLog };
