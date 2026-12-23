# tsbuild

[![npm version](https://img.shields.io/npm/v/@d1g1tal/tsbuild?color=blue)](https://www.npmjs.com/package/@d1g1tal/tsbuild)
[![npm downloads](https://img.shields.io/npm/dm/@d1g1tal/tsbuild)](https://www.npmjs.com/package/@d1g1tal/tsbuild)
[![CI](https://img.shields.io/github/actions/workflow/status/D1g1talEntr0py/tsbuild/ci.yml?branch=main&label=CI)](https://github.com/D1g1talEntr0py/tsbuild/actions/workflows/ci.yml)
[![codecov](https://img.shields.io/codecov/c/github/D1g1talEntr0py/tsbuild?branch=main&label=coverage)](https://codecov.io/gh/D1g1talEntr0py/tsbuild)
[![License: MIT](https://img.shields.io/github/license/D1g1talEntr0py/tsbuild)](https://github.com/D1g1talEntr0py/tsbuild/blob/main/LICENSE)
[![Node.js](https://img.shields.io/node/v/@d1g1tal/tsbuild)](https://nodejs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript->=7.1-blue?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)

A TypeScript build tool that combines two tools into one workflow: **TypeScript's type system** for correctness and **esbuild** for speed. Built for modern ESM-only projects on Node.js 24+.

TC39 standard decorators are supported natively — no additional dependencies needed.

> **Note:** This is a personal project I built for my own use and decided to share. It works well for me, but it's not battle-hardened for every setup. If you need something production-proven, [tsup](https://tsup.egoist.dev/) is excellent, or take a look at the newer [tsdown](https://tsdown.dev/) by [void(0)](https://voidzero.dev/).

## Features

- 🚀 **Blazing Fast** - Leverages esbuild for rapid bundling and transpilation
- 🔍 **Full Type Safety** - Uses TypeScript API for comprehensive type checking
- 📦 **Declaration Bundling** - Automatically bundles `.d.ts` files into single entry points
- ⚡ **Fast Watch Rebuilds** - Reuse TypeScript snapshots and pre-processed declarations in memory
- 👁️ **Watch Mode** - File watching with automatic rebuilds on changes
- 🎨 **TC39 Decorators** - Native support for standard decorators, no extra dependencies required
- 🔌 **Plugin System** - Extensible architecture with custom esbuild plugins
- 🎯 **ESM-Only** - Pure ESM project with no CommonJS support by design
- 🧹 **Clean Builds** - Optional output directory cleaning before builds
- 📊 **Performance Metrics** - Built-in performance logging with detailed timing information
- 🔎 **Zero-Config Entry Points** - Auto-infers entry points from `package.json` when none are configured

## Why tsbuild?

Most TypeScript build setups involve a compromise: use `tsc` alone and lose bundling speed, or use esbuild alone and lose accurate type checking and declaration generation. tsbuild aims to give you both by running each tool for what it's actually good at.

The build runs in two phases:

1. **Type Checking** - TypeScript validates types and, if `declaration` is enabled, captures `.d.ts` files into memory (no disk I/O)
2. **Output** - Once type checking completes, two things happen in parallel:
   - esbuild transpiles and bundles the JavaScript
   - If declarations were captured in phase 1, a custom bundler consolidates the `.d.ts` files into final entry points

If `declaration` is not enabled, phase 2 is just the esbuild step.

## Installation

### Global Installation (Recommended for CLI usage)

Installing globally makes the `tsbuild` command available in your terminal across all projects:

```bash
# pnpm
pnpm add -g @d1g1tal/tsbuild

# npm
npm install -g @d1g1tal/tsbuild
```

With a global install, your projects can use `tsbuild` in `package.json` scripts without adding it as a dependency.

### Local Installation (Per-project)

Install as a dev dependency for per-project version pinning (recommended for CI/CD environments):

```bash
# pnpm
pnpm add -D @d1g1tal/tsbuild

# npm
npm install -D @d1g1tal/tsbuild

# yarn
yarn add -D @d1g1tal/tsbuild
```

> **Note:** When installed only as a local dev dependency, the `tsbuild` command is not available directly in your terminal. Use it through `package.json` scripts (e.g., `pnpm build`) or invoke it explicitly with `pnpm exec tsbuild` / `npx tsbuild`.

### Requirements

- **Node.js**: >=24.11.1
- **pnpm**: >=12.0.0 (for development)
- **Operating system**: Linux/POSIX environment. Windows is not supported; use [WSL](https://learn.microsoft.com/en-us/windows/wsl/install) and run tsbuild inside the Linux environment.

## Quick Start

The only thing tsbuild requires in `tsconfig.json` is an `outDir`. Everything else carries over from your existing config.

### Minimal config — no `tsbuild` section needed

```jsonc
{
  "compilerOptions": {
    "outDir": "./dist"
    // ... your existing TypeScript config
  }
}
```

Entry points are inferred from `package.json` automatically, and all dependencies are treated as external by default.

### Bundle a specific package into the output

By default, bare specifiers (e.g. `lodash-es`) are kept as external imports. Use `noExternal` to force a package to be inlined into the bundle:

```jsonc
{
  "compilerOptions": {
    "outDir": "./dist"
    // ... your existing TypeScript config
  },
  "tsbuild": {
    "noExternal": ["evicting-cache"]  // bundle evicting-cache into the output instead of leaving it as an import
  }
}
```

### Preferred `tsconfig.json` setup

```jsonc
{
  "compilerOptions": {
    "outDir": "./dist",
    "declaration": true,
    "isolatedModules": true,       // required — flags constructs esbuild can't safely transpile
    "verbatimModuleSyntax": true,
    "strict": true,
    "target": "ESNext",
    "module": "ESNext",
    "moduleResolution": "Bundler", // recommended for library builds processed by a bundler
    // lib controls platform detection — omitting "DOM" targets Node.js (platform: "node").
    // Add "DOM" to target the browser (platform: "browser").
    "lib": ["ESNext"]             // Node.js library — no DOM APIs
    // "lib": ["ESNext", "DOM"]   // Browser library — includes DOM APIs, sets platform to "browser"
  }
}
```

Then, if tsbuild is installed globally:

```bash
tsbuild
```

Or if installed locally as a dev dependency, add a script to `package.json` and run it:

```json
{ "scripts": { "build": "tsbuild" } }
```

```bash
pnpm build
```

That's it. tsbuild reads your `compilerOptions`, infers entry points from your `package.json`, and builds. See [Configuration Options](#configuration-options) for everything you can customize.

## Usage

### Configuration

#### Your tsconfig.json Does the Heavy Lifting

Because tsbuild uses the TypeScript compiler API directly, it reads your `compilerOptions` automatically. There is no need to re-declare `target`, `module`, `lib`, `strict`, `paths`, `moduleResolution`, or any other TypeScript settings in a separate config — they are already in your `tsconfig.json`, and tsbuild honours them as-is.

When `compilerOptions.target` is omitted, tsbuild defaults to `ESNext`. An `ES2026` target also uses `ESNext` for JavaScript output because esbuild does not yet support `ES2026`.

For JavaScript emission, esbuild's `alwaysStrict` setting follows `compilerOptions.strict`. If `strict` is omitted, tsbuild uses TypeScript 7's strict-by-default behavior; an explicit `strict: false` is preserved.

The `tsbuild` section only covers options that don't belong in `compilerOptions`: bundling behavior, entry points, output formatting, and similar build-specific settings.

This means your type-checker and your build always use the exact same TypeScript configuration — no drift, no duplication.

The only `compilerOptions` setting tsbuild requires:
- **`outDir`** — determines where built files are written

TypeScript 7 requires an explicit `rootDir` whenever `outDir` is set and the sources do not sit directly beside `tsconfig.json`. When `rootDir` is omitted, tsbuild sets it to the common directory of your source files (e.g. `src/`), which preserves the familiar `dist/` layout. Set `rootDir` explicitly to override it.

Declaration generation is **not required**. If `declaration: true` is already set in your `tsconfig.json`, tsbuild will automatically generate and bundle `.d.ts` files. If it's not set, tsbuild skips that step — no changes needed either way.

Everything else carries over automatically.

Add a `tsbuild` property to your `tsconfig.json` with only the options you need to customize:

```jsonc
{
  "$schema": "https://json.schemastore.org/tsbuild.json", // optional, enables editor IntelliSense for tsbuild options
  "compilerOptions": {
    "declaration": true,
    "isolatedModules": true,
    "isolatedDeclarations": true,
    "target": "ESNext",
    "module": "ESNext",
    "lib": [ "ESNext", "DOM" ],
    "outDir": "./dist",
    // ... other TypeScript options
  },
  "tsbuild": {
    "clean": true, // Remove all files from output directory before building (default: true; unsafe paths are rejected)
    "platform": "node", // Will default to "browser" if "DOM" is found in "lib", otherwise "node"
    "entryPoints": { // Optional - tsbuild can infer entry points from package.json if not provided
      "cli": "./src/cli.ts",
      "index": "./src/index.ts"
    },
    "dts": {
      "entryPoints": [ "index" ]  // Only bundle declarations for index
    }
  }
}
```

### CLI Commands

The examples below use the bare `tsbuild` command, which works when tsbuild is installed globally. If it's installed locally as a dev dependency, run these through `package.json` scripts (`pnpm build`, etc.) or prefix with `pnpm exec`/`npx` (e.g., `pnpm exec tsbuild --watch`).

```bash
# Build once
tsbuild

# Minify build output
tsbuild --minify  # or -m

# Build with watch mode
tsbuild --watch  # or -w

# Choose a build report layout
tsbuild --outputStyle detailed

# Type-check only (no bundling)
tsbuild --noEmit  # or -n

# Use custom tsconfig
tsbuild --project ./tsconfig.build.json  # or -p

# Display help
tsbuild --help  # or -h

# Display version
tsbuild --version  # or -v
```

> **Note**: `--watch` and `--minify` are CLI-only runtime options and are not valid in `tsconfig.json`. `--outputStyle` accepts `dashboard`, `pipeline`, `artifacts`, `summary` (default), or `detailed`; it overrides `tsbuild.outputStyle` from `tsconfig.json`. Programmatic callers pass runtime options as the explicit options argument to `TypeScriptProject`. `--noEmit` is only applied when explicitly passed, so `compilerOptions.noEmit` in `tsconfig.json` is still respected by default. `--force`/`-f` and `--clearCache`/`-c` have been removed; non-watch builds always compile.

Color output follows Node's conventions: ANSI colors are emitted only when stdout is a capable terminal (not piped, `TERM` set and not `dumb`). `NO_COLOR` (non-empty) disables them, and `FORCE_COLOR` forces them on (`FORCE_COLOR=0` or `false` disables); `FORCE_COLOR` takes precedence over `NO_COLOR`.

### Exit Codes

| Code | Meaning |
|------|---------|
| `0` | Success (also used when stopping watch mode with <kbd>Ctrl</kbd>+<kbd>C</kbd>, so package managers don't report a failed lifecycle) |
| `1` | Type-check or build failure |
| `2` | Bundling error (e.g. declaration bundling failure) |
| `3` | Configuration error |
| `99` | Uncaught exception |

In watch mode, build failures are reported but do not set a non-zero exit code — the watcher keeps running and rebuilds on the next change.

### Package.json Scripts

```json
{
  "scripts": {
    "build": "tsbuild",
    "build:watch": "tsbuild --watch",
    "type-check": "tsbuild --noEmit"
  }
}
```

## Build and Watch Behavior

Every non-watch build runs a full type-check and, unless `noEmit` is enabled, emits outputs. tsbuild does not keep a cross-process build cache, regardless of the TypeScript `incremental` option. Use `--watch` to keep a compiler snapshot alive across rebuilds; watch mode also reuses unchanged pre-processed declarations in memory.

The CLI enables Node's [module compile cache](https://nodejs.org/api/module.html#module-compile-cache), which stores V8 bytecode for tsbuild and its dependencies (never project inputs or build output) to shorten startup. Set `NODE_DISABLE_COMPILE_CACHE=1` to opt out.

## Configuration Options

tsbuild supports a comprehensive set of options (full schema available in [`schema.json`](./schema.json)):

### Editor IntelliSense for `tsbuild` in `tsconfig.json`

tsbuild publishes a JSON schema at:

- `https://json.schemastore.org/tsbuild.json`

This schema composes the standard `tsconfig` schema and adds documentation/completions for the `tsbuild` property.

SchemaStore currently associates this schema with `tsbuild.json` (not `tsconfig*.json`). That means adding the schema to SchemaStore does **not** automatically enable `tsbuild` IntelliSense in `tsconfig.json` unless you explicitly point your `tsconfig.json` to it.

Recommended setup: add the `$schema` field shown below to each `tsconfig.json` where you want `tsbuild` IntelliSense.

If automatic association is unavailable (offline environments, schema download disabled, non-SchemaStore editors), use a manual fallback:

```jsonc
{
  "$schema": "https://json.schemastore.org/tsbuild.json",
  "compilerOptions": {
    "outDir": "./dist"
  },
  "tsbuild": {
    "clean": true
  }
}
```

If your editor still doesn't pick this up for `tsconfig.json`, add a per-workspace association in VS Code:

```jsonc
{
  "json.schemas": [
    {
      "fileMatch": ["/tsconfig.json", "/tsconfig.*.json"],
      "url": "https://json.schemastore.org/tsbuild.json"
    }
  ]
}
```

### Entry Points

```jsonc
{
  "tsbuild": {
    // Object syntax - recommended for named outputs
    "entryPoints": {
      "cli": "./src/cli.ts",
      "index": "./src/index.ts"
    },

    // Array syntax - auto-names based on file names
    "entryPoints": ["./src/index.ts", "./src/cli.ts"]
  }
}
```

If a directory is provided, every file within it (recursively, excluding `.d.ts` files) is used as an entry point; symbolic links are not followed. Output names preserve the relative directory structure, so `./src/internal/helper.ts` from a `./src` entry is emitted as `internal/helper.js`. This is how `bundle: false` builds (whose default entry point is `./src`) emit a transpiled file for every source module.

When `entryPoints` is omitted entirely, tsbuild automatically infers entry points from `package.json` by reverse-mapping output paths back to their source files. This applies to both bundled and unbundled (`"bundle": false`) builds. Resolution order:

1. **`exports`** - Subpath export map (`import`, `node`, `module`, and `default` conditions are tried in order). Wildcard patterns whose `*` covers the whole file path, such as `"./ciphers/*": "./dist/ciphers/*.js"`, map to every file under the matching source directory (`./src/ciphers`), emitted as `ciphers/<name>.js`
2. **`bin`** - Binary entry points. The command name is independent of the output filename: `"tsbuild": "./dist/cli.js"` emits `dist/cli.js` for the `tsbuild` command. Nested output paths are preserved.
3. **`main`** / **`module`** - Legacy fallback (only used when `exports` and `bin` produce no results)

If nothing can be inferred, bundled builds fall back to `./src/index.ts` and unbundled builds fall back to every file under `./src`.

> **Note:** Auto-inference requires that your `package.json` output paths fall inside the `outDir` declared in `tsconfig.json` and that the corresponding source files exist under `src/`. With `"bundle": false`, esbuild does not follow imports. tsbuild checks emitted JavaScript for relative imports without a matching output and fails the build with guidance to add the imported file to `entryPoints`. Relative non-JavaScript imports (for example `./data.json` or `./styles.css`) are copied from beside the importing source file to the matching location in the output; the build fails if the file does not exist.

### Declaration Bundling

```jsonc
{
  "tsbuild": {
    "dts": {},  // Use defaults (bundle declarations for all entry points)

    // Or configure specific options
    "dts": {
      "entryPoints": ["index", "cli"],  // Names from entryPoints object
      "resolve": false  // true = bundle external types from node_modules
    }
  }
}
```

The `resolve` option controls whether to bundle external types from `node_modules` into your declaration files. When `false` (default for Node.js), external imports remain as import statements. When `true`, the bundler attempts to inline external types. External imports keep their import attributes (e.g. `with { "resolution-mode": "import" }`), and imports of the same module with different attributes are not merged.

Re-exports of bundled modules keep the exports tsc generated. `export * from` re-exports every binding except `default`. Explicit exports take precedence. A name that several star exports bind differently is ambiguous and is left out. `export type *` keeps those bindings type-only. `export * as ns from` becomes a `declare namespace` that includes `default`, and is exported under its original name.

This defaults to:
- `false` for `platform: "node"` (recommended for Node.js projects - keeps external types as imports)
- `true` for `platform: "browser"` and `platform: "neutral"` (bundles everything for standalone distribution)

### External Dependencies

```jsonc
{
  "tsbuild": {
    // Don't bundle these modules (keep as imports)
    "external": ["typescript", "esbuild"],

    // Always bundle these modules (even if in dependencies)
    "noExternal": ["lodash-es"],

    // Bundle strategy: 'bundle' includes deps, 'external' excludes them
    "packages": "external"
  }
}
```

By default, bare specifiers (e.g., `lodash`) are treated as external when `platform: "node"`. Use `noExternal` to force bundling specific packages.

### Other Options

```jsonc
{
  "tsbuild": {
    "platform": "node",          // Target platform: 'node' | 'browser' | 'neutral'
    "clean": true,               // Remove output directory contents before building (default: true)
    "outputStyle": "summary",    // Build report: dashboard | pipeline | artifacts | summary | detailed
    "sourceMap": true,           // Generate source maps (boolean | 'inline' | 'external' | 'both')
    "splitting": true,           // Enable code splitting
    "bundle": true,              // Enable/disable bundling
    "banner": {                  // Inject code at start of files
      "js": "#!/usr/bin/env node"
    },
    "footer": {                  // Inject code at end of files
      "js": "// Copyright 2025"
    },
    "env": {                     // Environment variables (accessible via import.meta.env)
      "API_URL": "https://api.example.com"
    },
    "iife": false,               // Also produce IIFE bundles (boolean | { "globalName": "MyLib" })
    "plugins": []                // esbuild plugins — module specifiers or [specifier, options] tuples
  }
}
```

**Note:** All `compilerOptions` (including `target`, `outDir`, `module`, `strict`, `paths`, etc.) come from `tsconfig.json` and are not duplicated in the `tsbuild` section. `--watch` and `--minify` are runtime-only CLI/programmatic options and are not part of the `tsbuild` config shape. Putting them in `tsconfig.json` produces a configuration error with the matching CLI flag guidance.

`outputStyle` controls the terminal build report and defaults to `"summary"` (design 4). After CLI, API, and tsconfig options are merged, an invalid value produces a warning and uses the default. Choose `"dashboard"` (1), `"pipeline"` (2), `"artifacts"` (3), or `"detailed"` (5) to use another layout. Summary output lists up to five files and notes how many were omitted; builds never wait for input. In watch mode in an interactive terminal, the note becomes a `Press M for more` prompt: press `M` to show the remaining files and repeat the build summary below them; any other key, or the next rebuild, dismisses it. Use `"detailed"` to list every output.

### Environment Variables

Values in `env` are exposed to your code as `import.meta.env.*` at build time. References to `${process.env.VAR}` inside a value are expanded when the build runs, which lets you inject dynamic values (esbuild's `define` only accepts static strings):

```jsonc
{
  "tsbuild": {
    "env": {
      "version": "${process.env.npm_package_version}",  // expanded at build time
      "API_URL": "https://api.example.com"              // static value
    }
  }
}
```

```typescript
console.log(`v${import.meta.env.version}`); // inlined by esbuild
```

### IIFE Output

Set `iife` to produce self-contained IIFE bundles alongside the primary ESM output. The IIFE build reuses the ESM output in memory (no re-transpilation), inlines all dynamic imports, and writes to an `iife/` subdirectory of `outDir`:

```jsonc
{
  "tsbuild": {
    "iife": true                          // exports assigned to globalThis
    // "iife": { "globalName": "MyLib" }  // exports assigned to globalThis.MyLib
  }
}
```

With `globalName`, `export { Foo, Bar }` becomes `globalThis.MyLib = { Foo, Bar }`; without it, exports are merged onto `globalThis` directly. Useful for CDN/`<script>` consumption of a library that is otherwise ESM-only.

### Watch Mode

Watch mode is enabled only with the `--watch` CLI flag. It is not a `tsbuild` configuration option; `tsbuild.watch` in `tsconfig.json` is rejected. Programmatic callers pass `{ watch: true }` in the explicit `CliOptions` argument.

Rebuilds are content-aware: metadata-only churn (e.g. a save that doesn't change bytes) is detected via size/mtime fast paths and content hashing, and skipped without rebuilding.

Watch mode snapshots `tsconfig.json` and `package.json` configuration when it starts. Restart tsbuild after changing either file so compiler options, entry-point inference, and build settings are reloaded.

Watch mode uses Watchr 6 with initial events disabled and waits for watcher startup before reporting that it is watching. Watch targets must exist; startup failures are reported rather than silently watching the current directory. An empty source include list with no local plugin dependencies does not start a watcher.

tsbuild 4 requires TypeScript 7.1 or newer and uses its native compiler API. Use tsbuild 3 for TypeScript 5 and 6 projects.

## Advanced Features

### Isolated Modules

Because tsbuild uses esbuild for transpilation, and esbuild processes each file independently without a full type graph, you should set `isolatedModules: true` in your `tsconfig.json`:

```jsonc
{
  "compilerOptions": {
    "isolatedModules": true
  }
}
```

This tells TypeScript to flag any construct that requires cross-file knowledge to transpile correctly — things like `const enum`, ambient module augmentation, or re-exporting a type without the `type` keyword. Without this, esbuild may encounter one of these patterns and silently emit incorrect code, since it has no way to identify the problem at transpile time.

With `isolatedModules: true`, TypeScript catches these issues during the type-check phase, before esbuild runs, so you get a clear error instead of a subtle runtime bug.

**`verbatimModuleSyntax` implies `isolatedModules`:** If you have `verbatimModuleSyntax: true` in your config, it already enforces all of `isolatedModules` and goes further by requiring `import type` for all type-only imports. If you're using `verbatimModuleSyntax`, adding `isolatedModules` is redundant but harmless.

### TC39 Standard Decorators

Standard decorators work out of the box — just use them in your code. No configuration, no extra packages.

> **Note:** Legacy decorator metadata (`experimentalDecorators` / `emitDecoratorMetadata`) is no longer supported. Migrate to TC39 standard decorators.

```jsonc
{
  "compilerOptions": {
    "target": "ESNext"
    // No experimentalDecorators needed
  }
}
```

### Custom Plugins

Custom esbuild plugins can be declared in `tsconfig.json` or passed programmatically.

**In `tsconfig.json`** — reference a module by bare npm specifier or relative path. The module's default export must be a plugin factory function or an esbuild `Plugin` object. Use the `[specifier, options]` tuple form to pass options to a factory:

```jsonc
{
  "tsbuild": {
    "plugins": [
      "esbuild-plugin-copy",                          // default export used as-is (or called if it's a factory)
      ["./build/my-plugin.ts", { "verbose": true }],  // TypeScript source is loaded directly
    ]
  }
}
```

Local `.ts` and `.tsx` plugins run directly through an isolated
[`@d1g1tal/tsnode`](https://github.com/D1g1talEntr0py/tsnode) scope. They can use
the project's `tsconfig.json` path aliases and non-erasable syntax such as enums,
namespaces, and standard decorators without a separate plugin build. In watch mode,
tsbuild also tracks the local modules imported by the plugin and rebuilds when they
change. Plugin packages and JavaScript plugin files continue to use native ESM imports.

**Programmatically** — pass `Plugin` objects directly. Array entries are always treated as `[specifier, options]` references, not as `Plugin` objects:

```typescript
import { TypeScriptProject } from '@d1g1tal/tsbuild';

const myPlugin = {
  name: 'my-plugin',
  setup(build) {
    // Your plugin logic
  }
};

await using project = new TypeScriptProject(process.cwd(), { tsbuild: { plugins: [myPlugin] } });
await project.build();
```

Importing `@d1g1tal/tsbuild` has no process-level side effects: it never installs signal or exception handlers, so your host process keeps Node's default behavior. Library callers own cleanup: use `await using` (which closes the project when its scope ends, including when the scope throws) or call `await project.close()` in a `finally` block. Keep watch projects alive until watching is no longer needed; leaving an `await using` scope stops the watcher.

Set `compilerOptions.noEmit` in configuration or constructor options to check a project without validating, cleaning or writing build outputs:

```typescript
await using project = await new TypeScriptProject(process.cwd(), { compilerOptions: { noEmit: true } }).build();
```

`build()` takes no arguments and reads `compilerOptions.noEmit` from the resolved configuration. It returns the project for async disposal outside watch mode, or `null` to keep a watch project alive, so the pattern above also works in watch mode. Type-check-only watch rebuilds never run the output phases. Configuration is resolved at construction; create a new project to change emission mode or pick up configuration changes. The CLI applies `--noEmit` through constructor options and calls `build()`, using the resolved configuration.

`build()` is the single entry point for builds and type-checks; replace previous `typeCheck()` calls with `build()` on a project configured with `compilerOptions.noEmit: true`.

`close()` stops watcher scheduling immediately, waits for active builds, then drains esbuild disposal before releasing compiler and in-memory resources. It is idempotent, uses a 5-second default timeout (overridable with `close(timeoutMs)`), and rejects when asynchronous cleanup or synchronous resource disposal fails, or when cleanup exceeds that timeout. A timeout does not cancel I/O or release resources still in use; cleanup continues after the rejection. The CLI awaits it automatically for non-watch builds.

The reported **Build** duration measures `build()`, not end-to-end CLI time. It excludes project construction/configuration and final shutdown. To measure a complete non-watch invocation, time construction, `await project.build()` and `await project.close()` together; whole-process CLI timing additionally includes module loading, process startup and exit.

The `tsbuild` CLI installs the process handlers (`ProcessManager.install()`) before building. With them installed, `SIGINT` (Ctrl+C) calls `close()` on every registered project, waits for asynchronous cleanup to settle, and then exits with code 0; an uncaught exception exits with code 99. The synchronous Node.js `exit` event also calls `close()` as a final fallback, but cannot await asynchronous cleanup.

Plugin registration order is significant — user plugins run after tsbuild's built-in plugins.

### Lifecycle Management

tsbuild includes built-in decorators for resource management:

- `@closeOnExit` - Registers a project so the CLI's process handlers (SIGINT, uncaught exception, exit) close it
- `@logPerformance` - Wraps async methods with performance timing

These are internal and are not part of the public API.

## Architecture

### Core Components

**TypeScriptProject** (`src/project/type-script-project.ts`) - Central orchestrator that manages the build lifecycle
**FileManager** (`src/dts/file-manager.ts`) - In-memory `.d.ts` storage with declaration pre-processing
**ProcessManager** (`src/runtime/process-manager.ts`) - Global cleanup coordinator for graceful shutdowns; the CLI installs its handlers

See [docs/architecture.md](docs/architecture.md) for the layer layout and ownership of each module.

### Plugin System

**External Modules Plugin** - Pattern-based external dependency resolution
**Output Plugin** - Handles file writing and executable permissions (shebangs get 0o755)

### DTS Bundling System

The declaration bundling system (`src/dts/declaration-bundler.ts`) is a custom implementation that:

1. **Module Graph Building** - Traverses import/export statements to build dependency graph using TypeScript's module resolution
2. **Dependency Sorting** - Topologically sorts modules to ensure correct declaration order
3. **Code Combination** - Strips imports/exports while preserving external references
4. **Pre/Post Processing** (`declaration-processor.ts`) - Cleans up directives, splits declarations, fixes modifiers, normalizes exports
5. **Tree-Shaking** (`tree-shaker.ts`) - Removes declarations and imports that are not reachable from the entry point's exports, so published `.d.ts` files contain only the public surface
6. **Shared Modules** - A module used by several entry points is emitted once: an entry point stays in its own `.d.ts` and other entries import from it, while any other shared module is written at its mirrored source path (e.g. `src/shared/types.ts` → `dist/shared/types.d.ts`)

This custom bundler works entirely with in-memory declaration files, avoiding the overhead of duplicate TypeScript Program creation with some other bundlers.

When a circular dependency is detected between declaration files, tsbuild emits a warning with the full cycle path (e.g., `a.d.ts -> b.d.ts -> a.d.ts`) and continues rather than failing silently or crashing.

## Performance

tsbuild is designed for speed:

- **Watch rebuilds** - Reuse compiler snapshots and unchanged pre-processed declarations in memory
- **In-memory declarations** - No intermediate disk I/O for `.d.ts` files
- **Parallel processing** - Declaration bundling and transpilation run in parallel after type checking completes
- **Full non-watch builds** - Always type-check and emit, ensuring outputs reflect current inputs
- **Native compiler** - Type-checking runs on the TypeScript 7 native compiler

Typical build times for the tsbuild project itself:
- Full build: ~200ms
- Type-check only (cold): ~100-150ms

## Acknowledgments

tsbuild was inspired by and borrows concepts from several excellent projects:

### [tsup](https://tsup.egoist.dev/) by [@egoist](https://github.com/egoist)
tsbuild's overall architecture, API design, and configuration approach are heavily influenced by tsup. The external module resolution strategy, entry point handling, and plugin system take direct inspiration from tsup's battle-tested design. If you need a production-ready build tool, use tsup.

### [rollup-plugin-dts](https://github.com/Swatinem/rollup-plugin-dts) by [Arpad Borsos](https://github.com/Swatinem)
The TypeScript declaration bundling system was originally inspired by rollup-plugin-dts's approach to handling complex TypeScript declarations. The current custom implementation builds a dependency graph and combines modules without Rollup, optimizing for in-memory operations and avoiding duplicate TypeScript Program creation.

### Other Dependencies
- **[esbuild](https://esbuild.github.io/)** - The incredibly fast JavaScript bundler that powers tsbuild's transpilation
- **[TypeScript](https://www.typescriptlang.org/)** - Type checking, declaration generation, and module resolution
- **[magic-string](https://github.com/Rich-Harris/magic-string)** - Efficient source code transformation with sourcemap support
- **[watchr](https://github.com/D1g1talEntr0py/watchr)** - File watching for watch mode

## Limitations

- **ESM Only** - No CommonJS support by design
- **Node.js 24.11.1+** - Requires a modern Node.js version
- **Windows** - Watch mode is not supported on Windows because the `@d1g1tal/watchr` dependency supports Linux and macOS only. Use [WSL](https://learn.microsoft.com/en-us/windows/wsl/install) and run tsbuild inside the Linux environment.
- **Personal project** - Works well for my use cases, but hasn't been tested across every environment or edge case
- **Config plugins need a default export** - Plugins referenced in `tsconfig.json` must be modules whose default export is a plugin factory or esbuild `Plugin` object; anything else requires the programmatic API

## Comparison with Other Tools

| Feature | tsbuild | tsup | tsdown | tsc |
|---------|---------|------|--------|-----|
| Type Checking | ✅ Full | ✅ Full | ⚠️ Via DTS only | ✅ Full |
| Bundling | ✅ esbuild | ✅ esbuild | ✅ Rolldown | ❌ N/A |
| Declaration Bundling | ✅ Custom Bundler | ✅ rollup-plugin-dts¹ | ✅ rolldown-plugin-dts | ❌ N/A |
| TC39 Decorators | ✅ Native | ✅ Native | ✅ Native | ✅ Native |
| Legacy Decorator Metadata | ❌ Removed | ✅ SWC | ✅ SWC | ✅ Native |
| CommonJS Support | ❌ None | ✅ Yes | ✅ Yes | ✅ Yes |
| Watch Mode | ✅ Yes | ✅ Yes | ✅ Yes | ✅ Yes |
| Incremental Watch Rebuilds | ✅ Yes | ⚠️ Limited | ⚠️ Limited | ✅ Yes |
| Production Ready | ⚠️ Experimental | ✅ Yes | ✅ Yes | ✅ Yes |

> ¹ tsup uses **esbuild** for JS bundling and **rollup-plugin-dts** (a Rollup plugin) for declaration bundling. `--experimental-dts` uses `@microsoft/api-extractor` instead. An optional `--treeshake` flag also delegates tree-shaking to Rollup.

## Development

```bash
# Install dependencies
pnpm install

# Build (self-hosting)
pnpm build

# Watch mode
pnpm build:watch

# Type-check only
pnpm type-check

# Run tests
pnpm test

# Run tests with coverage
pnpm test:coverage

# Lint
pnpm lint

# Build-speed benchmark
pnpm bench

# Focused smoke check of both tsbuild modes (no saved results)
pnpm bench -- --tools=tsbuild --scenario=small --smoke

# Declaration structure/type quality against regular tsc emit
pnpm bench:dts

# Generated vs. CSP-fallback type-check throughput
pnpm bench:types

# Runtime/build profiling, including 200 high-complexity type-checking modules
pnpm perf:profile
```

The performance benchmark force-builds the local CLI and regenerates/resets each
isolated fixture before every timed build. `--tools` takes a literal tool name,
not a regular expression. Filtered runs never save results. Its phase chart shows compile time and
the parallel declaration-processing and transpilation timings separately; those
children overlap and are not additive.

The declaration benchmark reports missing types, structural/type inconsistencies,
duplicate declarations, broken references, and shared type identity across entry
points. See [declaration comparison methodology](docs/performance-baseline.md#bundler-declaration-comparison).

### Self-hosting

tsbuild builds itself. Development scripts run the TypeScript sources directly via [`@d1g1tal/tsnode`](https://github.com/D1g1talEntr0py/tsnode), which registers `node:module` resolve/load hooks and transpiles TypeScript on the fly with esbuild (with an on-disk transform cache for warm starts).

## Contributing

Contributions and feedback are welcome. This is a personal project, so response times may vary, but issues and pull requests will be reviewed.

Use Conventional Commits; see the [release process](docs/release-process.md) for the commit types that trigger releases and how to preview the changelog.

## License

MIT

## Author

D1g1talEntr0py
