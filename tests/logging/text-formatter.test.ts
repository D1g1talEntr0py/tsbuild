import { describe, it, expect, vi, afterEach } from 'vitest';
import { TextFormat } from '../../src/logging/text-formatter';

// eslint-disable-next-line no-control-regex
const ansiEscapePattern = /\x1b\[[0-9;]*m/;

describe('TextFormat', () => {
	describe('enabled', () => {
		it('is a boolean or string', () => {
			expect(['boolean', 'string', 'undefined']).toContain(typeof TextFormat.enabled);
		});
	});

	describe('formatting methods', () => {
		const formattingMatrix: [string, keyof typeof TextFormat][] = [
			['bold',          'bold'],
			['dim',           'dim'],
			['italic',        'italic'],
			['underline',     'underline'],
			['inverse',       'inverse'],
			['hidden',        'hidden'],
			['strikethrough', 'strikethrough'],
			['reset',         'reset'],
		];

		it.each(formattingMatrix)('applies %s formatting', (_name, key) => {
			const fn = TextFormat[key] as (text: string) => string;
			const result = fn('test');
			expect(result).toMatch(ansiEscapePattern);
			expect(result).toContain('test');
			expect(result).not.toBe('test');
		});

		it('returns empty string for empty input', () => {
			expect(TextFormat.bold('')).toBe('');
		});
	});

	describe('standard colors', () => {
		const colorMatrix: [string, keyof typeof TextFormat][] = [
			['black',   'black'],
			['red',     'red'],
			['green',   'green'],
			['yellow',  'yellow'],
			['blue',    'blue'],
			['magenta', 'magenta'],
			['cyan',    'cyan'],
			['white',   'white'],
			['gray',    'gray'],
		];

		it.each(colorMatrix)('applies %s color', (_name, key) => {
			const fn = TextFormat[key] as (text: string) => string;
			const result = fn('test');
			expect(result).toMatch(ansiEscapePattern);
			expect(result).toContain('test');
			expect(result).not.toBe('test');
		});
	});

	describe('bright colors', () => {
		const brightMatrix: [string, keyof typeof TextFormat][] = [
			['blackBright',   'blackBright'],
			['redBright',     'redBright'],
			['greenBright',   'greenBright'],
			['yellowBright',  'yellowBright'],
			['blueBright',    'blueBright'],
			['magentaBright', 'magentaBright'],
			['cyanBright',    'cyanBright'],
			['whiteBright',   'whiteBright'],
		];

		it.each(brightMatrix)('applies %s color', (_name, key) => {
			const fn = TextFormat[key] as (text: string) => string;
			const result = fn('test');
			expect(result).toMatch(ansiEscapePattern);
			expect(result).toContain('test');
			expect(result).not.toBe('test');
		});
	});

	describe('background colors', () => {
		const bgMatrix: [string, keyof typeof TextFormat][] = [
			['bgBlack',   'bgBlack'],
			['bgRed',     'bgRed'],
			['bgGreen',   'bgGreen'],
			['bgYellow',  'bgYellow'],
			['bgBlue',    'bgBlue'],
			['bgMagenta', 'bgMagenta'],
			['bgCyan',    'bgCyan'],
			['bgWhite',   'bgWhite'],
		];

		it.each(bgMatrix)('applies %s background', (_name, key) => {
			const fn = TextFormat[key] as (text: string) => string;
			const result = fn('test');
			expect(result).toMatch(ansiEscapePattern);
			expect(result).toContain('test');
			expect(result).not.toBe('test');
		});
	});

	describe('bright background colors', () => {
		const brightBgMatrix: [string, keyof typeof TextFormat][] = [
			['bgBlackBright',   'bgBlackBright'],
			['bgRedBright',     'bgRedBright'],
			['bgGreenBright',   'bgGreenBright'],
			['bgYellowBright',  'bgYellowBright'],
			['bgBlueBright',    'bgBlueBright'],
			['bgMagentaBright', 'bgMagentaBright'],
			['bgCyanBright',    'bgCyanBright'],
			['bgWhiteBright',   'bgWhiteBright'],
		];

		it.each(brightBgMatrix)('applies %s background', (_name, key) => {
			const fn = TextFormat[key] as (text: string) => string;
			const result = fn('test');
			expect(result).toMatch(ansiEscapePattern);
			expect(result).toContain('test');
			expect(result).not.toBe('test');
		});
	});

	describe('nested formatting', () => {
		it('reopens bold after a leading close code', () => {
			expect(TextFormat.bold('\x1b[22mtext')).toBe('\x1b[1m\x1b[22m\x1b[1mtext\x1b[22m');
		});

		it('handles close code appearing inside text', () => {
			// Extract bold's own close sequence from its output rather than hardcoding it.
			const boldClose = TextFormat.bold('x').slice(-'\x1b[22m'.length);
			const result = TextFormat.bold(`before${boldClose}inner`);
			const matches = result.match(new RegExp(ansiEscapePattern.source, 'g')) ?? [];
			// A naive wrap (open + text + close) would contain the boldClose sequence plus 2 more (open, close) = 3.
			// Bleed-clearing re-opens bold after the embedded close, adding an extra escape sequence.
			expect(matches.length).toBeGreaterThan(3);
			expect(result).toContain('before');
			expect(result).toContain('inner');
		});
	});

	describe('color support detection', () => {
		type Environment = Record<string, string | undefined>;

		const loadWith = async (env: Environment, isTty: boolean): Promise<typeof TextFormat> => {
			vi.resetModules();
			vi.doMock('node:tty', () => ({ isatty: () => isTty }));
			for (const name of [ 'FORCE_COLOR', 'NO_COLOR', 'TERM' ]) { vi.stubEnv(name, undefined) }
			for (const [ name, value ] of Object.entries(env)) { vi.stubEnv(name, value) }

			return (await import('../../src/logging/text-formatter')).TextFormat;
		};

		afterEach(() => {
			vi.doUnmock('node:tty');
			vi.unstubAllEnvs();
			vi.resetModules();
		});

		it.each<[ string, Environment, boolean, boolean ]>([
			[ 'a capable terminal', { TERM: 'xterm-256color' }, true, true ],
			[ 'piped output', { TERM: 'xterm-256color' }, false, false ],
			[ 'a dumb terminal', { TERM: 'dumb' }, true, false ],
			[ 'a terminal without TERM', {}, true, false ],
			[ 'NO_COLOR on a capable terminal', { TERM: 'xterm-256color', NO_COLOR: '1' }, true, false ],
			[ 'an empty NO_COLOR', { TERM: 'xterm-256color', NO_COLOR: '' }, true, true ],
			[ 'FORCE_COLOR on piped output', { FORCE_COLOR: '1' }, false, true ],
			[ 'an empty FORCE_COLOR', { FORCE_COLOR: '' }, false, true ],
			[ 'FORCE_COLOR=0 on a capable terminal', { TERM: 'xterm-256color', FORCE_COLOR: '0' }, true, false ],
			[ 'FORCE_COLOR=false on a capable terminal', { TERM: 'xterm-256color', FORCE_COLOR: 'false' }, true, false ],
			[ 'FORCE_COLOR together with NO_COLOR', { FORCE_COLOR: '1', NO_COLOR: '1' }, false, true ]
		])('with %s', async (_name, env, isTty, expected) => {
			const format = await loadWith(env, isTty);

			expect(format.enabled).toBe(expected);
			expect(format.bold('text')).toBe(expected ? '\x1b[1mtext\x1b[22m' : 'text');
			expect(format.red('')).toBe('');
		});
	});
});
