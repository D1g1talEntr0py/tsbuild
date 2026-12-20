import { describe, it, expect } from 'vitest';
import { SyntaxKind, type Node } from 'typescript/ast';
import { isExportDeclaration, isImportDeclaration, isVariableStatement } from 'typescript/ast/is';
import { TestHelper } from '../helpers/test-helper';
import { DeclarationProcessor, UnsupportedSyntaxError } from '../../src/dts/declaration-processor';

const parse = (text: string) => {
	using retained = TestHelper.api.createSourceFile('test.d.ts', text);
	return retained.sourceFile;
};

describe('DeclarationProcessor', () => {
	describe('preProcess', () => {
		describe('modifier rewriting', () => {
			it('removes export and adds declare for classes', () => {
				const result = DeclarationProcessor.preProcess(parse('export class MyClass {}'));
				expect(result.code).toContain('declare class MyClass {}');
				expect(result.code).not.toContain('export class');
			});

			it('removes export and adds declare for functions', () => {
				const result = DeclarationProcessor.preProcess(parse('export function myFn(): void;'));
				expect(result.code).toContain('declare function myFn(): void');
				expect(result.code).not.toContain('export function');
			});

			it('removes export and adds declare for enums', () => {
				const result = DeclarationProcessor.preProcess(parse('export enum MyEnum { A, B }'));
				expect(result.code).toContain('declare enum MyEnum');
				expect(result.code).not.toContain('export enum');
			});

			it('handles export default class', () => {
				const result = DeclarationProcessor.preProcess(parse('export default class MyClass {}'));
				expect(result.code).toContain('declare class MyClass {}');
				expect(result.code).toContain('export default MyClass;');
			});

			it('generates name for anonymous default export class', () => {
				const result = DeclarationProcessor.preProcess(parse('export default class {}'));
				expect(result.code).toMatch(/declare class \w+\{\}/);
				expect(result.code).toContain('export default');
			});

			it('generates name for anonymous default export class with extends', () => {
				const result = DeclarationProcessor.preProcess(parse('export class Base {}\nexport default class extends Base {}'));
				expect(result.code).toMatch(/declare class \w+ extends Base \{\}/);
			});

			it('generates name for anonymous default export function', () => {
				const result = DeclarationProcessor.preProcess(parse('export default function() {}'));
				expect(result.code).toMatch(/declare function \w+\(\)/);
				expect(result.code).toContain('export default');
			});

			it('handles let and var variable declarations', () => {
				const result = DeclarationProcessor.preProcess(parse('export let x = 1;\nexport var y = 2;'));
				expect(result.code).toContain('declare let x = 1');
				expect(result.code).toContain('declare var y = 2');
			});

			it('preserves interface declarations', () => {
				const result = DeclarationProcessor.preProcess(parse('export interface MyInterface { prop: string; }'));
				expect(result.code).toContain('interface MyInterface');
				expect(result.code).not.toContain('declare interface');
			});

			it('handles module declarations', () => {
				const result = DeclarationProcessor.preProcess(parse('export module MyModule { export class MyClass {} }'));
				expect(result.code).toContain('declare module MyModule');
				expect(result.code).not.toContain('export module');
			});
		});

		describe('variable splitting', () => {
			it('splits compound variable statements', () => {
				const result = DeclarationProcessor.preProcess(parse('export const a = 1, b = 2, c = 3;'));
				expect(result.code).toContain('declare const a = 1;');
				expect(result.code).toContain('declare const b = 2;');
				expect(result.code).toContain('declare const c = 3;');
			});

			it('handles variable declarations with binding patterns', () => {
				const result = DeclarationProcessor.preProcess(parse('export const { value } = source;'));
				expect(result.code).toContain('declare const { value } = source;');
			});

			it('splits compound variables with a later binding pattern', () => {
				const result = DeclarationProcessor.preProcess(parse('export const first = 1, { second } = source;'));
				expect(result.code).toContain('declare const first = 1;');
				expect(result.code).toContain('const { second } = source;');
			});

			it('splits compound variables without whitespace', () => {
				const result = DeclarationProcessor.preProcess(parse('export const a=1,b=2;'));
				expect(result.code).toContain('declare const a=1;');
				expect(result.code).toContain('declare const b=2;');
			});

			it('keeps multi-declarator variable ranges from swallowing later merged declarations', () => {
				const result = DeclarationProcessor.preProcess(parse('export const a = 1, b = 2;\nexport interface a { value: string; }'));
				expect(result.code.indexOf('declare const a = 1;')).toBeLessThan(result.code.indexOf('interface a'));
				expect(result.code.indexOf('declare const b = 2;')).toBeLessThan(result.code.indexOf('interface a'));
				expect(result.code).toContain('interface a { value: string; }');
			});
		});

		describe('exports', () => {
			it.each([
				'declare const Kind: { readonly VALUE: "value" };\nexport { Kind };\nexport type Kind = typeof Kind[keyof typeof Kind];',
				'export type Kind = typeof Kind[keyof typeof Kind];\ndeclare const Kind: { readonly VALUE: "value" };\nexport { Kind };',
				'export declare const Kind: { readonly VALUE: "value" };\nexport type Kind = typeof Kind[keyof typeof Kind];\nexport { Kind };',
				'declare const Kind: { readonly VALUE: "value" };\nexport { Kind as Kind };\nexport type Kind = typeof Kind[keyof typeof Kind];'
			])('does not duplicate an explicit export of a merged type and value', (source) => {
				const result = DeclarationProcessor.preProcess(parse(source));
				expect(result.code.match(/export \{ Kind(?: as Kind)? \};/g)).toHaveLength(1);
				expect(result.code).toContain('declare const Kind');
				expect(result.code).toContain('type Kind');
			});

			it('preserves both the original and aliased export of an exported declaration', () => {
				const result = DeclarationProcessor.preProcess(parse('export interface Item { value: string; }\nexport { Item as Renamed };'));
				expect(result.code).toContain('export { Item as Renamed };');
				expect(result.code).toContain('export { Item };');
			});

			it('collects exported names into consolidated export statement', () => {
				const result = DeclarationProcessor.preProcess(parse(`
					export class MyClass {}
					export interface MyInterface {}
					export type MyType = string;
				`));
				expect(result.code).toContain('export { MyClass, MyInterface, MyType }');
			});

			it('preserves empty export statements like any other export', () => {
				const result = DeclarationProcessor.preProcess(parse('export {};\nexport class MyClass {}'));
				expect(result.code).toContain('export {};');
				expect(result.code).toContain('export { MyClass };');
			});

			it('preserves the module marker for a global augmentation with no other exports', () => {
				const result = DeclarationProcessor.preProcess(parse('export {};\ndeclare global {\n\tinterface Map<K, V> { foo(): void; }\n}'));
				expect(result.code).toContain('declare global');
				expect(result.code.match(/export\s*{\s*}/g)?.length).toBe(1);
			});

			it('strips type keyword from export type statements', () => {
				const result = DeclarationProcessor.preProcess(parse("export type { Foo } from './foo';"));
				expect(result.code).toContain("export { Foo } from './foo';");
				expect(result.code).not.toContain('export type');
			});

			it('preserves namespace export aliases that are already renamed', () => {
				const result = DeclarationProcessor.preProcess(parse('export namespace MyNS { export { Foo as Bar }; }'));
				expect(result.code).toContain('Foo as Bar');
			});

			it('duplicates namespace exports for renaming', () => {
				const result = DeclarationProcessor.preProcess(parse('export namespace MyNS { export { Foo }; }'));
				expect(result.code).toContain('export { Foo as Foo }');
			});
		});

		describe('imports', () => {
			it('preserves type keyword in import type statements', () => {
				const result = DeclarationProcessor.preProcess(parse("import type { Foo } from './foo';\nimport type Bar from './bar';"));
				expect(result.code).toContain("import type { Foo } from './foo';");
				expect(result.code).toContain("import type Bar from './bar';");
			});

			it('preserves import type with no whitespace', () => {
				const result = DeclarationProcessor.preProcess(parse("import type{Foo}from'./foo';"));
				expect(result.code).toContain("import type{Foo}from'./foo';");
			});

			it('preserves inline type specifiers in imports', () => {
				const result = DeclarationProcessor.preProcess(parse("import { foo, type Bar, baz } from './module';"));
				expect(result.code).toContain("import { foo, type Bar, baz } from './module';");
			});

			it('handles inline import types with no qualifier and reuses generated aliases', () => {
				const result = DeclarationProcessor.preProcess(parse("type __A2_$ = unknown; type A = import('./A2_$').One; type B = import('./A2_$');"));
				expect(result.code.match(/import \* as/g)).toHaveLength(1);
				expect(result.code).toContain('___A2_$');
			});

			it('preserves type-only star and namespace re-exports, which make every binding type-only', () => {
				const result = DeclarationProcessor.preProcess(parse("export type * from './module';\nexport type * as ns from './other';"));
				expect(result.code).toContain("export type * from './module';");
				expect(result.code).toContain("export type * as ns from './other';");
			});

			it('handles star re-exports without an export clause', () => {
				const result = DeclarationProcessor.preProcess(parse("export * from './module';"));
				expect(result.code).toContain("export * from './module';");
			});

			it('handles inline import() types', () => {
				const result = DeclarationProcessor.preProcess(parse("export type MyType = import('./module').SomeType;"));
				expect(result.code).toMatch(/import \* as \w+ from ["']\.\/module["'];/);
				expect(result.code).toMatch(/type MyType = \w+\.SomeType;/);
			});

			it('handles reference directives without a trailing newline', () => {
			const result = DeclarationProcessor.preProcess(parse('/// <reference types="node" />'));
			expect(result.typeReferences.has('node')).toBe(true);
			expect(result.code.trim()).toBe('');
		});

		it('parses and removes triple-slash type references', () => {
				const result = DeclarationProcessor.preProcess(parse('/// <reference types="node" />\nexport class MyClass {}'));
				expect(result.code).not.toContain('/// <reference');
				expect(result.typeReferences.has('node')).toBe(true);
			});
		});

		describe('whitespace handling', () => {
			it('does not eat into next token when removing export at end of line', () => {
				const result = DeclarationProcessor.preProcess(parse('export\nclass MyClass {}'));
				expect(result.code).toContain('declare class MyClass {}');
				expect(result.code).not.toContain('declare lass');
			});

			it('handles export default modifier removal with trailing whitespace', () => {
				const result = DeclarationProcessor.preProcess(parse('export default class Foo {}'));
				expect(result.code).toContain('declare class Foo {}');
				expect(result.code).not.toMatch(/^export default class/m);
			});

			it('handles export modifier with multiple spaces', () => {
				const result = DeclarationProcessor.preProcess(parse('export   function myFn(): void;'));
				expect(result.code).toContain('declare function myFn(): void');
				expect(result.code).not.toMatch(/^export\s+function/m);
			});
		});

		describe('function overloads', () => {
			it('handles adjacent function overload declarations', () => {
				const input = 'export function foo(a: string): string;\nexport function foo(a: number): number;\nexport function foo(a: string | number): string | number;';
				const result = DeclarationProcessor.preProcess(parse(input));
				expect(result.code).toContain('declare function foo(a: string): string;');
				expect(result.code).toContain('declare function foo(a: number): number;');
				expect(result.code).toContain('export { foo }');
			});
		});
	});

	it('rejects inline imports without a string literal module specifier', () => {
		expect(() => DeclarationProcessor.preProcess(parse('type Imported = import(moduleName).Value;'))).toThrow(UnsupportedSyntaxError);
	});

	it('handles a default-exported variable declaration', () => {
		const source = parse('export const value = 1;');
		const statement = source.statements[0];
		if (!isVariableStatement(statement)) { throw new Error('Expected variable declaration') }
		const modifier = statement.modifiers?.[0];
		if (!modifier) { throw new Error('Expected export modifier') }
		Object.defineProperty(modifier, 'kind', { value: SyntaxKind.DefaultKeyword });
		const result = DeclarationProcessor.preProcess(source);
		expect(result.code).toContain('declare const value = 1;');
		expect(result.code).toContain('export default value;');
	});

	it('rejects construction of the static processor class', () => {
		expect(() => Reflect.construct(DeclarationProcessor, [])).toThrow('DeclarationProcessor is a static class and cannot be instantiated.');
	});

	it('does not add declare to an already declared variable statement', () => {
		const result = DeclarationProcessor.preProcess(parse('declare const ready: boolean;'));
		expect(result.code).toContain('declare const ready: boolean;');
		expect(result.code).not.toContain('declare declare');
	});

	it('does not add declare for an abstract modifier when checking modifiers', () => {
		const result = DeclarationProcessor.preProcess(parse('abstract class AbstractThing {}'));
		expect(result.code).toContain('declare abstract class AbstractThing {}');
	});

	it('handles malformed export declarations through AST recovery', () => {
		const source = parse("export * from './module';");
		const statement = source.statements[0];
		if (!isExportDeclaration(statement)) { throw new Error('Expected export declaration') }
		Object.defineProperty(statement, 'isTypeOnly', { value: true });
		Object.defineProperty(statement, 'moduleSpecifier', { value: undefined });
		const result = DeclarationProcessor.preProcess(source);
		expect(result.code).toContain('export *');
	});

	it('skips malformed compound declarations when no separating comma is present', () => {
		const source = parse('export const first = 1;\nexport const second = 2;');
		const [first, second] = source.statements;
		if (!isVariableStatement(first) || !isVariableStatement(second)) { throw new Error('Expected variable declarations') }
		Object.defineProperty(first.declarationList, 'declarations', { value: [ ...first.declarationList.declarations, ...second.declarationList.declarations ] });
		const result = DeclarationProcessor.preProcess(source);
		expect(result.code).toContain('first = 1');
	});

	it('handles a module declaration without a body', () => {
		const result = DeclarationProcessor.preProcess(parse('declare module "ambient";'));
		expect(result.code).toContain('module \"ambient\"');
	});

	it('handles repeated anonymous default declarations', () => {
		const result = DeclarationProcessor.preProcess(parse('export default class {}\nexport default function() {}'));
		expect(result.code.match(/export default export_default;/g)).toHaveLength(1);
	});

	describe('postProcess', () => {
		it('removes empty statements', () => {
			const result = DeclarationProcessor.postProcess(parse(';\nclass MyClass {}\n;'));
			expect(result).toContain('class MyClass {}');
			const emptyStatements = result.match(/^\s*;\s*$/gm) || [];
			expect(emptyStatements).toHaveLength(0);
		});

		it('fixes import paths from .d.ts to .js', () => {
			const result = DeclarationProcessor.postProcess(parse("import { a } from './other.d.ts';\nimport { b } from './another.d.ts';\nexport { a, b };"));
			expect(result).toContain("import { a } from './other.js';");
			expect(result).toContain("import { b } from './another.js';");
		});

		it('covers the .d.tsx replacement selection for typed path metadata', () => {
			const source = parse("import { a } from './component.d.tsx';\nexport { a };");
			const statement = source.statements[0];
			if (!isImportDeclaration(statement)) { throw new Error('Expected import declaration') }
			Object.defineProperty(statement.moduleSpecifier, 'text', {
				value: {
					startsWith: () => true,
					endsWith: (suffix: string) => suffix === '.d.ts' || suffix === '.d.tsx',
					slice: () => './component',
				},
			});
			expect(DeclarationProcessor.postProcess(source)).toContain("from './component.js'");
		});

		it('does not modify package imports', () => {
			const result = DeclarationProcessor.postProcess(parse("import { x } from 'typescript';\nimport { y } from '@types/node';\nexport { x, y };"));
			expect(result).toContain("import { x } from 'typescript';");
			expect(result).toContain("import { y } from '@types/node';");
		});

		it('removes redundant re-exports in namespaces', () => {
			const result = DeclarationProcessor.postProcess(parse('declare namespace NS { export { MyClass as MyClass }; }'));
			expect(result).not.toContain('MyClass as MyClass');
			expect(result).toContain('export { MyClass };');
		});

		it('keeps non-redundant re-exports in namespaces', () => {
			const result = DeclarationProcessor.postProcess(parse('declare namespace NS { export { MyClass as Renamed }; }'));
			expect(result).toContain('MyClass as Renamed');
		});

		it('handles multiple transformations together', () => {
			const source = `
				;
				import { a } from './other.d.ts';
				declare namespace NS {
					export { Foo as Foo };
				}
				export { b } from './another.d.ts';
				export { a, NS };
				;
			`;
			const result = DeclarationProcessor.postProcess(parse(source));
			expect(result).toContain("import { a } from './other.js';");
			expect(result).toContain("export { b } from './another.js';");
			expect(result).not.toContain('Foo as Foo');
			expect(result).toContain('export { Foo };');
			expect(result.match(/^\s*;\s*$/gm) || []).toHaveLength(0);
		});

		it('preserves user-written namespaces', () => {
			const result = DeclarationProcessor.postProcess(parse(`
				export namespace Utils {
					export function isString(value: unknown): value is string;
					export const VERSION: string;
				}
			`));
			expect(result).toContain('namespace Utils');
			expect(result).toContain('isString');
			expect(result).toContain('VERSION');
		});
	});
});

describe('UnsupportedSyntaxError', () => {
	it('includes syntax kind name', () => {
		const sf = parse('export interface MyInterface {}');
		const error = new UnsupportedSyntaxError(sf.statements[0]);
		expect(error.message).toContain('InterfaceDeclaration');
	});

	it('includes node text in error message', () => {
		const sf = parse('export class MyClass {}');
		const error = new UnsupportedSyntaxError(sf.statements[0]);
		expect(error.message).toContain('export class MyClass {}');
	});

	it('falls back for unknown syntax kinds', () => {
		const error = new UnsupportedSyntaxError({ kind: 999999 } as unknown as Node);
		expect(error.message).toContain('Unknown(999999)');
	});

	it('uses custom message when provided', () => {
		const sf = parse('export class MyClass {}');
		const error = new UnsupportedSyntaxError(sf.statements[0], 'Custom error message');
		expect(error.message).toContain('Custom error message');
		expect(error.message).toContain('ClassDeclaration');
	});

	it('truncates long node text', () => {
		const longText = 'export class VeryLongClassName '.repeat(10) + '{}';
		const sf = parse(longText);
		const error = new UnsupportedSyntaxError(sf.statements[0]);
		expect(error.message.length).toBeLessThan(longText.length + 100);
	});

	it('handles nodes without getText method', () => {
		const error = new UnsupportedSyntaxError({ kind: SyntaxKind.ClassDeclaration } as Node);
		expect(error.message).toContain('<no text>');
	});
});
