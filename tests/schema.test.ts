import { readFileSync } from 'node:fs';
import { Ajv, type ValidateFunction } from 'ajv';
import { describe, it, expect, beforeAll } from 'vitest';
import { buildOutputStyles } from '../src/logging/build-output-style';

describe('schema.json', () => {
	let validate: ValidateFunction;

	beforeAll(async () => {
		const schema = JSON.parse(readFileSync(new URL('../schema.json', import.meta.url), 'utf8'));
		// Remote schemas (e.g. the base tsconfig schema) are stubbed so only tsbuild's own rules are exercised offline.
		const ajv = new Ajv({ strict: false, loadSchema: async () => ({}) });
		validate = await ajv.compileAsync(schema);
	});

	it.each(buildOutputStyles)('accepts the supported %s output style', (outputStyle) => {
		expect(validate({ tsbuild: { outputStyle } })).toBe(true);
	});

	it.each([ 'invalid', '', null, 1 ])('rejects the unsupported output style %j', (outputStyle) => {
		expect(validate({ tsbuild: { outputStyle } })).toBe(false);
	});
});
