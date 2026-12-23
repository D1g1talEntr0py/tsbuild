import { describe, expect, expectTypeOf, it, vi } from 'vitest';
import { runInNewContext } from 'node:vm';
import { CompilationStrategy, predicateOfShape, predicateOfTuple, optional } from '../../src/shared/type-guard';
import { isArray, isArrayBuffer, isBigInt, isBoolean, isFunction, isNull, isNumber, isPrimitive, isRecord, isString, isSymbol, isUndefined } from '../../src/shared/type-predicates';
import { Paths } from '../../src/shared/paths';
import type { TypePredicate } from '../../src/shared/type-guard';
import type { RelativePath } from '../../src/shared/types';

const strategies = [ CompilationStrategy.Generated, CompilationStrategy.Interpreted ] as const;

describe('type-guard primitive predicates', () => {
	it.each([
		[ 'string', isString, 'value', 1 ],
		[ 'number', isNumber, Number.NaN, 'value' ],
		[ 'boolean', isBoolean, true, 1 ],
		[ 'bigint', isBigInt, 1n, 1 ],
		[ 'symbol', isSymbol, Symbol('value'), 'value' ],
		[ 'null', isNull, null, undefined ],
		[ 'undefined', isUndefined, undefined, null ]
	])('narrows %s to its matching runtime primitive', (_name, predicate, matching, nonMatching) => {
		expect(predicate(matching)).toBe(true);
		expect(predicate(nonMatching)).toBe(false);
	});

	it('recognizes exactly JavaScript primitive values', () => {
		for (const value of [ 'value', 1, Number.NaN, true, 1n, Symbol('value'), null, undefined ]) {
			expect(isPrimitive(value)).toBe(true);
		}

		for (const value of [ {}, [], () => {}, new String('value') ]) {
			expect(isPrimitive(value)).toBe(false);
		}
	});

	it('recognizes object literals and null-prototype records only', () => {
		class Example {}

		for (const value of [ {}, Object.create(null) ]) {
			expect(isRecord(value)).toBe(true);
		}

		for (const value of [ null, [], () => {}, new Date(), new Number(1), new Example() ]) {
			expect(isRecord(value)).toBe(false);
		}
	});

	it('narrows arrays generically and records without an unsatisfiable generic', () => {
		const isRecordValue = predicateOfShape({ meta: isRecord });
		const isRecordTuple = predicateOfTuple([String, isRecord]);
		const value = [ 'a' ] as string | string[];

		expectTypeOf(isArray).toEqualTypeOf<<T = unknown>(value: unknown) => value is T[]>();
		if (isArray(value)) { expectTypeOf(value).toEqualTypeOf<string[]>() }
		expectTypeOf(isRecordValue).toEqualTypeOf<TypePredicate<{ meta: Record<string, unknown> }>>();
		expectTypeOf(isRecordTuple).toEqualTypeOf<TypePredicate<[string, Record<string, unknown>]>>();
		expect(isArray([])).toBe(true);
		expect(isArray({ length: 0 })).toBe(false);
	});

	it('recognizes real ArrayBuffers across realms without accepting tag or prototype spoofs', () => {
		const spoofedTag = { [Symbol.toStringTag]: 'ArrayBuffer' };
		const spoofedPrototype = Object.create(ArrayBuffer.prototype) as object;

		expect(isArrayBuffer(new ArrayBuffer(8))).toBe(true);
		expect(isArrayBuffer(runInNewContext('new ArrayBuffer(8)'))).toBe(true);
		expect(isArrayBuffer(spoofedTag)).toBe(false);
		expect(isArrayBuffer(spoofedPrototype)).toBe(false);
		expect(isArrayBuffer(new SharedArrayBuffer(8))).toBe(false);
	});

	it('narrows functions to a caller-provided signature', () => {
		const isStringFormatter = isFunction<(value: string) => string>;
		const value: unknown = (input: string) => input.toUpperCase();

		if (isStringFormatter(value)) {
			expect(value('test')).toBe('TEST');
		} else {
			throw new Error('Expected the function predicate to match.');
		}
	});
});

describe('shape predicates', () => {
	const isUser = predicateOfShape({
		name: String,
		age: Number,
		profile: {
			active: isBoolean
		}
	});

	it('narrows required nested fields and permits additional fields', () => {
		const input: unknown = { name: 'Ada', age: 37, profile: { active: true, extra: 1 }, extra: true };

		if (isUser(input)) {
			expectTypeOf(input).toEqualTypeOf<{
				name: string;
				age: number;
				profile: { active: boolean };
			}>();
			expect(input.profile.active).toBe(true);
		} else {
			throw new Error('Expected the user shape to match.');
		}
	});

	it.each([
		[ 'string', isString, 'text', 1 ],
		[ 'number', isNumber, 1, 'text' ],
		[ 'boolean', isBoolean, true, 1 ],
		[ 'bigint', isBigInt, 1n, 1 ],
		[ 'symbol', isSymbol, Symbol('value'), 'value' ],
		[ 'null', isNull, null, undefined ],
		[ 'undefined', isUndefined, undefined, null ],
		[ 'primitive', isPrimitive, false, {} ],
		[ 'function', isFunction, () => {}, {} ]
	])('inlines %s predicates in shape checks', (_name, predicate, matching, nonMatching) => {
		for (const strategy of strategies) {
			const isValue = predicateOfShape({ value: predicate as TypePredicate<unknown> }, strategy);

			expect(isValue({ value: matching })).toBe(true);
			expect(isValue({ value: nonMatching })).toBe(false);
		}
	});

	it('accepts inherited required fields', () => {
		const value: unknown = Object.create({ name: 'Ada', age: 37, profile: { active: true } });

		expect(isUser(value)).toBe(true);
	});

	it('reuses a nested shape definition shared by multiple fields', () => {
		const coordinates = { x: Number, y: Number };
		const isPair = predicateOfShape({ start: coordinates, end: coordinates });

		expect(isPair({ start: { x: 1, y: 2 }, end: { x: 3, y: 4 } })).toBe(true);
		expect(isPair({ start: { x: 1, y: 2 }, end: { x: 3, y: '4' } })).toBe(false);
	});

	it('reads nested and array properties once when validating', () => {
		let nestedReads = 0;
		let arrayReads = 0;
		const isNested = predicateOfShape({ profile: { name: String }, items: [{ name: String }] });
		const value = {
			get profile() {
				nestedReads++;
				return { name: 'Ada' };
			},
			get items() {
				arrayReads++;
				return [{ name: 'Grace' }];
			}
		};

		expect(isNested(value)).toBe(true);
		expect(nestedReads).toBe(1);
		expect(arrayReads).toBe(1);
	});

	it('reads fields once when inlining isPrimitive', () => {
		let flatReads = 0;
		let nestedReads = 0;
		const isFlatValue = predicateOfShape({ value: isPrimitive });
		const isNestedValue = predicateOfShape({ nested: { value: isPrimitive } });
		const flatValue = {
			get value() {
				flatReads++;
				return flatReads === 1 ? {} : 1;
			}
		};
		const nestedValue = {
			get value() {
				nestedReads++;
				return nestedReads === 1 ? {} : 1;
			}
		};

		expect(isFlatValue(flatValue)).toBe(false);
		expect(flatReads).toBe(1);
		expect(isNestedValue({ nested: nestedValue })).toBe(false);
		expect(nestedReads).toBe(1);
	});

	it('reads schema properties once while compiling', () => {
		let reads = 0;
		const schema = {
			get profile() {
				reads++;
				return { active: Boolean };
			}
		};

		predicateOfShape(schema);

		expect(reads).toBe(1);
	});

	it('requires the property to exist even when its predicate accepts undefined', () => {
		const isOptionalValue = predicateOfShape({ value: isUndefined });

		expect(isOptionalValue({})).toBe(false);
		expect(isOptionalValue({ value: undefined })).toBe(true);
	});

	it('models optional fields in flat and nested shapes', () => {
		const isValue = predicateOfShape({
			name: String,
			count: optional(Number),
			profile: optional({ active: Boolean })
		});
		const isNested = predicateOfShape({ inner: { count: optional(Number) } });
		const value: unknown = { name: 'Ada' };

		if (!isValue(value)) { throw new Error('Expected the shape to match.') }
		expectTypeOf(value).toMatchTypeOf<{ name: string, count?: number, profile?: { active: boolean } }>();
		expectTypeOf<{ name: string, count?: number, profile?: { active: boolean } }>().toMatchTypeOf<typeof value>();
		expect(isValue({ name: 'Ada', count: undefined, profile: { active: true } })).toBe(true);
		expect(isValue({ name: 'Ada', count: '1' })).toBe(false);
		expect(isValue({ name: 'Ada', profile: { active: 'yes' } })).toBe(false);
		expect(isValue(Object.assign(Object.create({ count: 2 }), { name: 'Ada' }))).toBe(true);
		expect(isNested({ inner: {} })).toBe(true);
		expect(isNested({ inner: { count: '1' } })).toBe(false);
	});

	it('supports optional array fields', () => {
		const isValue = predicateOfShape({ tags: optional([String]) });

		expect(isValue({})).toBe(true);
		expect(isValue({ tags: ['one', 'two'] })).toBe(true);
		expect(isValue({ tags: ['one', 2] })).toBe(false);
	});

	it('defers optional nested-schema compilation and freezing until its parent compiles', () => {
		const nested = { active: Boolean };
		const invalid = { profile: optional(nested), invalid: 1 };

		expect(() => predicateOfShape(invalid as never)).toThrow('primitive constructor');
		expect(Object.isFrozen(nested)).toBe(false);
		expect(Object.isFrozen(invalid)).toBe(false);

		const isProfile = predicateOfShape({ profile: optional(nested) }, CompilationStrategy.Interpreted);

		expect(isProfile({})).toBe(true);
		expect(isProfile({ profile: { active: true } })).toBe(true);
		expect(isProfile({ profile: { active: 'true' } })).toBe(false);
		expect(Object.isFrozen(nested)).toBe(true);
	});

	it.each([
		[ 'null', null ],
		[ 'primitive', 'Ada' ],
		[ 'array', [] ],
		[ 'missing required field', { age: 37, profile: { active: true } } ],
		[ 'wrong primitive type', { name: 'Ada', age: '37', profile: { active: true } } ],
		[ 'wrong nested field type', { name: 'Ada', age: 37, profile: { active: 'yes' } } ]
	])('rejects %s values', (_label, value) => {
		expect(isUser(value)).toBe(false);
	});

	it('works directly as a filter predicate', () => {
		const isWrittenFile = predicateOfShape({ path: Paths.isRelativePath, size: Number });
		const values: unknown[] = [
			{ path: 'dist/index.js', size: 512, extra: true },
			{ path: 'dist/cli.js', size: 'unknown' },
			'not a file'
		];
		const writtenFiles = values.filter(isWrittenFile);

		expectTypeOf(writtenFiles).toEqualTypeOf<Array<{ path: RelativePath, size: number }>>();
		expect(writtenFiles).toHaveLength(1);
	});

	it('narrows singleton object schemas to arrays and validates every element', () => {
		const isWrittenFileList = predicateOfShape([{ path: Paths.isRelativePath, size: Number }]);
		const input: unknown = [
			{ path: 'dist/index.js', size: 512, extra: true },
			{ path: 'dist/cli.js', size: 128 }
		];

		if (isWrittenFileList(input)) {
			expectTypeOf(input).toEqualTypeOf<Array<{ path: RelativePath, size: number }>>();
			expect(input[0]?.path).toBe('dist/index.js');
		} else {
			throw new Error('Expected the file list shape to match.');
		}

		expect(isWrittenFileList([
			{ path: 'dist/index.js', size: 512 },
			{ path: 'dist/cli.js', size: 'unknown' }
		])).toBe(false);
		expect(isWrittenFileList({ path: 'dist/index.js', size: 512 })).toBe(false);
	});

	it('supports primitive array schemas and nested array fields', () => {
		const isNumberList = predicateOfShape([Number]);
		const isTaggedValue = predicateOfShape({ tags: [String] });
		const isBuildFailure = predicateOfShape({ errors: [{ text: String }] });
		const isNonEmptyStringList = predicateOfShape([
			(value: unknown): value is string => typeof value === 'string' && value.length > 0
		]);

		expectTypeOf(isNumberList).toEqualTypeOf<TypePredicate<number[]>>();
		expectTypeOf(isTaggedValue).toEqualTypeOf<TypePredicate<{ tags: string[] }>>();
		expectTypeOf(isBuildFailure).toEqualTypeOf<TypePredicate<{ errors: { text: string }[] }>>();
		expect(isNumberList([1, 2, Number.NaN])).toBe(true);
		expect(isNumberList([1, '2'])).toBe(false);
		expect(isBuildFailure({ errors: [{ text: 'Build failed' }] })).toBe(true);
		expect(isNonEmptyStringList(['typescript', 'schemas'])).toBe(true);
		expect(isNonEmptyStringList(['typescript', ''])).toBe(false);
		expect(isTaggedValue({ tags: ['typescript', 'schemas'] })).toBe(true);
		expect(isTaggedValue({ tags: ['typescript', 2] })).toBe(false);
		expect(isTaggedValue({ tags: 'typescript' })).toBe(false);
	});

	it('rejects array schemas that do not contain exactly one element', () => {
		expect(() => predicateOfShape([] as never)).toThrow('exactly one element');
		expect(() => predicateOfShape([String, Number] as never)).toThrow('exactly one element');
		expect(() => predicateOfShape({ tags: [] } as never)).toThrow('exactly one element');
		expect(() => predicateOfShape({ tags: [String, Number] } as never)).toThrow('exactly one element');
	});

	it('rejects symbol and non-enumerable schema keys', () => {
		const symbolShape = { [Symbol('field')]: isString };
		const hiddenShape = Object.defineProperty({ name: isString }, 'hidden', { value: isNumber });

		expect(() => predicateOfShape(symbolShape)).toThrow('enumerable string keys');
		expect(() => predicateOfShape(hiddenShape)).toThrow('enumerable string keys');
	});

	it('rejects invalid schema roots and fields', () => {
		expect(() => predicateOfShape(null as never)).toThrow('non-array object or a single-element array schema');
		expect(() => predicateOfShape([] as never)).toThrow('exactly one element');
		expect(() => predicateOfShape({ value: 1 } as never)).toThrow('primitive constructor, predicate, or nested shape');
	});

	it('rejects cyclic schema definitions', () => {
		const cyclic: Record<string, unknown> = {};
		cyclic['self'] = cyclic;

		expect(() => predicateOfShape(cyclic as never)).toThrow('cyclic');
	});

	it('uses the closure fallback when code generation is blocked', async () => {
		vi.resetModules();

		const RealFunction = globalThis.Function;
		globalThis.Function = new Proxy(RealFunction, {
			construct: () => { throw new EvalError('Code generation blocked') },
			apply: () => { throw new EvalError('Code generation blocked') }
		});

		try {
			const fallback = await import('../../src/shared/type-guard');
			const isName = fallback.predicateOfShape({ name: String });
			const isUndefinedValue = fallback.predicateOfShape({ value: isUndefined });
			const isNested = fallback.predicateOfShape({ profile: { active: Boolean } });
			const isOptional = fallback.predicateOfShape({ count: fallback.optional(Number) });
			const isOptionalNested = fallback.predicateOfShape({
				profile: fallback.optional({ active: Boolean }),
				tags: fallback.optional([String])
			});
			const isStringArray = fallback.predicateOfShape([String]);
			const isEntry = fallback.predicateOfTuple([String, isRecord]);

			expect(isName({ name: 'Ada' })).toBe(true);
			expect(isName({ name: 1 })).toBe(false);
			expect(isName(null)).toBe(false);
			expect(isName([])).toBe(false);
			expect(isUndefinedValue({})).toBe(false);
			expect(isUndefinedValue({ value: undefined })).toBe(true);
			expect(isNested({ profile: { active: true } })).toBe(true);
			expect(isNested({ profile: { active: 1 } })).toBe(false);
			expect(isOptional({})).toBe(true);
			expect(isOptional({ count: undefined })).toBe(true);
			expect(isOptional({ count: 1 })).toBe(true);
			expect(isOptional({ count: '1' })).toBe(false);
			expect(isOptionalNested({})).toBe(true);
			expect(isOptionalNested({ profile: { active: true }, tags: ['one'] })).toBe(true);
			expect(isOptionalNested({ profile: { active: 'yes' } })).toBe(false);
			expect(isOptionalNested({ tags: [1] })).toBe(false);
			expect(isStringArray(['Ada', 'Grace'])).toBe(true);
			expect(isStringArray(['Ada', 1])).toBe(false);
			expect(isEntry(['plugin', { enabled: true }])).toBe(true);
			expect(isEntry(['plugin', []])).toBe(false);
			expect(() => fallback.predicateOfShape({ id: Number }, fallback.CompilationStrategy.Generated)).toThrow(EvalError);
			expect(() => fallback.predicateOfTuple([String, Number], fallback.CompilationStrategy.Generated)).toThrow('requires code generation');
		} finally {
			globalThis.Function = RealFunction;
			vi.resetModules();
		}
	});

	it('surfaces unexpected code-generation errors', async () => {
		vi.resetModules();

		const RealFunction = globalThis.Function;
		globalThis.Function = new Proxy(RealFunction, {
			construct: () => { throw new TypeError('Unexpected constructor failure') }
		});

		try {
			await expect(import('../../src/shared/type-guard')).rejects.toThrow('Unexpected constructor failure');
		} finally {
			globalThis.Function = RealFunction;
			vi.resetModules();
		}
	});
});

describe.each(strategies)('%s shape checks', (strategy) => {
	it('validates shape and array schemas shared by several fields', () => {
		const address = { street: String, city: String, zip: optional(String) };
		const tags = [ String ] as const;
		const isOrder = predicateOfShape({ billing: address, shipping: address, history: [ address ], tags, labels: tags }, strategy);
		const valid = { street: 'Main', city: 'Town' };

		expect(isOrder({ billing: valid, shipping: valid, history: [ valid ], tags: [ 'a' ], labels: [] })).toBe(true);
		expect(isOrder({ billing: valid, shipping: { street: 'Main' }, history: [], tags: [], labels: [] })).toBe(false);
		expect(isOrder({ billing: valid, shipping: valid, history: [ valid, { city: 'Town' } ], tags: [], labels: [] })).toBe(false);
		expect(isOrder({ billing: valid, shipping: valid, history: [], tags: [], labels: [ 1 ] })).toBe(false);
	});

	it('validates nested arrays, predicate elements and optional elements', () => {
		const isPositive = (value: unknown): value is number => typeof value === 'number' && value > 0;
		const isMatrix = predicateOfShape([ [ Number ] ], strategy);
		const isPositiveList = predicateOfShape([ isPositive ], strategy);
		const isKeyed = predicateOfShape({ key: Symbol, ids: [ optional(BigInt) ] }, strategy);

		expect(isMatrix([ [ 1, 2 ], [] ])).toBe(true);
		expect(isMatrix([ [ 1 ], [ '2' ] ])).toBe(false);
		expect(isMatrix([ 1 ])).toBe(false);
		expect(isPositiveList([ 1, 2 ])).toBe(true);
		expect(isPositiveList([ 1, 0 ])).toBe(false);
		expect(isPositiveList({ 0: 1, length: 1 })).toBe(false);
		expect(isKeyed({ key: Symbol('key'), ids: [ 1n, undefined, , 2n ] })).toBe(true);
		expect(isKeyed({ key: 'key', ids: [] })).toBe(false);
		expect(isKeyed({ key: Symbol('key'), ids: [ 1 ] })).toBe(false);
	});

	it('reports invalid nested fields, array elements and cycles through arrays', () => {
		const tree: Record<string, unknown> = {};
		tree['children'] = [ tree ];

		expect(() => predicateOfShape({ nested: { value: 1 } } as never, strategy)).toThrow('"nested.value" must be a primitive constructor');
		expect(() => predicateOfShape([ 1 ] as never, strategy)).toThrow('"<root>[]" must be a primitive constructor');
		expect(() => predicateOfShape({ tags: [ 1 ] } as never, strategy)).toThrow('"tags[]" must be a primitive constructor');
		expect(() => predicateOfShape(tree as never, strategy)).toThrow('cyclic');
	});
});

describe('shape compilation', () => {
	it('exposes the supported strategy names and their runtime values', () => {
		expect(CompilationStrategy).toEqual({ Automatic: 'auto', Generated: 'generated', Interpreted: 'interpreted' });
		expectTypeOf<CompilationStrategy>().toEqualTypeOf<'auto' | 'generated' | 'interpreted'>();
	});

	it('caches guards by schema identity and resolved strategy', () => {
		const schema = { name: String, profile: { active: Boolean } };
		const generated = predicateOfShape(schema);
		const interpreted = predicateOfShape(schema, CompilationStrategy.Interpreted);

		expect(predicateOfShape(schema, CompilationStrategy.Generated)).toBe(generated);
		expect(predicateOfShape(schema, CompilationStrategy.Interpreted)).toBe(interpreted);
		expect(predicateOfShape(schema, CompilationStrategy.Automatic)).toBe(generated);
		expect(predicateOfShape(schema)).toBe(generated);
		expect(interpreted).not.toBe(generated);
		expect(predicateOfShape({ name: String, profile: { active: Boolean } })).not.toBe(generated);
		const array = [ String ] as const;
		const isStringArray = predicateOfShape(array, CompilationStrategy.Interpreted);
		expect(predicateOfShape(array)).toBe(isStringArray);
		expect(predicateOfShape(array, CompilationStrategy.Generated)).toBe(isStringArray);
	});

	it('compiles a repeated interpreted schema only once, including array and optional references', () => {
		let reads = 0;
		const shared = { get value() { reads++; return String } };
		const array = [ shared ] as const;
		const isShared = predicateOfShape({ first: shared, second: shared, third: optional(shared), list: array, other: array }, CompilationStrategy.Interpreted);

		expect(reads).toBe(1);
		expect(isShared({ first: { value: 'a' }, second: { value: 'b' }, list: [ { value: 'c' } ], other: [] })).toBe(true);
		expect(isShared({ first: { value: 'a' }, second: { value: 1 }, list: [], other: [] })).toBe(false);
		expect(Object.isFrozen(array)).toBe(true);
	});

	it('generates a repeated shared schema only once per distinct reference', () => {
		const RealFunction = globalThis.Function;
		let generated = 0;
		globalThis.Function = new Proxy(RealFunction, {
			construct: (target, args) => { generated++; return Reflect.construct(target, args) }
		});

		try {
			const shared = { x: Number, y: Number, z: Number };
			const middle = { left: shared, right: shared };
			const isShared = predicateOfShape({ left: middle, right: middle }, CompilationStrategy.Generated);
			const valid = { left: { x: 1, y: 2, z: 3 }, right: { x: 4, y: 5, z: 6 } };

			expect(generated).toBe(3);
			expect(isShared({ left: valid, right: valid })).toBe(true);
			expect(isShared({ left: valid, right: { ...valid, right: { x: 4, y: 5, z: '6' } } })).toBe(false);
		} finally {
			globalThis.Function = RealFunction;
		}
	});

	it('recompiles schemas whose fields are accessors', () => {
		let field: TypePredicate<unknown> = isString;
		const schema = { get value() { return field } };
		const isStringValue = predicateOfShape(schema);
		field = isNumber;
		const isNumberValue = predicateOfShape(schema);

		expect(isNumberValue).not.toBe(isStringValue);
		expect(isStringValue({ value: 'text' })).toBe(true);
		expect(isNumberValue({ value: 1 })).toBe(true);
		expect(isNumberValue({ value: 'text' })).toBe(false);
	});

	it('freezes schemas only after the whole definition compiles', () => {
		const nested = { active: Boolean };
		const tags = [ String ] as const;
		const schema = { nested, tags };
		const invalid = { nested: { active: Boolean }, tags: [ String ], value: 1 };

		predicateOfShape(schema);

		expect(() => predicateOfShape(invalid as never)).toThrow('"value" must be a primitive constructor');
		expect([ schema, nested, tags ].map((value) => Object.isFrozen(value))).toEqual([ true, true, true ]);
		expect([ invalid, invalid.nested, invalid.tags ].map((value) => Object.isFrozen(value))).toEqual([ false, false, false ]);
	});

	it('rejects unknown strategies', () => {
		expect(() => predicateOfShape({ name: String }, 'eval' as never)).toThrow('Compilation strategy must be');
		expect(() => predicateOfShape({ name: String }, { strategy: 'generated' } as never)).toThrow('Compilation strategy must be');
		expect(() => predicateOfShape({ name: String }, null as never)).toThrow('Compilation strategy must be');
	});

	it('never generates code for the interpreted strategy', () => {
		const RealFunction = globalThis.Function;
		globalThis.Function = new Proxy(RealFunction, {
			construct: () => { throw new EvalError('Code generation blocked') },
			apply: () => { throw new EvalError('Code generation blocked') }
		});

		try {
			const isUser = predicateOfShape({ name: String, tags: [ { id: Number } ] }, CompilationStrategy.Interpreted);
			const isOptionalUser = predicateOfShape({ profile: optional({ active: Boolean }) }, CompilationStrategy.Interpreted);
			const isTuple = predicateOfTuple([String, optional({ active: Boolean })], CompilationStrategy.Interpreted);

			expect(isUser({ name: 'Ada', tags: [ { id: 1 } ] })).toBe(true);
			expect(isUser({ name: 'Ada', tags: [ { id: '1' } ] })).toBe(false);
			expect(isOptionalUser({})).toBe(true);
			expect(isOptionalUser({ profile: { active: true } })).toBe(true);
			expect(isOptionalUser({ profile: { active: 'true' } })).toBe(false);
			expect(isTuple([ 'Ada', undefined ])).toBe(true);
			expect(isTuple([ 'Ada', { active: true } ])).toBe(true);
			expect(isTuple([ 'Ada', { active: 'true' } ])).toBe(false);
			expect(() => predicateOfTuple([String, { active: Boolean }], CompilationStrategy.Generated)).toThrow(EvalError);
		} finally {
			globalThis.Function = RealFunction;
		}
	});

	it('validates tuple compilation strategies', () => {
		const isStrategyField = predicateOfTuple([{ strategy: String }], CompilationStrategy.Interpreted);

		expectTypeOf(isStrategyField).toEqualTypeOf<TypePredicate<[{ strategy: string }]>>();
		expect(isStrategyField([{ strategy: 'interpreted' }])).toBe(true);
		expect(isStrategyField([{ strategy: 1 }])).toBe(false);
		expect(() => predicateOfTuple([String], 'eval' as never)).toThrow('Compilation strategy must be');
		expect(() => predicateOfTuple([String], { strategy: 'generated' } as never)).toThrow('Compilation strategy must be');
		expect(() => predicateOfTuple([String], null as never)).toThrow('Compilation strategy must be');
		expect(() => predicateOfTuple([String, { active: Boolean }], CompilationStrategy.Generated)).not.toThrow();
	});
});

describe('tuple predicates', () => {
	const isEntry = predicateOfTuple([String, isRecord]);

	it('defaults to automatic compilation when the strategy is omitted or undefined', () => {
		const isStringTuple = predicateOfTuple([String], undefined);

		expectTypeOf(isStringTuple).toEqualTypeOf<TypePredicate<[string]>>();
		expect(isStringTuple(['x'])).toBe(true);
		expect(isStringTuple(['x', {}])).toBe(false);
		expect(predicateOfShape({ name: String }, undefined)({ name: 'Ada' })).toBe(true);
		expect(predicateOfTuple([String], CompilationStrategy.Automatic)(['x'])).toBe(true);
	});

	it('narrows arrays with exactly matching length and element types', () => {
		const input: unknown = [ 'name', { key: 'value' } ];

		if (isEntry(input)) {
			expectTypeOf(input).toEqualTypeOf<[string, Record<string, unknown>]>();
			expect(input[1]).toEqual({ key: 'value' });
		} else {
			throw new Error('Expected the tuple to match.');
		}
	});

	it.each([
		[ 'a non-array', { 0: 'name', 1: {}, length: 2 } ],
		[ 'a shorter array', [ 'name' ] ],
		[ 'a longer array', [ 'name', {}, {} ] ],
		[ 'a mismatched element', [ 'name', [] ] ]
	])('rejects %s', (_name, value) => {
		expect(isEntry(value)).toBe(false);
	});

	it('supports nested shapes and array schemas as elements', () => {
		const isPoint = predicateOfTuple([{ x: Number }, [String]]);

		expectTypeOf(isPoint).toEqualTypeOf<TypePredicate<[{ x: number }, string[]]>>();
		expect(isPoint([ { x: 1 }, [ 'a', 'b' ] ])).toBe(true);
		expect(isPoint([ { x: '1' }, [ 'a' ] ])).toBe(false);
		expect(isPoint([ { x: 1 }, [ 1 ] ])).toBe(false);
	});

	it('reads each tuple element once', () => {
		const reads = [ 0, 0 ];
		const value = new Array<unknown>(2);
		Object.defineProperties(value, {
			0: { get: () => { reads[0]++; return 'plugin' } },
			1: { get: () => { reads[1]++; return {} } }
		});

		expect(isEntry(value)).toBe(true);
		expect(reads).toEqual([ 1, 1 ]);
	});

	it('accepts undefined for optional elements without relaxing the length', () => {
		const isPair = predicateOfTuple([String, optional(Number)]);

		expectTypeOf(isPair).toEqualTypeOf<TypePredicate<[string, number | undefined]>>();
		expect(isPair([ 'a', undefined ])).toBe(true);
		expect(isPair([ 'a', 1 ])).toBe(true);
		expect(isPair([ 'a' ])).toBe(false);
		expect(isPair([ 'a', '1' ])).toBe(false);
	});

	it('rejects a non-array tuple schema', () => {
		// @ts-expect-error The old variadic API accepted a bare constructor.
		expect(() => predicateOfTuple(String)).toThrow(/array/i);
	});

	it('rejects a proxy reporting a non-numeric tuple length before compiling either strategy', () => {
		const fields = new Proxy([String], { get: (target, key) => key === 'length' ? '1' : Reflect.get(target, key) });

		for (const strategy of strategies) {
			expect(() => predicateOfTuple(fields, strategy)).toThrow('valid array length');
		}
	});

	it('rejects invalid element definitions', () => {
		// @ts-expect-error Invalid element definitions must be rejected at runtime too.
		expect(() => predicateOfTuple([String, 1])).toThrow('Tuple element at index 1');
	});
});
