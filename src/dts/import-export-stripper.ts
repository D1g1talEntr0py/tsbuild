import MagicString from 'magic-string';
import { Paths } from '../shared/paths';
import {
	isImportDeclaration,
	isExportDeclaration,
	isNamedExports,
	isNamedImports,
	isNamespaceExport,
	isIdentifier,
	isNamespaceImport,
	isQualifiedName,
	isExportAssignment,
	SyntaxKind
} from 'typescript/ast';
import { moduleSpecifierText, relativeModuleSpecifier, toEntryImport } from './import-helpers';
import type { SourceFile, Node } from 'typescript/ast';
import type { AbsolutePath } from '../shared/types';
import type { IdentifierMap, DeclarationCode, ExternalImport, ExportedName, NamespaceExport, EntryReferences } from './types';

/** Bundler hooks the stripper needs to classify and resolve the module specifiers it encounters. */
export type StripperContext = {
	/** Returns whether a specifier is configured to stay external */
	matchExternal: (specifier: string) => boolean;
	/** Resolves specifiers, relative to a containing file, to declaration paths */
	resolveModules: (specifiers: readonly string[], containingFile: AbsolutePath) => (AbsolutePath | undefined)[];
};

/**
 * Remove import/export statements from code, but preserve external imports
 * Fully AST-based approach using magic-string for efficient code manipulation
 * @param context - Module resolution and external-matching hooks provided by the bundler
 * @param code - Declaration file content
 * @param sourceFile - Parsed source file AST (required to avoid re-parsing)
 * @param identifiers - Pre-computed type and value identifiers (to avoid re-computation)
 * @param bundledImportPaths - Set of resolved file paths that were bundled (to exclude from external imports)
 * @param renameMap - Map of renamed identifiers (name:path -> newName)
 * @param modulePath - Path of current module for looking up renames
 * @param dependencyExports - Export bindings collected from dependencies already processed
 * @param sharedModules - Map of shared module paths to their absolute paths, used for resolving imports
 * @param bundleOutputPath - Output directory for the bundled declarations
 * @param entryReferences - Entry module references containing specifiers, bindings, and reexports
 * @returns Object with processed code, collected external imports, and exported names (separated by type/value)
 */
export function stripImportsExports({ matchExternal, resolveModules }: StripperContext, code: string, sourceFile: SourceFile, identifiers: IdentifierMap, bundledImportPaths: ReadonlySet<string>, renameMap: Map<string, string>, modulePath: AbsolutePath, dependencyExports: ReadonlyMap<AbsolutePath, ReadonlyMap<string, ExportedName>>, sharedModules: ReadonlyMap<AbsolutePath, AbsolutePath>, bundleOutputPath: AbsolutePath, entryReferences: EntryReferences): DeclarationCode {
	const externalImports: ExternalImport[] = [];
	const typeExports: ExportedName[] = [];
	const valueExports: ExportedName[] = [];
	const namespaceExports: NamespaceExport[] = [];
	// Candidate bindings from bundled `export * from` statements, resolved once all explicit exports are known
	const starExports: ExportedName[] = [];
	// Use pre-computed identifiers directly - they're already Sets
	const { types: typeIdentifiers, values: valueIdentifiers } = identifiers;
	// Use MagicString for efficient code manipulation
	const magic = new MagicString(code);
	const moduleRenames = new Map<string, string>();
	const localBindings = new Map<string, string>();
	const exportsMapper = (name: string) => moduleRenames.get(localBindings.get(name) ?? name) ?? localBindings.get(name) ?? name;

	// Apply renaming for identifiers from this module
	for (const name of typeIdentifiers) {
		const renamed = renameMap.get(`${name}:${modulePath}`);

		if (renamed) { moduleRenames.set(name, renamed) }
	}

	for (const name of valueIdentifiers) {
		const renamed = renameMap.get(`${name}:${modulePath}`);

		if (renamed) { moduleRenames.set(name, renamed) }
	}

	for (const [ name, { localName } ] of entryReferences.bindings) {
		if (localName !== name && !typeIdentifiers.has(name) && !valueIdentifiers.has(name)) { moduleRenames.set(name, localName) }
	}

	// Namespace aliases from bundled `import * as Alias` statements.
	// When a namespace import is bundled (inlined), all `Alias.Name` qualified references must be flattened to plain `Name` since the alias is removed.
	const bundledNamespaceAliases = new Set<string>();

	// Process all statements using the source file AST
	for (const statement of sourceFile.statements) {
		if (isImportDeclaration(statement)) {
			const moduleSpecifier = moduleSpecifierText(statement.moduleSpecifier);
			const entrySpecifier = entryReferences.specifiers.get(moduleSpecifier);

			if (entrySpecifier !== undefined) {
				if (statement.importClause === undefined) { externalImports.push({ kind: 'raw', text: `import "${entrySpecifier}";` }) }

				magic.remove(statement.pos, statement.end);

				continue;
			}

			const resolvedPath = resolveModules([ moduleSpecifier ], modulePath)[0];
			const sharedOutputPath = resolvedPath === undefined ? undefined : sharedModules.get(Paths.absolute(resolvedPath));
			const outputSpecifier = sharedOutputPath === undefined ? moduleSpecifier : relativeModuleSpecifier(bundleOutputPath, sharedOutputPath);

			if (outputSpecifier !== moduleSpecifier) {
				magic.overwrite(statement.moduleSpecifier.getStart() + 1, statement.moduleSpecifier.getEnd() - 1, outputSpecifier);
			}

			const resolvedExports = resolvedPath === undefined ? undefined : dependencyExports.get(resolvedPath);
			const importClause = statement.importClause;

			if (resolvedExports && importClause) {
				if (importClause.name) {
					const imported = resolvedExports.get('default');

					if (imported) { localBindings.set(importClause.name.text, imported.localName) }
				}

				if (importClause.namedBindings && isNamedImports(importClause.namedBindings)) {
					for (const { name, propertyName } of importClause.namedBindings.elements) {
						const imported = resolvedExports.get(propertyName?.text ?? name.text);

						if (imported) { localBindings.set(name.text, imported.localName) }
					}
				}
			}

			// Keep as external if:
			// 1. It explicitly matches external patterns, OR
			// 2. It's NOT in the bundled specifiers (meaning it didn't get bundled in module graph)
			// Bundled specifiers are those that were successfully resolved and added to the module graph
			// Keep as external import if it's explicitly external OR wasn't bundled
			if (matchExternal(moduleSpecifier) || !bundledImportPaths.has(moduleSpecifier)) {
				// Extract structured metadata from the AST instead of round-tripping through text+regex
				const importClause = statement.importClause;
				const namedBindings = importClause?.namedBindings;

				if (importClause && !importClause.name && namedBindings && isNamedImports(namedBindings)) {
					// Standard `import { A, B } from 'x'` or `import type { A } from 'x'`
					const names: string[] = [];

					for (const { name, propertyName, isTypeOnly } of namedBindings.elements) {
						const original = propertyName?.text;
						// Inline `type` markers (e.g. `import { type Foo }`) are preserved per-element
						const prefix = isTypeOnly ? 'type ' : '';

						names.push(original ? `${prefix}${original} as ${name.text}` : `${prefix}${name.text}`);
					}

					// Import attributes (e.g. `with { "resolution-mode": "import" }`) change how the specifier resolves, so keep them
					const attributes = statement.attributes === undefined ? undefined : code.substring(statement.attributes.pos, statement.attributes.end).trim();

					externalImports.push({ kind: 'named', specifier: outputSpecifier, isType: importClause?.phaseModifier === SyntaxKind.TypeKeyword, names, attributes });
				} else {
					// Default imports, namespace imports, side-effect imports — keep verbatim
					externalImports.push({ kind: 'raw', text: magic.slice(statement.pos, statement.end).trim() });
				}
			} else if (statement.importClause?.namedBindings && isNamespaceImport(statement.importClause.namedBindings)) {
				// Bundled namespace import: `import * as Alias from './bundled'`
				// Record alias so qualified references (Alias.X) can be flattened to X
				bundledNamespaceAliases.add(statement.importClause.namedBindings.name.text);
			}
			// Otherwise it was bundled - don't keep it as external, it's in the combined code

			// Remove all import statements (internal ones are bundled, external ones are collected above)
			magic.remove(statement.pos, statement.end);
		} else if (isExportDeclaration(statement)) {
			// Export from another module: export { X } from './module'
			if (statement.moduleSpecifier) {
				const exportModuleSpecifier = moduleSpecifierText(statement.moduleSpecifier);
				const entrySpecifier = entryReferences.specifiers.get(exportModuleSpecifier);

				if (entrySpecifier !== undefined) {
					if (entryReferences.isEntryModule) {
						magic.overwrite(statement.moduleSpecifier.getStart() + 1, statement.moduleSpecifier.getEnd() - 1, entrySpecifier);
					} else {
						magic.remove(statement.pos, statement.end);
					}

					continue;
				}

				const resolvedTarget = resolveModules([ exportModuleSpecifier ], modulePath)[0];
				const sharedOutputPath = resolvedTarget === undefined ? undefined : sharedModules.get(Paths.absolute(resolvedTarget));
				const outputSpecifier = sharedOutputPath === undefined ? exportModuleSpecifier : relativeModuleSpecifier(bundleOutputPath, sharedOutputPath);

				if (outputSpecifier !== exportModuleSpecifier) {
					magic.overwrite(statement.moduleSpecifier.getStart() + 1, statement.moduleSpecifier.getEnd() - 1, outputSpecifier);
				}

				const isBundled = bundledImportPaths.has(exportModuleSpecifier);
				const resolvedPath = isBundled ? resolveModules([ exportModuleSpecifier ], modulePath)[0] : undefined;
				const resolvedExports = resolvedPath === undefined ? undefined : dependencyExports.get(resolvedPath);

				if (resolvedExports) {
					const { exportClause } = statement;

					if (exportClause === undefined) {
						// `export * from './module'` re-exports every binding except `default`
						for (const [ exportedName, { localName, isType } ] of resolvedExports) {
							if (exportedName !== 'default') { starExports.push({ localName, exportedName, isType: statement.isTypeOnly || isType }) }
						}
					} else if (isNamespaceExport(exportClause)) {
						// `export * as name from './module'` exposes the whole module object, including `default`
						namespaceExports.push({ exportedName: exportClause.name.text, isType: statement.isTypeOnly, members: Array.from(resolvedExports.values()) });
					} else {
						for (const { name, propertyName, isTypeOnly } of exportClause.elements) {
							const importedName = propertyName?.text ?? name.text;
							const exported = { localName: resolvedExports.get(importedName)?.localName ?? importedName, exportedName: name.text, isType: statement.isTypeOnly || isTypeOnly };

							if (exported.isType) { typeExports.push(exported) } else { valueExports.push(exported) }
						}
					}
				}
				// Keep external or unresolved re-exports verbatim so public APIs are preserved.
				// Only strip re-exports that were actually bundled into the combined output.
				if (isBundled) { magic.remove(statement.pos, statement.end) }

				continue;
			}

			// Standalone export: export { X, Y, Z }, export type { A, B }, or the empty module marker export {}
			if (statement.exportClause && isNamedExports(statement.exportClause)) {
				for (const { name, propertyName } of statement.exportClause.elements) {
					const localName = propertyName?.text ?? name.text;
					const exported = { localName: exportsMapper(localName), exportedName: name.text, isType: statement.isTypeOnly };
					const entryImportMode = entryReferences.bindings.get(localName)?.mode;

					// Categorize as type or value. Values take precedence (classes/enums are both)
					if (valueIdentifiers.has(localName) || localBindings.has(localName) && !statement.isTypeOnly) {
						valueExports.push(exported);
					} else if (typeIdentifiers.has(localName) || localBindings.has(localName) || entryImportMode !== undefined && entryImportMode !== 'value') {
						typeExports.push(exported);
					} else {
						// Unknown, assume value (safer default)
						valueExports.push(exported);
					}
				}

				// Remove the export statement
				magic.remove(statement.pos, statement.end);
			}
		} else if (isExportAssignment(statement)) {
			// Handle export default assignment: export default ...
			if (isIdentifier(statement.expression)) {
				valueExports.push({ localName: exportsMapper(statement.expression.text), exportedName: 'default', isType: false });
			}

			magic.remove(statement.pos, statement.end);
		}
	}

	for (const binding of entryReferences.bindings.values()) { externalImports.push(toEntryImport(binding)) }

	for (const [ exportedName, { localName, mode } ] of entryReferences.reexports) {
		const exported = { localName, exportedName, isType: mode !== 'value' };

		if (exported.isType) { typeExports.push(exported) } else { valueExports.push(exported) }
	}

	// Apply renaming to all identifier occurrences and flatten qualified names from bundled namespaces.
	// Combined into a single AST walk to avoid traversing the tree multiple times.
	// IMPORTANT: Only visit declaration statements, NOT import/export declarations.
	// Import and export declarations are removed via magic.remove() above.
	// Calling magic.overwrite() on an already-removed range reinserts the text.
	for (const [localName, importedName] of localBindings) { moduleRenames.set(localName, exportsMapper(importedName)) }

	const hasRenames = moduleRenames.size > 0;
	const hasBundledAliases = bundledNamespaceAliases.size > 0;

	if (hasRenames || hasBundledAliases) {
		const visit = (node: Node): void => {
			if (hasBundledAliases && isQualifiedName(node) && isIdentifier(node.left) && bundledNamespaceAliases.has(node.left.text)) {
				// Flatten `Alias.Name` → `Name` when the alias was bundled away.
				magic.remove(node.left.getStart(), node.right.getStart());
			} else if (hasRenames && isIdentifier(node)) {
				const renamed = moduleRenames.get(node.text);

				if (renamed) { magic.overwrite(node.getStart(), node.end, renamed) }
			}

			node.forEachChild(visit);
		};

		for (const statement of sourceFile.statements) {
			if (!isImportDeclaration(statement) && !isExportDeclaration(statement) && !isExportAssignment(statement)) { visit(statement) }
		}
	}

	// Value exports take precedence - remove any types that are also values. `isType` is normalized to the bucket so dependents see the binding kind
	const finalValueExports = new Map<string, ExportedName>();
	for (const exported of valueExports) { finalValueExports.set(exported.exportedName, { ...exported, isType: false }) }

	const finalTypeExports = new Map<string, ExportedName>();
	for (const exported of typeExports) {
		if (!finalValueExports.has(exported.exportedName)) { finalTypeExports.set(exported.exportedName, { ...exported, isType: true }) }
	}

	// Star exports never shadow explicit exports, and a name provided by several stars with different bindings is ambiguous and not exported
	const explicitNames = new Set([ ...finalValueExports.keys(), ...finalTypeExports.keys(), ...namespaceExports.map(({ exportedName }) => exportedName) ]);
	for (const [ exportedName, candidates ] of Map.groupBy(starExports, ({ exportedName }) => exportedName)) {
		const [ first ] = candidates as [ ExportedName, ...ExportedName[] ];

		if (explicitNames.has(exportedName) || candidates.some(({ localName }) => localName !== first.localName)) { continue }

		// The same binding reached through several stars stays a value unless every path is type-only
		const exported = { ...first, isType: candidates.every(({ isType }) => isType) };

		if (exported.isType) { finalTypeExports.set(exportedName, exported) } else { finalValueExports.set(exportedName, exported) }
	}

	return { code: magic.toString(), externalImports, typeExports: Array.from(finalTypeExports.values()), valueExports: Array.from(finalValueExports.values()), namespaceExports };
}
