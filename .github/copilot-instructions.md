# tsbuild - AI Coding Agent Instructions

## One-Screen Rules
- Prioritize correctness, clarity, and performance; choose the simplest solution that works.
- Linux/POSIX only: Windows is not supported. Developers on Windows must use WSL and run tooling inside the Linux environment.
- Strict ESM only (no CommonJS).
- Cycle; Change/implement, check for type errors or linting errors, test. Repeat until done.
- No `any`, no unnecessary line wrapping, preserve existing formatting.
- Use branded types and JSDoc on exported APIs.
- Ask clarifying questions until requirements/constraints are unambiguous.
- Do not commit unless explicitly instructed.
- When using the terminal, NEVER prefix the cd command when you are already in the correct directory.

## Project Snapshot
- `tsbuild` = TypeScript type-check + `.d.ts` emit, esbuild bundling, TC39 standard decorators only (legacy `experimentalDecorators`/`emitDecoratorMetadata` are rejected with a `ConfigurationError`).
- Runtime/tooling: Node >=24.11.1 (engines; CI tests 24/26), pnpm 12+, TypeScript >=7.1 native API (`typescript/sync`, `typescript/ast`, `typescript/fs`, `typescript/path`); compiler state lives in disposable API snapshots (`using`/`DisposableStack`).
- Build pipeline: type-check -> transpile -> declaration bundle.
- Public API: `src/index.ts` (`TypeScriptProject`, `BuildOutputStyle`, option types). Importing the package has no process-level side effects; library callers call `close()` / use `await using`.

## Source Layout (enforced by `tests/architecture.test.ts`)
- Layers, low to high: `shared` < `logging` < `runtime` < `decorators` < {`dts`, `plugins`, `watch`} < `project` < {`index`, `cli`}. Imports point down only; `dts`/`plugins`/`watch` do not import each other; no static import cycles.
- Types live in a per-layer `types.ts`; there are no `@types` folders or global ambient types (only `src/globals.d.ts`).
- Static-only utility classes are intentional: `Files`, `Paths`, `Json`, `Logger`, `TextFormat`.

## Core Architecture
- `TypeScriptProject`: build orchestrator; decorators `@closeOnExit`, `@logPerformance` (per-build state in `src/decorators/build-context.ts`); full type-check and emit for each non-watch build, with compiler snapshots reused by watch rebuilds.
- `FileManager` (`src/dts/file-manager.ts`): in-memory `.d.ts` store + write callback; declaration pre-processing.
- DTS bundler (`src/dts/`): TypeScript AST + `magic-string` (not Rollup/ESTree), dependency graph + topo sort, import/export stripping (`import-export-stripper.ts`, `import-helpers.ts`), identifier collision handling, per-instance resolution cache, `collectIdentifiers` WeakMap cache; `tree-shaker.ts` prunes unreachable declarations/imports after bundling.
- Report styles (`src/logging/report/`): one strategy per `outputStyle`; the `reportStyles` registry, `buildOutputStyles` and `schema.json` enum must stay in sync (tested). Snapshots in `tests/logging/__snapshots__/report-styles.test.ts.snap` are characterization tests: never update with `-u`.
- Plugins (`src/plugins/`):
  - `external-modules.ts`: bare specifiers external by default; `noExternal` forces bundling.
  - `output.ts`: applies `0o755` to shebang entry outputs.
  - `resolve-plugin.ts`: loads user plugins from config references (default export = factory or Plugin).
  - `iife.ts`: secondary IIFE build from in-memory ESM outputs.

## Behavioral Invariants
- `FileManager` reuses pre-processed declarations in memory across watch rebuilds.
- Watch rebuilds clear/repopulate `buildDependencies` before error checks (prevents leaks on failures).
- `processDeclarations()` and `transpile()` run in parallel and are independent.
- esbuild plugin registration order is significant.
- `compilerOptionOverrides` in `src/project/compiler-options.ts` are intentional and high-risk to change.
- Without an explicit `rootDir`, configuration sets it to the common directory of non-declaration root files (TS7 makes TS5011 a hard error).
- TS 7.1 snapshot programs neither read nor write `.tsbuildinfo`; do not use the internal `createBuildOrchestrator` until TypeScript exposes public persisted build state.

## Config, CLI, Errors
- Config source: `tsbuild` in `tsconfig.json`, validated by `schema.json`.
- Defaults/features: `clean: true`; `env` supports `${process.env.VAR}` -> `import.meta.env.*`; platform auto-detected from `lib`.
- CLI parser: kebab-case -> camelCase via `parseArgs`.
- Supported options: `-h/--help`, `-v/--version`, `-w/--watch`, `-p/--project`, `-n/--noEmit`, `-m/--minify`.
- Error formatting: TS via `formatDiagnosticsWithColorAndContext()`, esbuild via `formatMessages()`.
- Never call `process.exit()` directly; use `ProcessManager`. Its handlers are installed only by the CLI (`install()`), never on import.
- Color: ANSI only when stdout is a capable TTY; `NO_COLOR` disables, `FORCE_COLOR` forces (`0`/`false` disables). Tests set `FORCE_COLOR=1` in `vitest.config.ts`.
- Exit behavior: build/type-check 1, bundle 2, config 3, uncaught 99, SIGINT 0 (graceful — deliberate, so package managers don't report a failed lifecycle).

## Testing & Quality Bar
- Test public contracts; only mock external boundaries.
- File-system tests use `memfs`.
- Plugin tests: mock esbuild with `vi.fn()` and test callbacks directly.
- Coverage is ~98% and unenforced; excluded from coverage: `src/**/types.ts`, `src/**/utility-types.ts`, `src/globals.d.ts`, `src/cli.ts`.
- Vitest pool: `forks`.
- Standard verification commands: `pnpm type-check`, `pnpm lint`, `pnpm test`, `pnpm build`.

## TS/Build Conventions
- Enabled TS options include `isolatedDeclarations`, `isolatedModules`, `verbatimModuleSyntax`, `rewriteRelativeImportExtensions`.
- Repo layout: `src/` + mirrored `tests/`. No path aliases; use relative imports.

## Commits (Only When Asked)
- Conventional Commits: `type(scope): lowercase description`.
- Release-impacting: `feat` (minor), `fix`/`perf`/`revert` (patch), and any conventional commit with `!` or a `BREAKING CHANGE:`/`BREAKING-CHANGE:` footer (major).
- `refactor` and all other commit types are included in the changelog but do not independently trigger releases. See `docs/release-process.md`.
- Other allowed: `docs`, `style`, `test`, `build`, `ci`, `chore`.
- Use `!` for breaking changes; keep related changes grouped; commit body uses real newline-separated bullets (no escaped `\n`).