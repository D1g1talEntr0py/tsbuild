/* eslint-disable @typescript-eslint/no-implied-eval, @typescript-eslint/no-unsafe-call */

import { isArray, isBigInt, isBoolean, isFunction, isNull, isNumber, isPrimitive, isString, isSymbol, isUndefined } from './type-predicates';
import type { Expand } from './utility-types';

/** A boolean check that narrows an unknown value to `T`. */
export type TypePredicate<T> = (value: unknown) => value is T;

/** Available compilation strategies for shape and tuple guards. */
export const CompilationStrategy = { auto: 'auto', generated: 'generated', interpreted: 'interpreted' } as const;

/** Selects how a guard is compiled, not how each value is checked. */
export type CompilationStrategy = typeof CompilationStrategy[keyof typeof CompilationStrategy];

/** Compilation options shared by shape and tuple guards. */
export type TypeGuardOptions = {
	/** Defaults to 'auto'. Use 'interpreted' to skip even the code-generation probe. */
	readonly strategy?: CompilationStrategy;
};

/** Describes a predicate's expression and whether its presence is required. */
type PredicateDescriptor = { readonly expression: string, readonly presenceRequired: boolean };

type OptionalField<T> = TypePredicate<T | undefined> & { readonly [optionalField]: ShapeField };

/** A factory function that produces a type predicate from a list of checks. */
type PredicateFactory<T extends TypePredicate<unknown>> = (checks: readonly TypePredicate<unknown>[]) => T;

/** A field may be described by a primitive constructor, a predicate, or another shape. */
export type ShapeField = | StringConstructor | NumberConstructor | BooleanConstructor | BigIntConstructor | SymbolConstructor | TypePredicate<unknown> | readonly [ShapeField] | ShapeDefinition;

/** Properties describing a structural shape. */
export type ShapeDefinition = { readonly [key: string]: ShapeField };

/** A shape definition or a single-element tuple describing an array's elements. */
export type ShapeSchema = ShapeDefinition | readonly [ShapeField];

/** The TypeScript value represented by a shape definition. */
export type ShapeValue<S extends ShapeDefinition> = Expand<
	{ -readonly [K in keyof S as S[K] extends OptionalField<unknown> ? never : K]: ShapeFieldValue<S[K]> } &
	{ -readonly [K in keyof S as S[K] extends OptionalField<unknown> ? K : never]?: ShapeFieldValue<S[K]> }
>;

/** The TypeScript tuple represented by a list of shape fields. */
export type TupleValue<T extends readonly ShapeField[]> = { -readonly [K in keyof T]: ShapeFieldValue<T[K]> };

type ShapeFieldValue<F> =
	F extends readonly [infer E] ? ShapeFieldValue<E>[] :
	F extends StringConstructor ? string :
	F extends NumberConstructor ? number :
	F extends BooleanConstructor ? boolean :
	F extends BigIntConstructor ? bigint :
	F extends SymbolConstructor ? symbol :
	F extends TypePredicate<infer T> ? T :
	F extends ShapeDefinition ? ShapeValue<F> :
	never;

type ShapeSchemaValue<S extends object> =
	S extends readonly [infer E] ? ShapeFieldValue<E>[] :
	S extends ShapeDefinition ? ShapeValue<S> :
	object;

type FieldReader = (record: Record<string, unknown>) => boolean;

type ShapeDefinitionField = {
	readonly key: string;
	readonly value: unknown;
};

type CompiledShapes = {
	generated?: TypePredicate<unknown>;
	interpreted?: TypePredicate<unknown>;
	specialized?: TypePredicate<unknown>;
};

/**
 * Determines whether code generation is available.
 * @remarks This checks whether the JavaScript environment supports dynamic code generation using the `Function` constructor.
 */
const canGenerateCode = (() => {
	try { return new Function('return true')() === true } catch (error) {
		if (error instanceof EvalError) { return false }
		throw error;
	}
})();

/**
 * Validates an explicit strategy without probing code generation for 'auto' or 'interpreted'.
 * @param strategy The requested compilation strategy.
 * @param guard The guard factory to name in diagnostics.
 */
const validateStrategy = (strategy: CompilationStrategy, guard: 'predicateOfShape' | 'predicateOfTuple') => {
	if (strategy !== CompilationStrategy.auto && strategy !== CompilationStrategy.generated && strategy !== CompilationStrategy.interpreted) {
		throw new TypeError(`${guard} strategy must be "auto", "generated", or "interpreted".`);
	}

	if (strategy === CompilationStrategy.generated && !canGenerateCode) {
		throw new EvalError(`${guard} requires code generation for the "generated" strategy.`);
	}
};

/**
 * Resolves the compilation strategy based on availability and the specified strategy.
 * @param strategy The desired compilation strategy.
 * @returns The resolved compilation strategy.
 */
const resolveStrategy = (strategy: CompilationStrategy) => strategy === CompilationStrategy.auto ? (canGenerateCode ? CompilationStrategy.generated : CompilationStrategy.interpreted) : strategy;

/**
 * Attempts to inline a type predicate for a given value.
 * @param predicate The type predicate to inline.
 * @param value The value to check.
 * @returns A predicate descriptor if inlining is possible, otherwise `undefined`.
 */
const inlinePredicate = (predicate: TypePredicate<unknown>, value: string): PredicateDescriptor | undefined => {
	switch (predicate) {
		case isString: return { expression: `typeof ${value} === "string"`, presenceRequired: false };
		case isNumber: return { expression: `typeof ${value} === "number"`, presenceRequired: false };
		case isBoolean: return { expression: `typeof ${value} === "boolean"`, presenceRequired: false };
		case isBigInt: return { expression: `typeof ${value} === "bigint"`, presenceRequired: false };
		case isSymbol: return { expression: `typeof ${value} === "symbol"`, presenceRequired: false };
		case isFunction: return { expression: `typeof ${value} === "function"`, presenceRequired: false };
		case isNull: return { expression: `${value} === null`, presenceRequired: false };
		case isUndefined: return { expression: `${value} === void 0`, presenceRequired: true };
		case isPrimitive: return { expression: `${value} === null || (typeof ${value} !== "object" && typeof ${value} !== "function")`, presenceRequired: true };
		default: return undefined;
	}
};

/**
 * Maps primitive constructors to their predicates and passes existing predicates through unchanged.
 * @param field The field to check.
 * @returns The corresponding predicate, or `undefined` for non-function fields.
 */
const primitivePredicate = (field: unknown): TypePredicate<unknown> | undefined => {
	switch (field) {
		case String: return isString;
		case Number: return isNumber;
		case Boolean: return isBoolean;
		case BigInt: return isBigInt;
		case Symbol: return isSymbol;
		default: return isFunction<TypePredicate<unknown>>(field) ? field : undefined;
	}
};

const optionalField: unique symbol = Symbol('optionalField');
const compiledShapes = new WeakMap<object, CompiledShapes>();

/**
 * Checks whether a field is marked as optional.
 * @param field The field to check.
 * @returns `true` if the field is optional, otherwise `false`.
 */
const isOptionalField = (field: unknown): field is OptionalField<unknown> => (typeof field === 'object' && field !== null || typeof field === 'function') && optionalField in field;

/**
 * Unwraps an optional field to retrieve its underlying schema.
 * @param field The field to unwrap.
 * @returns The underlying field schema if it was marked as optional, otherwise the field itself.
 */
const unwrapOptionalField = (field: unknown) => {
	while (isOptionalField(field)) { field = field[optionalField] }

	return field;
};

/**
 * Marks a shape field as optional, allowing it to be absent or undefined.
 * Object and array schemas are compiled with the containing shape's strategy.
 * @param field The field schema to validate when present.
 * @returns A predicate for the optional field.
 */
export function optional<const F extends ShapeField>(field: F): OptionalField<ShapeFieldValue<F>> {
	let check = primitivePredicate(field);

	/**
	 * Validates the field using the appropriate predicate.
	 * @param value The value to validate.
	 * @returns `true` if the value matches the field schema, otherwise `false`.
	 */
	const validate = (value: unknown): value is ShapeFieldValue<F> => {
		check ??= predicateOfShape(field as ShapeSchema, { strategy: CompilationStrategy.interpreted });

		return check(value);
	};

	return Object.assign((value: unknown): value is ShapeFieldValue<F> | undefined => value === undefined || validate(value), { [optionalField]: field });
}

/**
 * Compiles a field reader function for the given key and predicate.
 * Keep the keyed loads at separate call sites. Predicates that accept undefined values should handle them
 * explicitly as we still need to distinguish a missing required property from an explicit value.
 * @param key The key of the field within the record.
 * @param predicate The predicate used to validate the field's value.
 * @returns A function that reads and validates the field from a record.
 */
const compileField = (key: string, predicate: TypePredicate<unknown>): FieldReader => {
	switch (predicate) {
		case isString: return record => typeof record[key] === 'string';
		case isNumber: return record => typeof record[key] === 'number';
		case isBoolean: return record => typeof record[key] === 'boolean';
		case isBigInt: return record => typeof record[key] === 'bigint';
		case isSymbol: return record => typeof record[key] === 'symbol';
		case isFunction: return record => typeof record[key] === 'function';
		case isNull: return record => record[key] === null;
		case isUndefined: return record => key in record && record[key] === undefined;
		default: return record => key in record && predicate(record[key]);
	}
};

/**
 * Creates a generator for building type predicates dynamically.
 * @returns An object with methods to append predicates and build the final type predicate.
 */
const createGenerator = () => {
	let nextLocal = 0;
	const checks: TypePredicate<unknown>[] = [];
	const expressions: string[] = [];
	const local = () => `v${nextLocal++}`;
	const bind = (check: TypePredicate<unknown>) => `f${checks.push(check) - 1}`;

	// With no key, the value is already a local (array or tuple element).
	const appendPredicate = (predicate: TypePredicate<unknown>, value: string, key?: string, optional = false) => {
		const check = predicate;
		const property = key === undefined ? value : `${value}[${key}]`;
		const operand = key !== undefined && (optional || check === isPrimitive) ? local() : property;
		const inline = inlinePredicate(check, operand);

		if (key !== undefined && !optional && (inline?.presenceRequired ?? true)) { expressions.push(`if (!(${key} in ${value})) return false;`) }

		if (operand !== property) { expressions.push(`const ${operand} = ${property};`) }

		expressions.push(`if (${optional ? `${operand} !== void 0 && ` : ''}!(${inline?.expression ?? `${bind(check)}(${operand})`})) return false;`);
	};

	const build = <T>(): TypePredicate<T> => {
		if (checks.length === 0) { return new Function('value', `"use strict";\n${expressions.join('\n')}\nreturn true;`) as TypePredicate<T> }

		const factory = new Function('checks', [
			'"use strict";',
			...checks.map((_, index) => `const f${index} = checks[${index}];`),
			'return (value) => {',
			...expressions,
			'return true;',
			'};'
		].join('\n')) as PredicateFactory<TypePredicate<T>>;

		return factory(checks);
	};

	return { expressions, local, bind, appendPredicate, build };
};

/**
 * Creates a type predicate for a structural shape or an array of matching values.
 * Additional and inherited object properties are allowed. Nested shapes and single-element array schemas are supported.
 * Successful compilation freezes the supplied schema and all nested schema objects and arrays in place.
 * Constructors, predicates and validated values are not frozen. Guards are cached by schema identity and resolved strategy
 * unless a schema field is an accessor or an array element is inherited.
 * Inlined type checks that reject undefined and nested shapes read properties directly, including on proxies.
 * @param definition Fields described by primitive constructors, predicates, nested shapes, or one-element arrays.
 * @param options Use 'auto' (default), require 'generated', or avoid code generation with 'interpreted'.
 * @throws {TypeError} If the schema is invalid or the strategy is unknown.
 * @throws {EvalError} If 'generated' is requested but the runtime blocks code generation.
 * @returns A reusable predicate that narrows matching values to the inferred schema.
 */
export function predicateOfShape<const S extends ShapeSchema>(definition: S, options?: TypeGuardOptions): TypePredicate<ShapeSchemaValue<S>>;
export function predicateOfShape(definition: object, { strategy = CompilationStrategy.auto }: TypeGuardOptions = {}): TypePredicate<unknown> {
	if (definition === null || typeof definition !== 'object') { throw new TypeError('A shape definition must be a non-array object or a single-element array schema.') }

	validateStrategy(strategy, 'predicateOfShape');

	const cached = compiledShapes.get(definition);
	const cachedPredicate = cached !== undefined ? (cached.specialized ?? cached[resolveStrategy(strategy)]) : undefined;

	return cachedPredicate ?? compileShape(definition, strategy, cached);
}

/**
 * Compiles a shape definition into a type predicate.
 * @param definition The shape definition object or array schema.
 * @param strategy The compilation strategy to use.
 * @param cached Optional cached compiled shapes.
 * @returns A type predicate for the shape definition.
 */
function compileShape(definition: object, strategy: CompilationStrategy, cached?: CompiledShapes) {
	// Each distinct schema is read once. Defer freezing until the whole guard compiles so a bad sibling or cycle leaves the caller's definitions editable.
	const schemas: object[] = [];
	let cacheable = true;

	/**
	 * Finalizes and caches a type predicate for a shape definition.
	 * @param check The type predicate to finalize and cache.
	 * @param engine The key under which to cache the type predicate.
	 * @returns The finalized type predicate.
	 */
	const finish = (check: TypePredicate<unknown>, engine: keyof CompiledShapes) => {
		for (const schema of schemas) { Object.freeze(schema) }

		if (cacheable) {
			const guards = cached ?? {};
			guards[engine] = check;

			if (cached === undefined) { compiledShapes.set(definition, guards) }
		}

		return check;
	};

	/**
	 * Reads a field from an object and updates the cacheable flag if necessary.
	 * A frozen accessor can still return a different schema on the next call.
	 * @param current The current object containing the field.
	 * @param key The key of the field to read.
	 * @param descriptor The property descriptor of the field.
	 * @returns The value of the field.
	 */
	const readField = (current: object, key: string, descriptor: PropertyDescriptor | undefined): unknown => {
		const field: unknown = Reflect.get(current, key);

		if (descriptor === undefined || !('value' in descriptor) || descriptor.value !== field) { cacheable = false }

		return field;
	};

	/**
	 * Reads an element from an array and updates the cacheable flag if necessary.
	 * @param current The current array containing the element.
	 * @param path The path to the array in the shape hierarchy.
	 * @returns The value of the element.
	 */
	const readElement = (current: readonly unknown[], path: string) => {
		if (current.length !== 1) { throw new TypeError(`Array schema at "${path || '<root>'}" must contain exactly one element.`) }

		schemas.push(current);

		return readField(current, '0', Object.getOwnPropertyDescriptor(current, '0'));
	};

	let rootElement: unknown;
	if (isArray(definition)) {
		rootElement = readElement(definition, '');
		const predicate = primitivePredicate(rootElement);

		if (predicate !== undefined) {
			const check = primitiveArrays.get(predicate);
			if (check !== undefined) { return finish(check, 'specialized') }
		}
	}

	/**
	 * Reads the fields of a shape definition object.
	 * @param current The current object to read fields from.
	 * @param parentPath The path to the current object in the shape hierarchy.
	 * @returns An array of shape definition fields.
	 */
	const readFields = (current: object, parentPath: string) => {
		schemas.push(current);
		const fields: ShapeDefinitionField[] = [];

		for (const key of Reflect.ownKeys(current)) {
			const descriptor = Object.getOwnPropertyDescriptor(current, key);

			if (typeof key !== 'string' || !descriptor?.enumerable) { throw new TypeError(`Shape definition at "${parentPath || '<root>'}" must use enumerable string keys only.`) }

			fields.push({ key, value: readField(current, key, descriptor) });
		}

		return fields;
	};

	// Delay the auto probe until we know a dedicated primitive array loop cannot be used.
	const engine = resolveStrategy(strategy);
	if (engine === CompilationStrategy.interpreted) {
		const typePredicateCache = new WeakMap<object, TypePredicate<unknown>>();
		const active = new Set<object>();

		/**
		 * Compiles a nested shape definition once and reuses it for shared references.
		 * @param current The nested object to compile.
		 * @param parentPath The path to the nested object in the shape hierarchy.
		 * @returns The cached shape predicate.
		 */
		const compileNested = (current: object, parentPath: string) => {
			const cached = typePredicateCache.get(current);

			if (cached !== undefined) { return cached }

			const check = compile(current, parentPath);
			typePredicateCache.set(current, check);

			return check;
		};

		/**
		 * Compiles a field value into a type predicate if possible.
		 * @param field The field value to compile.
		 * @param parentPath The path to the field value in the shape hierarchy.
		 * @returns A type predicate for the field value, or undefined if it cannot be compiled.
		 */
		const compileFieldValue = (field: unknown, parentPath: string): TypePredicate<unknown> | undefined => {
			if (isOptionalField(field)) {
				const check = compileFieldValue(field[optionalField], parentPath);

				return check === undefined ? undefined : (value): value is unknown => value === undefined || check(value);
			}

			return primitivePredicate(field) ?? (field !== null && typeof field === 'object' ? compileNested(field, parentPath) : undefined);
		};

		/**
		 * Compiles a shape definition into a predicate for that schema's value.
		 * @param current The current object to compile.
		 * @param parentPath The path to the current object in the shape hierarchy.
		 * @returns A compiled shape predicate.
		 */
		const compile = (current: object, parentPath: string): TypePredicate<unknown> => {
			if (active.has(current)) { throw new TypeError(`Shape definition at "${parentPath || '<root>'}" is cyclic.`) }

			if (isArray(current)) {
				active.add(current);

				const element = current === definition ? rootElement : readElement(current, parentPath);
				const predicate = primitivePredicate(unwrapOptionalField(element));
				const elementCheck = compileFieldValue(element, `${parentPath}[]`);

				if (elementCheck === undefined) { throw new TypeError(`Shape definition at "${parentPath || '<root>'}[]" must be a primitive constructor, predicate, or nested shape.`) }

				active.delete(current);

				if (predicate !== undefined && !isOptionalField(element)) {
					const arrayCheck = primitiveArrays.get(predicate);
					if (arrayCheck !== undefined) { return arrayCheck }
				}

				return (value): value is unknown[] => {
					if (!isArray(value)) { return false }

					for (let index = 0, length = value.length; index < length; index++) {
						if (!elementCheck(value[index])) { return false }
					}

					return true;
				};
			}

			active.add(current);

			const fields: FieldReader[] = [];

			for (const { key, value } of readFields(current, parentPath)) {
				const path = parentPath === '' ? key : `${parentPath}.${key}`;
				const field = unwrapOptionalField(value);
				const check = primitivePredicate(field);

				if (isOptionalField(value)) {
					const validate = compileFieldValue(value, path);
					if (validate === undefined) { throw new TypeError(`Shape definition at "${path}" must be a primitive constructor, predicate, or nested shape.`) }

					fields.push(record => validate(record[key]));
				} else if (check !== undefined) {
					fields.push(compileField(key, check));
				} else if (field !== null && typeof field === 'object') {
					const nested = compileNested(field, path);

					fields.push(record => nested(record[key]));
				} else {
					throw new TypeError(`Shape definition at "${path}" must be a primitive constructor, predicate, or nested shape.`);
				}
			}

			active.delete(current);

			return (value): value is object => {
				if (value === null || typeof value !== 'object' || isArray(value)) { return false }

				const record = value as Record<string, unknown>;

				for (const field of fields) {
					if (!field(record)) { return false }
				}

				return true;
			};
		};

		return finish(compile(definition, ''), engine);
	}

	/**
	 * Compiles a flat shape definition into a reusable type predicate.
	 * @param fields Fields read once and retained if a nested schema is encountered.
	 * @returns A compiled shape predicate or `undefined` if compilation fails.
	 */
	const compileFlatShape = (fields: readonly ShapeDefinitionField[]) => {
		const { expressions, appendPredicate, build } = createGenerator();
		expressions.push('if (value === null || typeof value !== "object" || Array.isArray(value)) return false;');

		for (const { key, value } of fields) {
			const predicate = primitivePredicate(unwrapOptionalField(value));

			if (predicate === undefined) { return undefined }

			appendPredicate(predicate, 'value', JSON.stringify(key), isOptionalField(value));
		}

		return build<object>();
	};

	const rootFields = isArray(definition) ? undefined : readFields(definition, '');
	const flatCheck = rootFields === undefined ? undefined : compileFlatShape(rootFields);

	if (flatCheck !== undefined) { return finish(flatCheck, engine) }

	const active = new Set<object>();
	const definitionFields = new WeakMap<object, readonly ShapeDefinitionField[]>();
	const generatedChecks = new WeakMap<object, TypePredicate<unknown>>();
	const arrayElements = new WeakMap<object, unknown>();
	const references = new WeakMap<object, number>();

	/**
	 * Collects references to nested shape definitions, detecting cyclic references.
	 * @param current The current object to collect references from.
	 * @param parentPath The path to the current object in the shape hierarchy.
	 */
	const collectReferences = (current: object, parentPath: string) => {
		if (active.has(current)) { throw new TypeError(`Shape definition at "${parentPath || '<root>'}" is cyclic.`) }

		const count = (references.get(current) ?? 0) + 1;
		references.set(current, count);

		if (count > 1) { return }

		active.add(current);

		if (isArray(current)) {
			const element = current === definition ? rootElement : readElement(current, parentPath);

			arrayElements.set(current, element);

			const field = unwrapOptionalField(element);

			if (primitivePredicate(field) === undefined) {
				if (field === null || typeof field !== 'object') { throw new TypeError(`Shape definition at "${parentPath || '<root>'}[]" must be a primitive constructor, predicate, or nested shape.`) }

				collectReferences(field, `${parentPath}[]`);
			}
		} else {
			const fields = current === definition && rootFields !== undefined ? rootFields : readFields(current, parentPath);
			definitionFields.set(current, fields);

			// Recursively collect references for each field in the current object.
			for (const { key, value } of fields) {
				const path = parentPath === '' ? key : `${parentPath}.${key}`;
				const field = unwrapOptionalField(value);

				if (primitivePredicate(field) === undefined) {
					if (field === null || typeof field !== 'object') { throw new TypeError(`Shape definition at "${path}" must be a primitive constructor, predicate, or nested shape.`) }

					collectReferences(field, path);
				}
			}
		}

		active.delete(current);
	};

	collectReferences(definition, '');

	// Inline small, lightly reused leaves only. Expanding shared branches
	// recursively could produce exponentially large generated functions.
	const shouldShare = (schema: object) => {
		const uses = references.get(schema) ?? 0;

		if (uses < 2) { return false }

		const fields = definitionFields.get(schema);

		return uses > 4 || fields === undefined || fields.length > 2 || fields.some(({ value }) => primitivePredicate(unwrapOptionalField(value)) === undefined);
	};

	/**
	 * Compiles a shape definition referenced more than once into a single shared predicate.
	 * @param current The shared object to compile.
	 * @param parentPath The path to the first reference in the shape hierarchy.
	 * @returns The cached shape predicate.
	 */
	const compileShared = (current: object, parentPath: string): TypePredicate<unknown> => {
		const cached = generatedChecks.get(current);

		if (cached !== undefined) { return cached }

		const check = compileGenerated(current, parentPath);
		generatedChecks.set(current, check);

		return check;
	};

	/**
	 * Compiles a generated shape definition into a reusable type predicate.
	 * @param current The current object to compile.
	 * @param parentPath The path to the current object in the shape hierarchy.
	 * @returns A compiled shape predicate.
	 */
	const compileGenerated = <C extends object>(current: C, parentPath: string): TypePredicate<ShapeSchemaValue<C>> => {
		const { expressions, local, bind, appendPredicate, build } = createGenerator();

		/**
		 * Appends a field's checks to the generated predicate, including optional and nested fields.
		 * @param field The schema field to compile.
		 * @param value The expression holding the field value.
		 * @param path The field path used in diagnostics.
		 * @param key The quoted property key, when compiling an object field.
		 */
		function appendField(field: unknown, value: string, path: string, key?: string): void {
			const optional = isOptionalField(field);
			const schemaField = unwrapOptionalField(field);
			const predicate = primitivePredicate(schemaField);

			if (predicate !== undefined) {
				appendPredicate(predicate, value, key, optional);
				return;
			}

			if (schemaField !== null && typeof schemaField === 'object') {
				let fieldValue = value;

				if (key !== undefined) {
					fieldValue = local();
					expressions.push(`const ${fieldValue} = ${value}[${key}];`);
				}

				if (optional) { expressions.push(`if (${fieldValue} !== void 0) {`) }

				if (shouldShare(schemaField)) {
					expressions.push(`if (!${bind(compileShared(schemaField, path))}(${fieldValue})) return false;`);
				} else {
					append(schemaField, fieldValue, path);
				}

				if (optional) { expressions.push('}') }
			}
		};

		/**
		 * Appends the checks for an object or array schema.
		 * @param schema The schema to compile.
		 * @param value The expression holding the schema value.
		 * @param path The schema path used in diagnostics.
		 */
		function append(schema: object, value: string, path: string): void {
			if (isArray(schema)) {
				const item = local();
				const index = local();
				const length = local();

				expressions.push(`if (!Array.isArray(${value})) return false;`);
				expressions.push(`for (let ${index} = 0, ${length} = ${value}.length; ${index} < ${length}; ${index}++) {`);
				expressions.push(`const ${item} = ${value}[${index}];`);

				appendField(arrayElements.get(schema), item, `${path}[]`);

				expressions.push('}');

				return;
			}

			expressions.push(`if (${value} === null || typeof ${value} !== "object" || Array.isArray(${value})) return false;`);

			const fields = definitionFields.get(schema);

			if (fields === undefined) { throw new TypeError(`Missing compiled fields for shape at "${path || '<root>'}".`) }

			for (const { key, value: field } of fields) {
				appendField(field, value, path === '' ? key : `${path}.${key}`, JSON.stringify(key));
			}
		}

		append(current, 'value', parentPath);

		return build<ShapeSchemaValue<C>>();
	};

	return finish(compileGenerated(definition, ''), engine);
}

/**
 * Creates a type predicate for a fixed-length tuple whose elements match the given fields in order.
 * Optional elements may be `undefined` but still count toward the exact tuple length.
 * Object and array elements are compiled and frozen individually by predicateOfShape using the selected strategy.
 * @param elements An array of primitive constructors, predicates, nested shapes, or one-element array schemas.
 * @param options Use 'auto' (default), require 'generated', or avoid code generation with 'interpreted'.
 * @throws {TypeError} If `elements` is not a valid array, a field is invalid, or the strategy is unknown.
 * @throws {EvalError} If 'generated' is requested but the runtime blocks code generation.
 * @returns A reusable predicate that narrows arrays of exactly matching length and element types.
 */
export function predicateOfTuple<const T extends readonly ShapeField[]>(elements: T, { strategy = CompilationStrategy.auto }: TypeGuardOptions = {}): TypePredicate<TupleValue<T>> {
	if (!isArray(elements)) { throw new TypeError('predicateOfTuple elements must be an array.') }

	validateStrategy(strategy, 'predicateOfTuple');

	// A proxy can report a non-numeric length. Only embed a valid array length in generated code.
	const length = elements.length;
	if (!Number.isInteger(length) || length < 0 || length > 0xffff_ffff) { throw new TypeError('predicateOfTuple elements must have a valid array length.') }

	const engine = resolveStrategy(strategy);

	/**
	 * Compiles an individual tuple element into a type predicate.
	 * @param element The tuple element to compile.
	 * @param index The index of the element in the tuple.
	 * @returns A type predicate for the element.
	 */
	const compileElement = (element: ShapeField, index: number): TypePredicate<unknown> => {
		if (isOptionalField(element)) {
			const check = compileElement(element[optionalField], index);
			return (value): value is unknown => value === undefined || check(value);
		}

		const predicate = primitivePredicate(element);
		if (predicate !== undefined) { return predicate }

		if (element !== null && typeof element === 'object') { return predicateOfShape(element, { strategy: engine }) }

		throw new TypeError(`Tuple element at index ${index} must be a primitive constructor, predicate, or nested shape.`);
	};

	if (engine === CompilationStrategy.interpreted) {
		const checks: TypePredicate<unknown>[] = [];

		for (let i = 0; i < length; i++) { checks.push(compileElement(elements[i], i)) }

		return (value: unknown): value is TupleValue<T> => {
			if (!isArray(value) || value.length !== length) { return false }

			for (let index = 0; index < length; index++) {
				if (!checks[index](value[index])) { return false }
			}

			return true;
		};
	}

	const { expressions, local, appendPredicate, build } = createGenerator();
	expressions.push(`if (!Array.isArray(value) || value.length !== ${length}) return false;`);

	for (let i = 0; i < length; i++) {
		const value = local();
		expressions.push(`const ${value} = value[${i}];`);
		appendPredicate(compileElement(elements[i], i), value);
	}

	return build<TupleValue<T>>();
}

// Separate loops keep the element test monomorphic even when a caller uses
// several primitive array schemas. Indexed reads also check sparse slots.
const primitiveArrays = new Map<TypePredicate<unknown>, TypePredicate<unknown[]>>([
	[isString, (value): value is string[] => {
		if (!isArray(value)) { return false }

		for (let i = 0, l = value.length; i < l; i++) {
			if (typeof value[i] !== 'string') { return false }
		}

		return true;
	}],
	[isNumber, (value): value is number[] => {
		if (!isArray(value)) { return false }

		for (let i = 0, l = value.length; i < l; i++) {
			if (typeof value[i] !== 'number') { return false }
		}

		return true;
	}],
	[isBoolean, (value): value is boolean[] => {
		if (!isArray(value)) { return false }

		for (let i = 0, l = value.length; i < l; i++) {
			if (typeof value[i] !== 'boolean') { return false }
		}

		return true;
	}],
	[isBigInt, (value): value is bigint[] => {
		if (!isArray(value)) { return false }

		for (let i = 0, l = value.length; i < l; i++) {
			if (typeof value[i] !== 'bigint') { return false }
		}

		return true;
	}],
	[isSymbol, (value): value is symbol[] => {
		if (!isArray(value)) { return false }

		for (let i = 0, l = value.length; i < l; i++) {
			if (typeof value[i] !== 'symbol') { return false }
		}

		return true;
	}]
]);