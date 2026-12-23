#!/usr/bin/env node
/**
 * Throughput of generated type guards against the closure fallback (used when a Content Security Policy blocks
 * `new Function`) and hand-written checks. mitata drives sampling; every check result feeds `do_not_optimize`.
 * Compile groups build a fresh schema for every sample because predicateOfShape caches guards by schema identity.
 *
 * Usage:
 *   pnpm bench:types
 */
import { isAbsolute } from 'node:path';
import { bench, do_not_optimize, group, run, summary } from 'mitata';
import { loadFallback, usesGeneratedCode } from './load';
import { CompilationStrategy, predicateOfShape, predicateOfTuple, optional } from '../src/shared/type-guard';
import { isRecord } from '../src/shared/type-predicates';
import { Paths } from '../src/shared/paths';
import type { ShapeDefinition } from '../src/shared/type-guard';

const fallback = await loadFallback();

if (usesGeneratedCode(fallback)) { throw new Error('Expected a fallback module instance') }

const N = 1000;
const users = Array.from({ length: N }, (_, i) => ({ name: `u${i}`, age: i, active: i % 2 === 0 }));
const usersWithoutOptionalFields = users.map(({ name }) => ({ name }));
const nested = Array.from({ length: N }, (_, i) => ({ id: i, profile: { name: `u${i}`, email: `${i}@x` }, tags: ['a', 'b', 'c'] }));
const lists = Array.from({ length: 10 }, () => users.slice(0, 100));
const strings = Array.from({ length: 10 }, () => Array.from({ length: 100 }, (_, i) => `s${i}`));
const references = Array.from({ length: N }, (_, i) => [ `plugin-${i}`, { index: i } ]);
const userTuples = users.map((user) => [ user.name, user ]);
const writtenFiles = Array.from({ length: 10 }, () => Array.from({ length: 100 }, (_, i) => ({ path: `dist/chunk-${i}.js`, size: i })));
const profiles = users.map(({ name, active }, i) => i % 2 === 0 ? { name, profile: { active } } : { name });
/**
 * Builds 13 shapes, each referencing the previous one through two properties: 8,191 nested shape references, 13 distinct shapes.
 * @param depth The number of distinct shapes in the chain.
 * @returns The outermost shape definition.
 */
const sharedChain = (depth: number) => {
	let definition: ShapeDefinition = { id: Number };
	for (let i = 1; i < depth; i++) { definition = { left: definition, right: definition } }
	return definition;
};
const sharedShape = sharedChain(13);
const sharedValues = Array.from({ length: 10 }, (_, i) => {
	let value: object = { id: i };
	for (let depth = 1; depth < 13; depth++) { value = { left: value, right: value } }
	return value;
});

/**
 * Runs a check over every item, so each benchmark iteration covers the whole data set.
 * @param check The predicate under test.
 * @param data The values to check.
 * @returns A benchmark callback.
 */
const checkAll = (check: (value: unknown) => unknown, data: readonly unknown[]) => (): void => {
	let matches = 0;
	for (let i = 0; i < data.length; i++) { if (check(data[i])) { matches++ } }
	do_not_optimize(matches);
};

/**
 * Compiles a schema built fresh for every sample, so the measurement never hits predicateOfShape's identity cache.
 * mitata computes yielded parameters outside the timed region; its typings omit them, hence the cast.
 * @param create Builds a new schema.
 * @param compile Compiles the schema into a guard.
 * @returns A mitata benchmark generator.
 */
const compileFresh = <S>(create: () => S, compile: (schema: S) => unknown) => function* () {
	yield { 0: create, bench: (schema: S) => do_not_optimize(compile(schema)) } as unknown as () => unknown;
};

const shape = { name: String, age: Number, active: Boolean };
const optionalShape = { name: String, age: optional(Number), active: optional(Boolean) };
const fallbackOptionalShape = { name: String, age: fallback.optional(Number), active: fallback.optional(Boolean) };
const nestedSchema = { id: Number, profile: { name: String, email: String }, tags: [String] } as const;
const writtenFilesSchema = [ { path: Paths.isRelativePath, size: Number } ] as const;
const optionalNestedShape = { name: String, profile: optional({ active: Boolean }) };
const fallbackOptionalNestedShape = { name: String, profile: fallback.optional({ active: Boolean }) };
type UserFields = { readonly name?: unknown; readonly age?: unknown; readonly active?: unknown };
type NestedFields = { readonly id?: unknown; readonly profile?: { readonly name?: unknown; readonly email?: unknown }; readonly tags?: unknown };
type WrittenFileFields = { readonly path?: unknown; readonly size?: unknown };
type ProfileFields = { readonly name?: unknown; readonly profile?: { readonly active?: unknown } };
const handUser = (v: unknown): boolean => {
	if (v === null || typeof v !== 'object' || Array.isArray(v)) { return false }
	const r = v as UserFields;
	return typeof r.name === 'string' && typeof r.age === 'number' && typeof r.active === 'boolean';
};
const handOptionalUser = (v: unknown): boolean => {
	if (v === null || typeof v !== 'object' || Array.isArray(v)) { return false }
	const r = v as UserFields;
	return typeof r.name === 'string' && (r.age === undefined || typeof r.age === 'number') && (r.active === undefined || typeof r.active === 'boolean');
};
const handStrings = (v: unknown): boolean => {
	if (!Array.isArray(v)) { return false }
	for (let i = 0; i < v.length; i++) { if (typeof v[i] !== 'string') { return false } }
	return true;
};
const handUsers = (v: unknown): boolean => {
	if (!Array.isArray(v)) { return false }
	for (let i = 0; i < v.length; i++) { if (!handUser(v[i])) { return false } }
	return true;
};
const handNested = (v: unknown): boolean => {
	if (v === null || typeof v !== 'object' || Array.isArray(v)) { return false }
	const r = v as NestedFields;
	const p = r.profile;
	return typeof r.id === 'number' && p !== null && typeof p === 'object' && !Array.isArray(p) && typeof p.name === 'string' && typeof p.email === 'string' && handStrings(r.tags);
};

const handRecord = (v: unknown): boolean => {
	if (v === null || typeof v !== 'object' || Array.isArray(v)) { return false }
	const prototype = Object.getPrototypeOf(v);
	return prototype === Object.prototype || prototype === null;
};
const handReference = (v: unknown): boolean => Array.isArray(v) && v.length === 2 && typeof v[0] === 'string' && handRecord(v[1]);
const handUserTuple = (v: unknown): boolean => Array.isArray(v) && v.length === 2 && typeof v[0] === 'string' && handUser(v[1]);
const handWrittenFiles = (v: unknown): boolean => {
	if (!Array.isArray(v)) { return false }
	for (let i = 0; i < v.length; i++) {
		const file: unknown = v[i];
		if (file === null || typeof file !== 'object' || Array.isArray(file)) { return false }
		const { path, size } = file as WrittenFileFields;
		if (typeof path !== 'string' || isAbsolute(path) || typeof size !== 'number') { return false }
	}
	return true;
};
const handOptionalProfile = (v: unknown): boolean => {
	if (v === null || typeof v !== 'object' || Array.isArray(v)) { return false }
	const { name, profile } = v as ProfileFields;
	if (typeof name !== 'string') { return false }
	return profile === undefined || (profile !== null && typeof profile === 'object' && !Array.isArray(profile) && typeof profile.active === 'boolean');
};
type SharedFields = { readonly id?: unknown; readonly left?: unknown; readonly right?: unknown };
const handShared = (v: unknown, depth = 13): boolean => {
	if (v === null || typeof v !== 'object' || Array.isArray(v)) { return false }
	const r = v as SharedFields;
	return depth === 1 ? typeof r.id === 'number' : handShared(r.left, depth - 1) && handShared(r.right, depth - 1);
};

summary(() => {
	group('flat shape (3 fields) × 1000', () => {
		bench('generated', checkAll(predicateOfShape(shape), users));
		bench('fallback', checkAll(fallback.predicateOfShape(shape), users));
		bench('hand-written', checkAll(handUser, users));
	});

	const generatedOptional = predicateOfShape(optionalShape);
	const fallbackOptional = fallback.predicateOfShape(fallbackOptionalShape);

	group('optional fields present × 1000', () => {
		bench('generated', checkAll(generatedOptional, users));
		bench('fallback', checkAll(fallbackOptional, users));
		bench('hand-written', checkAll(handOptionalUser, users));
	});

	group('optional fields absent × 1000', () => {
		bench('generated', checkAll(generatedOptional, usersWithoutOptionalFields));
		bench('fallback', checkAll(fallbackOptional, usersWithoutOptionalFields));
		bench('hand-written', checkAll(handOptionalUser, usersWithoutOptionalFields));
	});

	group('nested shape + string array × 1000', () => {
		bench('generated', checkAll(predicateOfShape(nestedSchema), nested));
		bench('fallback', checkAll(fallback.predicateOfShape(nestedSchema), nested));
		bench('hand-written', checkAll(handNested, nested));
	});

	group('arrays of 100 objects × 10', () => {
		bench('generated', checkAll(predicateOfShape([shape]), lists));
		bench('fallback', checkAll(fallback.predicateOfShape([shape]), lists));
		bench('hand-written', checkAll(handUsers, lists));
	});

	group('arrays of 100 strings × 10', () => {
		bench('generated', checkAll(predicateOfShape([String]), strings));
		bench('fallback', checkAll(fallback.predicateOfShape([String]), strings));
		bench('hand-written', checkAll(handStrings, strings));
	});

	group('arrays of 100 written files (predicate field) × 10', () => {
		bench('generated', checkAll(predicateOfShape(writtenFilesSchema), writtenFiles));
		bench('fallback', checkAll(fallback.predicateOfShape(writtenFilesSchema), writtenFiles));
		bench('hand-written', checkAll(handWrittenFiles, writtenFiles));
	});

	group('optional nested shape, half present × 1000', () => {
		bench('generated', checkAll(predicateOfShape(optionalNestedShape), profiles));
		bench('interpreted', checkAll(predicateOfShape(optionalNestedShape, CompilationStrategy.Interpreted), profiles));
		bench('fallback', checkAll(fallback.predicateOfShape(fallbackOptionalNestedShape), profiles));
		bench('hand-written', checkAll(handOptionalProfile, profiles));
	});

	group('tuple [string, record] × 1000', () => {
		bench('generated', checkAll(predicateOfTuple([String, isRecord]), references));
		bench('fallback', checkAll(fallback.predicateOfTuple([String, isRecord]), references));
		bench('hand-written', checkAll(handReference, references));
	});

	group('tuple [string, flat shape] × 1000', () => {
		bench('generated', checkAll(predicateOfTuple([String, shape]), userTuples));
		bench('interpreted', checkAll(predicateOfTuple([String, shape], CompilationStrategy.Interpreted), userTuples));
		bench('fallback', checkAll(fallback.predicateOfTuple([String, shape]), userTuples));
		bench('hand-written', checkAll(handUserTuple, userTuples));
	});

	group('13 shared nested shapes (8,191 objects) × 10', () => {
		bench('generated', checkAll(predicateOfShape(sharedShape), sharedValues));
		bench('fallback', checkAll(fallback.predicateOfShape(sharedShape), sharedValues));
		bench('hand-written', checkAll((v) => handShared(v), sharedValues));
	});

	group('compiling a flat shape', () => {
		bench('generated', compileFresh(() => ({ name: String, age: Number, active: Boolean }), predicateOfShape));
		bench('fallback', compileFresh(() => ({ name: String, age: Number, active: Boolean }), fallback.predicateOfShape));
	});

	group('compiling a shape with optional fields', () => {
		bench('generated', compileFresh(() => ({ name: String, age: optional(Number), active: optional(Boolean) }), predicateOfShape));
		bench('fallback', compileFresh(() => ({ name: String, age: fallback.optional(Number), active: fallback.optional(Boolean) }), fallback.predicateOfShape));
	});

	group('compiling a nested definition', () => {
		const create = () => ({ id: Number, profile: { name: String, email: String }, tags: [String] } as const);
		bench('generated', compileFresh(create, predicateOfShape));
		bench('fallback', compileFresh(create, fallback.predicateOfShape));
	});

	group('compiling a tuple with a flat shape element', () => {
		const create = () => [String, { name: String, age: Number, active: Boolean }] as const;
		bench('generated', compileFresh(create, predicateOfTuple));
		bench('interpreted', compileFresh(create, (schema) => predicateOfTuple(schema, CompilationStrategy.Interpreted)));
		bench('fallback', compileFresh(create, fallback.predicateOfTuple));
	});

	group('compiling a definition with 13 shared nested shapes', () => {
		bench('generated', compileFresh(() => sharedChain(13), predicateOfShape));
		bench('fallback', compileFresh(() => sharedChain(13), fallback.predicateOfShape));
	});

	group('cached predicateOfShape lookup (same schema object)', () => {
		bench('generated', () => do_not_optimize(predicateOfShape(nestedSchema)));
		bench('fallback', () => do_not_optimize(fallback.predicateOfShape(nestedSchema)));
	});
});

await run();
