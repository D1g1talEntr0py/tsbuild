import {
	canHaveModifiers,
	isClassDeclaration,
	isEnumDeclaration,
	isExportAssignment,
	isExportDeclaration,
	isExportSpecifier,
	isFunctionDeclaration,
	isIdentifier,
	isImportDeclaration,
	isImportEqualsDeclaration,
	isInterfaceDeclaration,
	isModuleDeclaration,
	isNamedExports,
	isNamedImports,
	isNamespaceImport,
	isPropertyAccessExpression,
	isQualifiedName,
	isTypeAliasDeclaration,
	isVariableStatement,
	ModifierFlags,
	SyntaxKind,
	type ImportDeclaration,
	type Node,
	type SourceFile,
	type Statement
} from 'typescript/ast';
import type { CodeTransformation } from './types';

const referenceDirective = '/// <reference';

/**
 * Gets the top-level names a statement declares, or `undefined` when it declares no bundle-level name
 * (exports, `export =`, `declare global`, `declare module 'x'`, statements with non-identifier names).
 * @param statement The top-level statement
 * @returns The declared names
 */
function declaredNames(statement: Statement): string[] | undefined {
	if (isInterfaceDeclaration(statement) || isTypeAliasDeclaration(statement) || isImportEqualsDeclaration(statement)) { return [ statement.name.text ] }

	if (isClassDeclaration(statement) || isFunctionDeclaration(statement) || isEnumDeclaration(statement)) { return statement.name ? [ statement.name.text ] : undefined }

	if (isModuleDeclaration(statement)) { return isIdentifier(statement.name) && statement.name.text !== 'global' ? [ statement.name.text ] : undefined }

	if (isVariableStatement(statement)) {
		const names: string[] = [];

		for (const { name } of statement.declarationList.declarations) {
			if (!isIdentifier(name)) { return undefined }

			names.push(name.text);
		}

		return names;
	}

	return undefined;
}

/**
 * Collects the top-level names a node refers to. Declaration names and property names are not references,
 * so only the leftmost identifier of a qualified name or property access is counted. Shadowing is ignored,
 * which can only keep declarations that are unused, never drop ones that are used.
 * @param node The node to scan
 * @param references Receives the referenced names
 */
function collectReferences(node: Node, references: Set<string>) {
	if (isIdentifier(node)) {
		references.add(node.text);
	} else if (isExportSpecifier(node)) {
		collectReferences(node.propertyName ?? node.name, references);
	} else if (isQualifiedName(node)) {
		collectReferences(node.left, references);
	} else if (isPropertyAccessExpression(node)) {
		collectReferences(node.expression, references);
	} else {
		const { name } = node as { name?: Node };

		node.forEachChild((child) => {
			if (name === undefined || child.pos !== name.pos || !isIdentifier(child)) { collectReferences(child, references) }
		});
	}
}

/**
 * Finds the start of the range to remove for a statement: its leading comments and newlines are removed with it,
 * except triple-slash reference directives, which belong to the file rather than to the statement.
 * @param statement The statement to remove
 * @param text The full source text
 * @returns The start of the removal range
 */
function removalStart(statement: Statement, text: string) {
	const start = statement.getFullStart();
	const directive = text.lastIndexOf(referenceDirective, statement.getStart());

	if (directive < start) { return start }

	const lineEnd = text.indexOf('\n', directive);

	return lineEnd === -1 || lineEnd >= statement.getStart() ? start : lineEnd + 1;
}

/**
 * Removes the unused bindings of an import. An import with no used binding is removed entirely.
 * @param statement The import declaration
 * @param usedImports The import binding names that are referenced
 * @param text The full source text
 * @returns The edit to apply, or `undefined` when every binding is used
 */
function pruneImport(statement: ImportDeclaration, usedImports: Set<string>, text: string): CodeTransformation | undefined {
	const clause = statement.importClause;

	if (clause === undefined) { return undefined }

	const { name, namedBindings, phaseModifier } = clause;
	const parts: string[] = [];
	let total = 0;
	let kept = 0;

	if (name) {
		total++;

		if (usedImports.has(name.text)) {
			kept++;
			parts.push(name.text);
		}
	}

	if (namedBindings && isNamespaceImport(namedBindings)) {
		total++;

		if (usedImports.has(namedBindings.name.text)) {
			kept++;
			parts.push(`* as ${namedBindings.name.text}`);
		}
	} else if (namedBindings && isNamedImports(namedBindings)) {
		const used = namedBindings.elements.filter(specifier => usedImports.has(specifier.name.text));
		total += namedBindings.elements.length;
		kept += used.length;

		if (used.length > 0) { parts.push(`{ ${used.map(specifier => specifier.getText()).join(', ')} }`) }
	}

	if (kept === 0) { return { start: removalStart(statement, text), end: statement.getEnd() } }

	if (kept === total) { return undefined }

	return { start: clause.getStart(), end: clause.getEnd(), replacement: `${phaseModifier === SyntaxKind.TypeKeyword ? 'type ' : ''}${parts.join(', ')}` };
}

/**
 * Finds the declarations and import bindings of a bundled declaration file that nothing reachable from its exports refers to.
 * Reachability starts at everything that is observable outside the file: exports, `export =`, `declare global`,
 * `declare module` augmentations and side-effect imports. Declarations merged under one name are kept or dropped together.
 * Files that are not modules (no imports or exports) are left alone because all of their declarations are global.
 * @param sourceFile The bundled declaration file
 * @returns The removals and rewrites to apply to the file text
 */
export function findUnusedCode(sourceFile: SourceFile): CodeTransformation[] {
	const { statements } = sourceFile;
	const text = sourceFile.text;
	const isExported = (statement: Statement) => canHaveModifiers(statement) && (statement.modifierFlags & (ModifierFlags.Export | ModifierFlags.Default)) !== 0;

	if (!statements.some(statement => isImportDeclaration(statement) || isExportDeclaration(statement) || isExportAssignment(statement) || isExported(statement))) { return [] }

	const declarations = new Map<string, Statement[]>();
	const imports = new Map<string, ImportDeclaration>();
	const reachable = new Set<Statement>();
	const resolved = new Set<string>();
	const usedImports = new Set<string>();
	const queue: string[] = [];

	const reference = (name: string) => {
		if (!resolved.has(name)) {
			resolved.add(name);
			queue.push(name);
		}
	};

	const scan = (statement: Statement) => {
		if (reachable.has(statement)) { return }

		reachable.add(statement);

		if (isExportDeclaration(statement)) {
			const { exportClause, moduleSpecifier } = statement;

			if (moduleSpecifier === undefined && exportClause && isNamedExports(exportClause)) {
				for (const { propertyName, name } of exportClause.elements) { reference((propertyName ?? name).text) }
			}

			return;
		}

		const references = new Set<string>();
		collectReferences(statement, references);

		for (const name of references) { reference(name) }
	};

	for (const statement of statements) {
		if (isImportDeclaration(statement)) {
			const clause = statement.importClause;

			if (clause === undefined) { continue }

			if (clause.name) { imports.set(clause.name.text, statement) }

			const { namedBindings } = clause;

			if (namedBindings && isNamespaceImport(namedBindings)) {
				imports.set(namedBindings.name.text, statement);
			} else if (namedBindings && isNamedImports(namedBindings)) {
				for (const { name } of namedBindings.elements) { imports.set(name.text, statement) }
			}

			continue;
		}

		const names = declaredNames(statement);

		if (names === undefined) {
			scan(statement);

			continue;
		}

		for (const name of names) {
			const merged = declarations.get(name);

			if (merged === undefined) { declarations.set(name, [ statement ]) } else { merged.push(statement) }
		}

		if (isExported(statement)) { for (const name of names) { reference(name) } }
	}

	for (let name = queue.pop(); name !== undefined; name = queue.pop()) {
		if (imports.has(name)) { usedImports.add(name) }

		for (const statement of declarations.get(name) ?? []) { scan(statement) }
	}

	const edits: CodeTransformation[] = [];

	for (const statement of statements) {
		if (isImportDeclaration(statement)) {
			const edit = pruneImport(statement, usedImports, text);

			if (edit) { edits.push(edit) }
		} else if (declaredNames(statement) !== undefined && !reachable.has(statement)) {
			edits.push({ start: removalStart(statement, text), end: statement.getEnd() });
		}
	}

	return edits;
}
