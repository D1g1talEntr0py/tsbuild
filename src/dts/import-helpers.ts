import { Paths } from '../shared/paths';
import { FileExtension } from '../shared/constants';
import { isImportDeclaration, isExportDeclaration, isNamedExports, isNamespaceImport, SyntaxKind } from 'typescript/ast';
import type { SourceFile, Node, StringLiteral } from 'typescript/ast';
import type { AbsolutePath, RelativePath } from '../shared/types';
import type { ExternalImport, EntryImportBinding, EntryImportMode } from './types';

/**
 * Import/export module specifiers are always string literals in parsed declaration files.
 * @param moduleSpecifier - The module specifier expression node from an import/export declaration
 */
export const moduleSpecifierText = (moduleSpecifier: Node): string => (moduleSpecifier as StringLiteral).text;

/**
 * Computes the relative module specifier from one path to another.
 * Ensures consistent POSIX-style path separators.
 * @param fromPath - The path of the importing module
 * @param toPath - The path of the target module
 */
export function relativeModuleSpecifier(fromPath: AbsolutePath, toPath: AbsolutePath): string {
	// Posix is used to ensure consistent path separators across platforms for module specifiers.
	const specifier = Paths.Posix.relative(Paths.Posix.directoryName(fromPath), toPath);

	return specifier.startsWith('.') ? specifier : `./${specifier}` as RelativePath;
}

/**
 * Merges structured external imports from the same module into single import statements.
 * Pure Map aggregation — no regex, no text parsing.
 *
 * @param imports - Structured external imports collected from all modules
 * @returns Array of merged, deduplicated import statement strings
 */
export function mergeImports(imports: ExternalImport[]): string[] {
	const raw = new Set<string>();
	// Map key: type-only marker, specifier and import attributes, so type-only, value and differently attributed imports stay separate
	const merged = new Map<string, { specifier: string; isType: boolean; names: Set<string>; attributes?: string }>();

	for (const imp of imports) {
		if (imp.kind === 'raw') {
			raw.add(imp.text);
			continue;
		}

		const key = `${imp.isType ? 'type:' : ''}${imp.specifier}${imp.attributes === undefined ? '' : ` ${imp.attributes}`}`;
		let entry = merged.get(key);

		if (entry === undefined) {
			entry = { specifier: imp.specifier, isType: imp.isType, names: new Set(), attributes: imp.attributes };
			merged.set(key, entry);
		}

		for (const name of imp.names) { entry.names.add(name) }
	}

	const result: string[] = [];

	for (const { specifier, isType, names, attributes } of merged.values()) {
		result.push(`${isType ? 'import type' : 'import'} { ${Array.from(names).sort().join(', ')} } from "${specifier}"${attributes === undefined ? '' : ` ${attributes}`};`);
	}

	for (const text of raw) { result.push(text) }

	return result;
}

/**
 * Computes the specifier one entry's declarations use to import another entry's output.
 * @param fromEntryName - Output name of the importing entry
 * @param toEntryName - Output name of the referenced entry
 * @returns A relative `.js` specifier
 */
export function entryOutputSpecifier(fromEntryName: string, toEntryName: string): string {
	const fromDirectory = Paths.Posix.directoryName(`/${fromEntryName}`);
	const specifier = Paths.Posix.relative(fromDirectory, `/${toEntryName}`) + FileExtension.JS;

	return specifier.startsWith('../') ? specifier : `./${specifier}`;
}

/**
 * Collects imports and non-entry re-exports that bind another entry's exports.
 * @param sourceFile - The module's parsed declarations
 * @param specifiers - Source specifiers mapped to bundled entry output specifiers
 * @param isEntryModule - Whether this module is the entry being bundled
 * @returns Import and re-export bindings in statement order
 */
export function collectEntryImportBindings(sourceFile: SourceFile, specifiers: ReadonlyMap<string, string>, isEntryModule: boolean): { imports: EntryImportBinding[]; reexports: EntryImportBinding[] } {
	const imports: EntryImportBinding[] = [];
	const reexports: EntryImportBinding[] = [];

	for (const statement of sourceFile.statements) {
		if (isImportDeclaration(statement)) {
			const specifier = specifiers.get(moduleSpecifierText(statement.moduleSpecifier));
			const importClause = statement.importClause;

			if (specifier === undefined || importClause === undefined) { continue }

			const mode: EntryImportMode = importClause.phaseModifier === SyntaxKind.TypeKeyword ? 'type' : 'value';

			if (importClause.name) { imports.push({ specifier, importedName: 'default', localName: importClause.name.text, mode }) }

			const namedBindings = importClause.namedBindings;

			if (namedBindings && isNamespaceImport(namedBindings)) {
				imports.push({ specifier, importedName: '*', localName: namedBindings.name.text, mode });
			} else if (namedBindings) {
				for (const { name, propertyName, isTypeOnly } of namedBindings.elements) {
					imports.push({ specifier, importedName: propertyName?.text ?? name.text, localName: name.text, mode: isTypeOnly ? 'inline-type' : mode });
				}
			}
		} else if (!isEntryModule && isExportDeclaration(statement) && statement.moduleSpecifier && statement.exportClause && isNamedExports(statement.exportClause)) {
			const specifier = specifiers.get(moduleSpecifierText(statement.moduleSpecifier));

			if (specifier === undefined) { continue }

			for (const { name, propertyName, isTypeOnly } of statement.exportClause.elements) {
				reexports.push({ specifier, importedName: propertyName?.text ?? name.text, localName: name.text, mode: statement.isTypeOnly || isTypeOnly ? 'type' : 'value' });
			}
		}
	}

	return { imports, reexports };
}

/**
 * Converts a binding to another entry's export into a structured import.
 * @param binding - The binding to import
 * @returns The structured import
 */
export function toEntryImport({ specifier, importedName, localName, mode }: EntryImportBinding): ExternalImport {
	if (importedName === '*') { return { kind: 'raw', text: `import ${mode === 'value' ? '' : 'type '}* as ${localName} from "${specifier}";` } }

	const name = importedName === localName ? localName : `${importedName} as ${localName}`;

	return { kind: 'named', specifier, isType: mode === 'type', names: [ mode === 'inline-type' ? `type ${name}` : name ] };
}
