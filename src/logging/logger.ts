import { TextFormat } from './text-formatter';
import { newLine } from '../shared/constants';
import { Files } from '../shared/files';
import { ansiEscapePattern, colorize, displayFileStatistics } from './format';
import { OutputsPrompt } from './outputs-prompt';
import { createReportModel, reportStyles } from './report';
import type { LogEntryType } from './format';
import type { BuildReport, PerformanceSubStep } from './types';

/** A simple logger class with different log levels and formatting */
export class Logger {
	private constructor() { throw new Error('Logger is a static class and cannot be instantiated.') }

	static readonly EntryType = {
		Info: 'info',
		Success: 'success',
		Done: 'done',
		Error: 'error',
		Warn: 'warn'
	} as const;

	/** Clears the console */
	static clear(): void {
		OutputsPrompt.dismiss();
		console.log('\x1Bc');
	}

	/**
	 * Logs a header box with a message.
	 * The header is styled with a cyan border and the message is centered inside. ANSI escape codes are stripped from the message when calculating the width to ensure proper formatting.
	 * This ensures the header box is sized correctly even when the message contains color codes or other formatting.
	 * @param message The message to display in the header.
	 */
	static header(message: string): void {
		// Calculate the visible length of the message by removing ANSI escape codes, which do not take up space in the console.
		OutputsPrompt.dismiss();
		const innerWidth = message.replace(ansiEscapePattern, '').length + 2;
		console.log(TextFormat.cyan(`╭${'─'.repeat(innerWidth)}╮${newLine}│ ${message} │${newLine}╰${'─'.repeat(innerWidth)}╯`));
	}

	/**
	 * Logs a separator line.
	 * @param width Optional width of the separator (default: 40).
	 */
	static separator(width: number = 40): void {
		console.log(TextFormat.dim('─'.repeat(width)));
	}

	/**
	 * Logs a completed build using the selected report layout.
	 * @param report - Build timings, generated files, status, and output style. `interactive` enables the "press M for more" prompt, which
	 * never blocks and should only be requested when the process stays alive afterwards (watch mode).
	 */
	static buildReport(report: BuildReport): void {
		OutputsPrompt.dismiss();
		reportStyles[report.style](createReportModel(report));
	}

	/**
	 * Logs a success message with a check mark and optional indentation.
	 * @param message The message to log.
	 * @param indent Whether to indent the message (tree structure).
	 */
	static step(message: string, indent: boolean = false): void {
		OutputsPrompt.dismiss();
		console.log(TextFormat.green(`${indent ? '  └─' : '✓'} ${message}`));
	}

	/**
	 * Logs sub-step timing entries in a tree format below a parent step.
	 * @param steps The sub-steps to log.
	 * @param grouped Whether to render all entries as grouped timing children.
	 */
	static subSteps(steps: PerformanceSubStep[], grouped = false): void {
		const visible = grouped ? steps : steps.filter(({ ms }) => ms >= 5);

		if (visible.length === 0) { return }

		let maxNameLength = 0;
		let maxDurationLength = 0;
		for (let i = 0, length = visible.length; i < length; i++) {
			const { name, duration } = visible[i];
			const formattedDuration = grouped ? `(${duration})` : duration;

			if (name.length > maxNameLength) { maxNameLength = name.length }

			if (formattedDuration.length > maxDurationLength) { maxDurationLength = formattedDuration.length }
		}

		for (let i = 0, length = visible.length; i < length; i++) {
			const { name, duration, result = [] } = visible[i];
			const isLast = i === length - 1;
			const formattedDuration = (grouped ? `(${duration})` : duration).padStart(maxDurationLength);

			console.log(`${TextFormat.dim(isLast ? '  └─' : '  ├─')} ${TextFormat.bold(name.padEnd(maxNameLength))} ${grouped ? TextFormat.dim(formattedDuration) : TextFormat.cyan(formattedDuration)}`);

			if (Files.isWrittenFiles(result) && result.length > 0) { displayFileStatistics(result, isLast ? '     ' : '  │  ') }
		}
	}

	/**
	 * Logs a success message.
	 * @param message The message to log.
	 * @param args Additional data to log.
	 * @returns void
	 */
	static success<const Args extends unknown[]>(message: string, ...args: Args): void {
		return Logger.log(message, 'success', ...args);
	}

	/**
	 * Logs an info message.
	 * @param message The message to log.
	 * @param args Additional data to log.
	 * @returns void
	 */
	static info<const Args extends unknown[]>(message: string, ...args: Args): void {
		return Logger.log(message, 'info', ...args);
	}

	/**
	 * Logs an error message.
	 * @param message The message to log.
	 * @param args Additional data to log.
	 * @returns void
	 */
	static error<const Args extends unknown[]>(message: string, ...args: Args): void {
		return Logger.log(message, 'error', ...args);
	}

	/**
	 * Logs a warning message.
	 * @param message The message to log.
	 * @param args Additional data to log.
	 * @returns void
	 */
	static warn<const Args extends unknown[]>(message: string, ...args: Args): void {
		return Logger.log(message, 'warn', ...args);
	}

	/**
	 * Logs a done message.
	 * @param message The message to log.
	 * @param type The type of the log entry.
	 * @param data Additional data to log.
	 */
	static log(message: string, type: LogEntryType, ...data: unknown[]): void {
		if (OutputsPrompt.pending) {
			// Single-line status messages keep the prompt pinned below them; anything else dismisses it.
			if (type === 'info' && data.length === 0 && !message.includes(newLine)) { return OutputsPrompt.interject(colorize(type, message, true)) }
			OutputsPrompt.dismiss();
		}
		if (data.length) {
			if (Files.isWrittenFiles(data)) {
				// Only log the message if it's not empty
				if (message) { console.log(colorize(type, message, true)) }
				displayFileStatistics(data);
			} else {
				console.log(colorize(type, message, true), ...data);
			}
		} else {
			console.log(colorize(type, message, true));
		}
	}
}
