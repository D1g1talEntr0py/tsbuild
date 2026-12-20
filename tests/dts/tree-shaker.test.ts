import { describe, it, expect } from 'vitest';
import { TestHelper } from '../helpers/test-helper';
import { findUnusedCode } from '../../src/dts/tree-shaker';

/** Parses the declaration text, applies the tree-shaking edits and returns the resulting text. */
const shake = (text: string) => {
	using retained = TestHelper.api.createSourceFile('test.d.ts', text);
	const edits = findUnusedCode(retained.sourceFile).sort((a, b) => b.start - a.start);

	return edits.reduce((result, { start, end, replacement }) => result.slice(0, start) + (replacement ?? '') + result.slice(end), text);
};

describe('findUnusedCode', () => {
	describe('declarations', () => {
		it('removes declarations that nothing exported refers to', () => {
			const result = shake(`declare const used: Dep;\ninterface Dep { value: Unused2 }\ninterface Unused2 {}\ndeclare function unused(): void;\ntype Unused = string;\nexport { used };`);

			expect(result).toContain('declare const used: Dep;');
			expect(result).toContain('interface Dep');
			expect(result).toContain('interface Unused2');
			expect(result).not.toContain('function unused');
			expect(result).not.toContain('type Unused ');
		});

		it('follows references transitively regardless of declaration order', () => {
			const result = shake(`interface C {}\ninterface B { c: C }\ninterface A { b: B }\ninterface Z {}\nexport type { A };`);

			expect(result).toMatch(/interface C/);
			expect(result).toMatch(/interface B/);
			expect(result).not.toContain('interface Z');
		});

		it('keeps inline exported declarations and what they refer to', () => {
			const result = shake(`interface Dep {}\ninterface Unused {}\nexport declare const value: Dep;`);

			expect(result).toContain('interface Dep');
			expect(result).not.toContain('interface Unused');
		});

		it('keeps every declaration merged under a referenced name', () => {
			const result = shake(`interface Merged { a: 1 }\ninterface Merged { b: 2 }\ndeclare function Merged(): void;\ndeclare namespace Merged { const c: 3 }\ninterface Other {}\nexport { Merged };`);

			expect(result.match(/Merged/g)).toHaveLength(5);
			expect(result).not.toContain('Other');
		});

		it('keeps merged declarations of an inline exported declaration', () => {
			const result = shake(`declare namespace Foo { const bar: 1 }\nexport declare function Foo(): void;`);

			expect(result).toContain('namespace Foo');
		});

		it('uses the local name of renamed exports as the root', () => {
			const result = shake(`interface Local {}\ninterface Unused {}\nexport type { Local as Public };`);

			expect(result).toContain('interface Local');
			expect(result).not.toContain('Unused');
		});

		it('counts only the leftmost identifier of qualified names and property accesses', () => {
			const result = shake(`declare namespace NS { type Inner = string; const x: 1 }\ntype Inner = number;\ndeclare const tuple: [NS.Inner, typeof NS.x];\nexport { tuple };`);

			expect(result).toContain('namespace NS');
			expect(result).not.toContain('type Inner = number');
		});

		it('does not treat member names as references', () => {
			const result = shake(`interface Shape { Unused: string }\ninterface Unused {}\nexport type { Shape };`);

			expect(result).toContain('interface Shape');
			expect(result).not.toContain('interface Unused');
		});

		it('counts computed property names as references', () => {
			const result = shake(`declare const key: unique symbol;\ninterface Shape { [key]: string }\nexport type { Shape };`);

			expect(result).toContain('declare const key');
		});

		it('keeps declarations referenced by namespace re-exports', () => {
			const result = shake(`declare class Inner {}\ndeclare class Unused {}\ndeclare namespace NS { export { Inner }; export { Inner as Alias }; }\nexport { NS };`);

			expect(result).toContain('class Inner');
			expect(result).not.toContain('class Unused');
		});

		it('keeps declarations referenced by import equals and heritage clauses', () => {
			const result = shake(`declare namespace Base { class Core {} }\ndeclare class Unused {}\ndeclare namespace NS { import Core = Base.Core; class Child extends Core {} }\nexport { NS };`);

			expect(result).toContain('namespace Base');
			expect(result).not.toContain('class Unused');
		});

		it('removes variable statements only when no declarator is reachable', () => {
			const result = shake(`declare const a: 1, b: 2;\ndeclare const c: 3, d: 4;\nexport { a };`);

			expect(result).toContain('declare const a: 1, b: 2;');
			expect(result).not.toContain('declare const c');
		});

		it('keeps a variable statement once when several of its declarators are referenced', () => {
			expect(shake(`declare const a: 1, b: 2;\nexport { a, b };`)).toBe(`declare const a: 1, b: 2;\nexport { a, b };`);
		});

		it('removes a statement whose leading comment mentions a reference directive on the same line', () => {
			expect(shake(`/* /// <reference types="x" */ declare function unused(): void;`.concat(`\nexport {};`))).not.toContain('unused');
		});

		it('removes the leading comment of a removed declaration', () => {
			const result = shake(`/** Unused docs */\ndeclare function unused(): void;\n/** Used docs */\ndeclare function used(): void;\nexport { used };`);

			expect(result).not.toContain('Unused docs');
			expect(result).toContain('Used docs');
		});

		it('keeps triple-slash references when the first statement is removed', () => {
			const result = shake(`/// <reference types="node" />\n/// <reference path="./other.d.ts" />\ndeclare function unused(): void;\ndeclare function used(): void;\nexport { used };`);

			expect(result).toContain('/// <reference types="node" />');
			expect(result).toContain('/// <reference path="./other.d.ts" />');
			expect(result).not.toContain('unused');
		});
	});

	describe('roots that are always kept', () => {
		it('keeps export assignments and their references', () => {
			const result = shake(`declare const value: Dep;\ninterface Dep {}\ninterface Unused {}\nexport = value;`);

			expect(result).toContain('interface Dep');
			expect(result).not.toContain('interface Unused');
		});

		it('keeps default exports and their references', () => {
			const result = shake(`declare class Foo {}\ninterface Unused {}\nexport default Foo;`);

			expect(result).toContain('class Foo');
			expect(result).not.toContain('interface Unused');
		});

		it('keeps re-exports from other modules', () => {
			const result = shake(`interface Unused {}\nexport { a } from './a';\nexport * from './b';\nexport * as ns from './c';`);

			expect(result).toContain(`export { a } from './a';`);
			expect(result).toContain(`export * from './b';`);
			expect(result).toContain(`export * as ns from './c';`);
			expect(result).not.toContain('interface Unused');
		});

		it('keeps global augmentations and module augmentations with what they refer to', () => {
			const result = shake(`interface Extra {}\ninterface Other {}\ninterface Unused {}\ndeclare global { interface Window { extra: Extra } }\ndeclare module 'lib' { interface Options { other: Other } }\nexport {};`);

			expect(result).toContain('interface Extra');
			expect(result).toContain('interface Other');
			expect(result).not.toContain('interface Unused');
		});

		it('keeps namespace exports of the global scope', () => {
			const result = shake(`declare const lib: 1;\nexport as namespace Lib;\nexport { lib };`);

			expect(result).toContain('export as namespace Lib;');
		});

		it('leaves files that are not modules alone', () => {
			expect(shake(`declare function global(): void;\ninterface Global {}`)).toBe(`declare function global(): void;\ninterface Global {}`);
		});
	});

	describe('imports', () => {
		it('removes imports that nothing refers to', () => {
			const result = shake(`import { a } from 'a';\nimport b from 'b';\nimport * as c from 'c';\nimport type { d } from 'd';\nexport declare const value: string;`);

			expect(result.trim()).toBe('export declare const value: string;');
		});

		it('keeps side-effect imports', () => {
			expect(shake(`import 'polyfill';\nexport declare const value: string;`)).toContain(`import 'polyfill';`);
		});

		it('keeps fully used imports untouched', () => {
			const text = `import def, { a, type B } from 'x';\nexport declare const value: [typeof def, typeof a, B];`;

			expect(shake(text)).toBe(text);
		});

		it('prunes unused named specifiers and keeps the aliasing of used ones', () => {
			const result = shake(`import { a as renamed, b, type C } from 'x';\nexport declare const value: [typeof renamed, C];`);

			expect(result).toContain(`import { a as renamed, type C } from 'x';`);
		});

		it('prunes unused default and namespace bindings independently', () => {
			expect(shake(`import def, { a } from 'x';\nexport declare const value: typeof a;`)).toContain(`import { a } from 'x';`);
			expect(shake(`import def, { a } from 'x';\nexport declare const value: typeof def;`)).toContain(`import def from 'x';`);
			expect(shake(`import def, * as ns from 'x';\nexport declare const value: typeof ns;`)).toContain(`import * as ns from 'x';`);
		});

		it('keeps the type modifier of partially used type-only imports', () => {
			const result = shake(`import type def, { A } from 'x';\nexport declare const value: A;`);

			expect(result).toContain(`import type { A } from 'x';`);
		});

		it('keeps import attributes when pruning specifiers', () => {
			const result = shake(`import { A, B } from 'x' with { "resolution-mode": "import" };\nexport declare const value: A;`);

			expect(result).toContain(`import { A } from 'x' with { "resolution-mode": "import" };`);
		});

		it('keeps imports used only by reachable declarations', () => {
			const result = shake(`import { Used, Unused } from 'x';\ninterface Reachable { used: Used }\ninterface Dead { unused: Unused }\nexport type { Reachable };`);

			expect(result).toContain(`import { Used } from 'x';`);
			expect(result).not.toContain('Dead');
			expect(result).not.toContain('Unused');
		});

		it('keeps imports re-exported by name', () => {
			const result = shake(`import { A } from 'x';\nexport type { A };`);

			expect(result).toContain(`import { A } from 'x';`);
		});
	});
});
