/** The seven JavaScript primitive types. */
export type Primitive = string | number | boolean | bigint | symbol | null | undefined;

type VoidArgumentFunction = (...args: never[]) => unknown;

// Capture the intrinsic once, but let bundlers discard the lookup with isArrayBuffer.
const arrayBufferByteLengthGetter: (() => number) | undefined = /* @__PURE__ */ (() => Object.getOwnPropertyDescriptor(ArrayBuffer.prototype, 'byteLength')?.get)();

/**
 * Checks whether a value is a string primitive.
 * @param value The value to check.
 * @returns `true` if the value is a string primitive, otherwise `false`.
 */
export function isString(value: unknown): value is string {
	return typeof value === 'string';
}

/**
 * Checks whether a value is a number primitive, including `NaN` and infinities.
 * @param value The value to check.
 * @returns `true` if the value is a number primitive, otherwise `false`.
 */
export function isNumber(value: unknown): value is number {
	return typeof value === 'number';
}

/**
 * Checks whether a value is a boolean primitive.
 * @param value The value to check.
 * @returns `true` if the value is a boolean primitive, otherwise `false`.
 */
export function isBoolean(value: unknown): value is boolean {
	return typeof value === 'boolean';
}

/**
 * Checks whether a value is an array. Elements are not checked, so an explicit `T` is an unchecked assertion.
 * @param value The value to check.
 * @returns `true` if the value is an array, otherwise `false`.
 */
export const isArray: <T = unknown>(value: unknown) => value is T[] = Array.isArray;

/**
 * Checks whether a value is an ArrayBuffer, including buffers from other realms.
 * @param value The value to check.
 * @returns `true` if the value is an ArrayBuffer, otherwise `false`.
 */
export function isArrayBuffer(value: unknown): value is ArrayBuffer {
	if (arrayBufferByteLengthGetter === undefined) { return false }

	try { return Reflect.apply(arrayBufferByteLengthGetter, value, []) !== undefined } catch { return false }
}

/**
 * Checks whether a value is a bigint primitive.
 * @param value The value to check.
 * @returns `true` if the value is a bigint primitive, otherwise `false`.
 */
export function isBigInt(value: unknown): value is bigint {
	return typeof value === 'bigint';
}

/**
 * Checks whether a value is a symbol primitive.
 * @param value The value to check.
 * @returns `true` if the value is a symbol primitive, otherwise `false`.
 */
export function isSymbol(value: unknown): value is symbol {
	return typeof value === 'symbol';
}

/**
 * Checks whether a value is a function. Its call signature cannot be verified at runtime.
 * @param value The value to check.
 * @returns `true` if the value is a function, otherwise `false`.
 */
export function isFunction<T extends VoidArgumentFunction = VoidArgumentFunction>(value: unknown): value is T {
	return typeof value === 'function';
}

/**
 * Checks whether a value is a record with this realm's `Object.prototype` or a null prototype.
 * @param value The value to check.
 * @returns `true` if the value is a record, otherwise `false`.
 */
export function isRecord(value: unknown): value is Record<string, unknown> {
	if (value === null || typeof value !== 'object' || isArray(value)) { return false }

	const prototype = Reflect.getPrototypeOf(value);

	return prototype === Object.prototype || prototype === null;
}

/**
 * Checks whether a value is `null`.
 * @param value The value to check.
 * @returns `true` if the value is `null`, otherwise `false`.
 */
export function isNull(value: unknown): value is null {
	return value === null;
}

/**
 * Checks whether a value is `undefined`.
 * @param value The value to check.
 * @returns `true` if the value is `undefined`, otherwise `false`.
 */
export function isUndefined(value: unknown): value is undefined {
	return value === undefined;
}

/**
 * Checks whether a value is one of the seven JavaScript primitive types.
 * @param value The value to check.
 * @returns `true` if the value is a primitive, otherwise `false`.
 */
export function isPrimitive(value: unknown): value is Primitive {
	return value === null || (typeof value !== 'object' && typeof value !== 'function');
}
