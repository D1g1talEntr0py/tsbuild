import { TextFormat } from './text-formatter';
import type { WrittenFile } from '../shared/types';

type LogEntryType = 'info' | 'success' | 'done' | 'error' | 'warn';

const dataUnits = [ 'B', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB', 'ZB', 'YB' ] as const;
const LOG_1024 = Math.log(1024);
// eslint-disable-next-line no-control-regex
const ansiEscapePattern: RegExp = /\x1b\[[0-9;]*m/g;

/**
 * Colorizes a string based on the entry type.
 * @param type - The type of the log entry.
 * @param data - The string to colorize.
 * @param onlyImportant - If true, info and success messages will not be colorized.
 * @returns The colorized string.
 * @internal
 */
const colorize = (type: LogEntryType, data: string, onlyImportant = false): string => {
	if (onlyImportant && (type === 'info' || type === 'success')) { return data }

	switch (type) {
		case 'info': return TextFormat.blue(data);
		case 'error': return TextFormat.red(data);
		case 'warn': return TextFormat.yellow(data);
		default: return TextFormat.green(data);
	}
};

/**
 * Formats a number of bytes into a human-readable string.
 * @param bytes - The number of bytes.
 * @returns An object with the numeric value and unit separately.
 * @internal
 */
const prettyBytes = (bytes: number): { value: string; unit: string } => {
	if (bytes === 0) { return { value: '0', unit: 'B' } }

	const exp = Math.floor(Math.log(bytes) / LOG_1024);

	return { value: (bytes / Math.pow(1024, exp)).toFixed(2), unit: dataUnits[exp] };
};

/**
 * Formats a duration into a human-readable string.
 * @param duration - The duration in milliseconds.
 * @returns The formatted duration string, e.g. `1s250ms` or `60m0s0ms`.
 */
const formatDuration = (duration: number): string => {
	const minutes = Math.trunc(duration / 60000);
	const seconds = Math.trunc(duration / 1000) % 60;
	const ms = Math.trunc(duration) % 1000;

	if (minutes > 0) { return `${minutes}m${seconds}s${ms}ms` }
	if (seconds > 0) { return `${seconds}s${ms}ms` }

	return `${ms}ms`;
};

/**
 * Logs an array of WrittenFile objects in a formatted manner.
 * @param files - The array of WrittenFile objects to log.
 * @param indentation - Prefix applied before each file tree branch.
 * @param start - Index of the first file to print; columns stay aligned across all files so a list can be printed in chunks.
 * @param end - Index after the last file to print.
 */
const displayFileStatistics = (files: WrittenFile[], indentation: string = '  ', start: number = 0, end: number = files.length): void => {
	let maxPathLength = 0;
	let maxValueLength = 0;
	let maxUnitLength = 0;
	const formatted: Array<{ path: string; value: string; unit: string }> = [];

	for (let i = 0, length = files.length; i < length; i++) {
		const { path, size } = files[i];
		const { value, unit } = prettyBytes(size);

		if (path.length > maxPathLength) { maxPathLength = path.length }

		if (value.length > maxValueLength) { maxValueLength = value.length }

		if (unit.length > maxUnitLength) { maxUnitLength = unit.length }

		formatted.push({ path, value, unit });
	}

	for (let i = start, length = Math.min(end, formatted.length); i < length; i++) {
		const { path, value, unit } = formatted[i];
		// Determine the prefix based on the file's position in the array. Last file gets '└─', others get '├─'.
		const prefix = `${indentation}${i === formatted.length - 1 ? '└─' : '├─'}`;

		console.log(`${TextFormat.dim(prefix)} ${TextFormat.bold(path.padEnd(maxPathLength))} ${TextFormat.cyan(value.padStart(maxValueLength))} ${TextFormat.dim(unit.padEnd(maxUnitLength))}`);
	}
};

export { ansiEscapePattern, colorize, displayFileStatistics, formatDuration, prettyBytes };
export type { LogEntryType };
