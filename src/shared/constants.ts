import type { RelativePath } from './types';

/** Constants shared across modules */
const FileExtension = {
	TS: '.ts',
	TSX: '.tsx',
	JSX: '.jsx',
	JS: '.js',
	D_TS: '.d.ts',
	D_TSX: '.d.tsx',
	CSS: '.css',
	JSON: '.json'
} as const;

type FileExtension = typeof FileExtension[keyof typeof FileExtension];

const Encoding = {
	utf8: 'utf8',
	base64: 'base64'
} as const;

/** Returns undefined for any input, useful for defaulting optional values. */
const alwaysUndefined = () => undefined;

const defaultDirOptions = { recursive: true } as const;
const defaultCleanOptions = { recursive: true, force: true } as const;
const defaultOutDirectory = 'dist';
const defaultEntryPoint = 'index';
const defaultSourceDirectory = './src' as RelativePath;
const defaultEntryFile = 'src/index.ts' as RelativePath;
const format = 'esm';
const newLine = '\n';
const nodeModulesPathPattern: RegExp = /\/node_modules\//;

export {
	Encoding,
	defaultDirOptions,
	defaultCleanOptions,
	defaultSourceDirectory,
	defaultOutDirectory,
	defaultEntryPoint,
	defaultEntryFile,
	format,
	newLine,
	nodeModulesPathPattern,
	FileExtension,
	alwaysUndefined
};
