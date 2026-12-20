import { TextFormat } from './text-formatter';
import { ansiEscapePattern, displayFileStatistics } from './format';
import type { WrittenFile } from '../shared/types';

/** Number of output files listed before the rest are hidden behind the "press M for more" prompt. */
const summaryOutputLimit = 15;

/** The pending "press M for more" prompt; it is dismissed (restoring the terminal) before other output is written. */
type PendingPrompt = { dismiss: () => void, interject: (line: string) => void };

/** A non-blocking prompt that expands the hidden build outputs on demand in an interactive terminal. */
export class OutputsPrompt {
	static #pending?: PendingPrompt;

	private constructor() { throw new Error('OutputsPrompt is a static class and cannot be instantiated.') }

	/** Whether a prompt is waiting for a key press. */
	static get pending(): boolean {
		return OutputsPrompt.#pending !== undefined;
	}

	/** Dismisses the pending prompt, if any, restoring the terminal. */
	static dismiss(): void {
		OutputsPrompt.#pending?.dismiss();
	}

	/**
	 * Prints a plain status line while the prompt is pending, keeping the prompt pinned below it.
	 * @param line - The line to print.
	 */
	static interject(line: string): void {
		OutputsPrompt.#pending?.interject(line);
	}

	/**
	 * Shows a non-blocking "press M for more" prompt that expands the hidden outputs on demand.
	 * The prompt stays pinned below plain status lines (such as the watch notice) logged while it is pending.
	 * @param outputFiles - All output files; those past the summary limit are hidden until expanded.
	 * @param summaryLine - The summary line repeated after the expanded list.
	 * @returns Whether the prompt was shown (requires an interactive terminal).
	 */
	static show(outputFiles: WrittenFile[], summaryLine: string): boolean {
		const input = process.stdin;
		const output = process.stdout;
		if (!input.isTTY || !output.isTTY || typeof input.setRawMode !== 'function') { return false }

		const wasRaw = input.isRaw;
		try {
			input.setRawMode(true);
		} catch {
			return false;
		}

		const prompt = `  ${TextFormat.dim(`Press M for ${outputFiles.length - summaryOutputLimit} more outputs; any other key to dismiss`)}`;
		const clearLine = '\r\x1b[2K';
		// Lines printed between the truncated list and the prompt; replayed below the expanded list.
		const interjected: string[] = [];
		const fitsOnScreen = () => interjected.length < output.rows - 1 && interjected.every(line => line.replace(ansiEscapePattern, '').length < output.columns);

		const dismiss = (expand: boolean) => {
			OutputsPrompt.#pending = undefined;
			input.off('data', onData).off('error', onError);
			try { input.setRawMode(wasRaw) } catch { /* the terminal is already gone */ }
			input.pause();
			input.ref();
			output.write(clearLine);
			if (!expand) {
				if (interjected.length === 0) { console.log('') }
				return;
			}

			const replay = interjected.length > 0 && fitsOnScreen();
			if (replay) { output.write(`\x1b[${interjected.length}A\x1b[J`) }
			displayFileStatistics(outputFiles, '  ', summaryOutputLimit);
			console.log(`\n${summaryLine}\n`);
			if (replay) { for (const line of interjected.slice(1)) { console.log(line) } }
		};
		const onError = () => dismiss(false);
		const onData = (data: Buffer | string) => {
			const key = data.toString().toLowerCase();
			dismiss(key === 'm');
			if (key === '\u0003') { process.kill(process.pid, 'SIGINT') }
		};

		OutputsPrompt.#pending = {
			dismiss: () => dismiss(false),
			interject: (line: string) => {
				output.write(clearLine);
				// Keep the padding line between the outputs and any status lines.
				if (interjected.length === 0) { interjected.push(''); console.log('') }
				interjected.push(line);
				console.log(line);
				output.write(prompt);
			}
		};
		input.on('data', onData).once('error', onError).resume();
		// Never keep the process alive just to wait for a key.
		input.unref();
		output.write(prompt);

		return true;
	}
}

export { summaryOutputLimit };
