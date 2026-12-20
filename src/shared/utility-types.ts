type Expand<T> = T extends infer U ? { [K in keyof U]: U[K] } : never;
type RemoveIndex<T> = { [K in keyof T as string extends K ? never : number extends K ? never : K]: T[K] };
type KnownKeys<T> = keyof RemoveIndex<T>;
type MarkRequired<T, K extends keyof T> = Expand<T & { [P in K]-?: T[P] }>;
type Modify<T, R extends Partial<Record<keyof T, unknown>>> = Omit<T, keyof R> & R;
type ExpandedModify<T, R extends Partial<Record<keyof T, unknown>>> = Expand<Omit<T, keyof R> & R>;
type Mutable<T> = Expand<{ -readonly [K in keyof T]: T[K] }>;

declare const BrandTag: unique symbol;

interface Branded<Tag> {
	readonly [BrandTag]: Tag;
}

/**
 * Creates a "branded" type with nominal typing.
 * This adds a unique, non-existent property to 'T' to make it
 * incompatible with other types that are structurally the same.
 *
 * @template BaseType - The base type to brand
 * @template Tag - A readable brand identifier
 *
 * @example
 * type Path = Brand<BaseType, 'Path'>;
 *
 * @example Generic brands:
 * type JsonString<T> = Brand<string, T>;
 */
type Brand<BaseType, Tag> = BaseType & Branded<Tag>;

export type { Expand, KnownKeys, MarkRequired, Modify, ExpandedModify, Mutable, Brand };
