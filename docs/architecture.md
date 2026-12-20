# Build Architecture

## Module Layout

Source is organized in layers. Imports point down the stack only, and the static
import graph is acyclic; [the architecture test](../tests/architecture.test.ts)
enforces both rules.

| Layer | Location | Contents |
| --- | --- | --- |
| 0 | [shared](../src/shared) | Branded types, constants, errors, `Files`, `Paths`, `Json`, type guards, pattern matching |
| 1 | [logging](../src/logging) | `Logger`, `TextFormat` (color gating), formatting helpers, report styles, output prompt |
| 2 | [runtime](../src/runtime) | `ProcessManager` |
| 3 | [decorators](../src/decorators) | `@closeOnExit`, `@logPerformance`, per-build measurement context |
| 4 | [dts](../src/dts), [plugins](../src/plugins), [watch](../src/watch) | Independent peers; none imports another |
| 5 | [project](../src/project) | `TypeScriptProject` and the components it composes |
| 6 | [index](../src/index.ts), [cli](../src/cli.ts) | Public API and the command-line entry |

Each layer keeps its types in its own `types.ts`; there are no global ambient
type folders.

## Public Boundary

[index.ts](../src/index.ts) is the package entry point. It exports
[TypeScriptProject](../src/project/type-script-project.ts), `BuildOutputStyle`
and the option types; internal components are not exported. The published
`index.d.ts` is tree-shaken by the declaration pipeline, so it contains only
declarations reachable from those exports.

The [schema compiler](../src/shared/type-guard.ts) and [predicates](../src/shared/type-predicates.ts)
are internal utilities. Import `predicateOfShape` and `predicateOfTuple` by name from the
schema compiler, and import predicates directly from the predicate module.
Both compilation strategies and the primitive array fast paths recognize
built-in checks by function identity.

`TypeScriptProject` exposes its constructor, `build()`, `clean()`, `close()`, and
async disposal, and coordinates internal components. Importing the package has
no process-level side effects: it does not install signal or exception handlers.
Library consumers own cleanup and should call `close()` (or use `await using`).
[The CLI](../src/cli.ts) loads the project dynamically after handling help
and version requests, and only then installs the process handlers. Internal
modules must not add compiler loading to those short paths.

The CLI applies `--noEmit` through constructor compiler options and calls
`build()` without an argument. Configuration is already resolved at that point,
so `build()` reads the merged `compilerOptions.noEmit` without a per-call override.
Check-only builds share diagnostics, error handling and shutdown tracking with
emitting builds, but skip output-path validation, artifact checks, cleaning and
bundling. Every non-watch build runs a full compilation; watch rebuilds reuse the
live compiler snapshot.
`build()` returns the project for `await using` outside watch mode, or `null`
to keep a watch project alive. Watch rebuilds read the same resolved configuration;
changing emission mode or reloading configuration requires a new project instance.

## Ownership

| Module | Owns |
| --- | --- |
| [Configuration](../src/project/configuration.ts) | JSON key validation, option precedence, platform inference and resolved configuration |
| [Diagnostics](../src/project/diagnostics.ts) | Diagnostic deduplication, formatting, summaries and type-check errors |
| [Entry points](../src/project/entry-points.ts) | Package inference, normalization, filesystem expansion and rename updates |
| [Output paths](../src/project/output-paths.ts) | Canonical output safety checks and cached protected inputs; no deletion |
| [Compilation context](../src/project/compilation-context.ts) | Snapshot-based compiler state, source-file identity, dependency snapshots and diagnostics |
| [esbuild runner](../src/project/esbuild-runner.ts) | esbuild options, plugin scopes, output collection and reusable context |
| [Project watcher](../src/watch/project-watcher.ts) | Watchr targets, ignore policy, readiness, reconciliation and observation shutdown |
| [Rebuild queue](../src/watch/rebuild-queue.ts) | Event deduplication, versions, content snapshots, rename suppression and serial dispatch |
| [File manager](../src/dts/file-manager.ts) | In-memory declaration preprocessing/reuse and output writes |
| [Declaration processor](../src/dts/declaration-processor.ts) | Orchestrates bundling, then [tree-shaking](../src/dts/tree-shaker.ts) of unreachable declarations and unused imports |
| [Declaration bundler](../src/dts/declaration-bundler.ts) | Dependency graph, topological ordering, identifier collision handling and merging; import/export rewriting lives in [import-export-stripper](../src/dts/import-export-stripper.ts) and [import-helpers](../src/dts/import-helpers.ts) |
| [Report styles](../src/logging/report/index.ts) | One strategy per `outputStyle` (summary, dashboard, tree, detailed, pipeline) over a shared [report model](../src/logging/report/report-model.ts); the registry must match the schema enum |
| [Build context](../src/decorators/build-context.ts) | Per-build `AsyncLocalStorage` holding phase measurements and the output style |

The project owns build decisions, phase ordering, the mutable entry-point map,
source/plugin event eligibility, exit-code handling and resource shutdown.
Components do not import the project or share a mutable project-state object.
Compiler dependency sets are read-only snapshots; rename application copies a
snapshot once per batch before updating it.

## Build Ordering

Built-in performance labels are defined by `PerformancePhase` in
[performance-phase](../src/logging/performance-phase.ts). Instrumentation, report phase lookup and tests
use these constants so changing a display label requires only one edit.
`Transpile` measures the esbuild output phase; it runs alongside
`Process Declarations` under `Bundle` and supplies the report's JavaScript outputs.

1. Resolve configuration and prepare the project components.
2. Validate output paths and determine whether the output directory should be
   cleaned.
3. Type-check and emit declarations on every build.
4. Clean the validated output directory when enabled, then process declarations
   and transpile independently using `Promise.allSettled`.
5. In watch mode, refresh dependencies from the current compiler program and
   reconcile watcher targets even after a failed build.

The project retains detached declaration-bundler syntax trees only for current
project declaration paths and exact preprocessed text. This bounded cache avoids
re-parsing unchanged declarations across watch rebuilds; each bundler still
resolves imports and reads external declarations per build. Project shutdown
clears the syntax cache after active builds and cleanup have drained.

Plugin ordering remains IIFE, external-module handling, user plugins, then
output writing. Plugin scopes remain active through esbuild completion, including
`onEnd`; dependency snapshots are collected on success and failure. Reusable
esbuild contexts are limited to watch builds without IIFE or user plugins.

## Watch And Shutdown

The watcher forwards eligible events to the rebuild queue. The queue filters
metadata/content churn and awaits one project rebuild callback at a time,
including its full `build()` completion. Ordinary content edits dispatch after
25 ms without resetting an already scheduled short timer; add, unlink and
rename events retain the watcher rename-pairing window. The callback invalidates
changed compiler sources, applies entry/root-name changes, and recreates the
compiler builder using the previous builder.
`markApplied()` acknowledges rename or root-unlink changes at the point where
their content state was previously updated inside the project.

`close()` returns the same promise for repeated calls. It stops queue dispatch
and observation immediately, waits for active build completion, then disposes
the esbuild runner, clears declaration state, and disposes the compiler resources.
The project resource stack owns the watcher and queue. Queue disposal cancels
timers and clears retained state but does not await an already-started callback
or file read.
Timeout reporting does not cancel already-running I/O or release retained state
before that cleanup settles. The file manager's synchronous `close()` releases
its declaration buffers.

Synchronous stack disposal is included in the shared shutdown outcome and happens
even when asynchronous cleanup fails. If both fail, the first asynchronous
cleanup failure retains precedence; synchronous disposal errors are otherwise
reported by `close()`, not an unobserved side promise.

The logged `Build` measure covers `build()` only. Constructor/configuration and
`close()` are separate costs. End-to-end CLI timing must also include
module/process startup and final exit.

Declaration output validation submits at most 64 checks at a time. A submitted
batch is fully drained, with false/error results
examined in input order before any later batch starts. This preserves the first
failure while allowing later paths in the same batch to perform read-only I/O.
Canonicalization is not skipped or cached for output paths. Protected-input
canonicalization remains shared per validator.

[Process manager](../src/runtime/process-manager.ts) owns process listeners through a
`DisposableStack`. Nothing attaches them on import; the CLI calls `install()`
(idempotent, and callable again after `close()`). Its `close()` and `[Symbol.dispose]()` detach those listeners
and release registrations without closing registered resources. Process shutdown
separately starts all registered cleanup before awaiting completion, retaining
individual unregistration and per-resource error reporting. SIGINT waits up to
five seconds before exiting with code 0; the Node.js `exit` event is only a
synchronous fallback and cannot await asynchronous cleanup.

The extraction includes three shutdown safeguards: a context created during an
active build is disposed after that build; a closed watcher cannot restart after
its dynamic import; and hash reads settling after queue stop cannot schedule
rebuilds, repopulate content state or rearm timers. Queue stop does not cancel
an already-started rebuild callback or an operating-system file read.

### Resource measurement and deployment guidance

Keep Node/libuv and Go runtime concurrency defaults unless measurements of the
deployment workload justify an external limit. `GOMAXPROCS` affects both native
TypeScript and esbuild, not just the compiler. A lower value can reduce live
thread counts without reducing RSS, and can slow individual builds. More libuv
threads are not a remedy for synchronous compiler RPC stalls. Compare repeated,
interleaved single-project and concurrent-project runs before choosing a cap;
tsbuild does not change global thread settings.

For watch memory investigations, sample the entire process tree (Node, native
TypeScript and esbuild), recording simultaneous RSS and live thread counts.
Per-process peaks need not occur together and must not be added as a tree peak.
Record Node heap, external memory and ArrayBuffers separately. RSS growth alone
does not demonstrate a leak: runtime warm-up, allocator high-water marks and
uncollected garbage can all raise it.

Check many real edits, signature changes and source add/delete/rename/re-add
cycles, verifying both JavaScript and declarations after each build. Confirm
that syntax-cache paths track current declarations, replaced texts do not
accumulate, parse leases are released, old snapshots are disposed and project
shutdown clears the cache. A separate forced-GC diagnostic can distinguish live
Node retention from garbage, but forced GC is not a production optimization.
Native allocation attribution requires additional native tooling; a stable
Node heap does not prove native heaps are leak-free. Await `close()` before
assessing disposal, including after asynchronous cleanup errors; a timeout
reports incomplete cleanup rather than authorizing early resource release.

## Tests And Change Boundaries

Direct component tests live under `tests/project/` and `tests/watch/`.
[Project tests](../tests/project/type-script-project.test.ts) retain public lifecycle
coverage; [watch integration tests](../tests/integration/watch-mode.test.ts)
retain real compiler, filesystem and plugin interactions. Mock external
boundaries rather than internal component methods when adding focused tests.

Run focused tests after each ownership change, followed by `pnpm type-check`,
`pnpm lint`, `pnpm test:coverage`, and `pnpm build` for broad changes. Built CLI
smokes must inspect actual diagnostics as well as exit codes; CI checks that
`node dist/cli.js --noEmit` prints `Build succeeded`. The coverage
suite sits at roughly 98% line coverage and is not enforced by a threshold, so
passing tests alone do not demonstrate coverage.

Keep compiler overrides ([compiler-options](../src/project/compiler-options.ts)),
plugin order, and public exports stable during structural refactors. Treat
changes to scheduling algorithms as separate work. Reverse only the relevant
extraction changes when rolling back; preserve unrelated worktree edits.