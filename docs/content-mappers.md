# TypeScript Content Mappers

## Decision

Content-mapper support is deferred.

TypeScript 7.1 can run content mappers to type-check specialized files such as
Vue, Svelte, MDX, Astro, and CSS-module inputs. However, a mapper only creates
virtual TypeScript input for TypeScript. It does not make esbuild understand the
original file, so enabling TypeScript support alone would leave bundling
incomplete. A framework-specific esbuild plugin or loader is still required for
JavaScript output.

## `runExternalCode`

`runExternalCode` is a TypeScript compiler-process permission flag, not a
`compilerOptions` entry. It allows configured `contentMappers` packages to start
their declared executables and communicate with TypeScript over JSON-RPC.

Each mapper package declares an executable in its `package.json`:

```json
{
  "typescript": {
    "contentMapper": {
      "exec": ["node", "dist/content-mapper.js"],
      "extensions": [".vue"]
    }
  }
}
```

That process can:

- initialize a mapper session;
- receive project options and source text;
- return virtual TypeScript or JavaScript;
- provide source mappings and diagnostics;
- report dynamic configuration files that TypeScript should watch.

Because the executable is arbitrary code, `runExternalCode` grants it the same
filesystem, network, environment, and process permissions as tsbuild. It must
not be enabled automatically from `tsconfig.json`; otherwise a project could
authorize its own code before the caller explicitly trusts it.

## TypeScript behavior verified with 7.1.2

- Without permission, a project containing `contentMappers` reports TS18068.
- CLI `tsc --runExternalCode` runs the mapper and maps diagnostics back to the
  original file.
- The TypeScript API accepts the same permission through
  `new API({ runExternalCode: true })`.
- Passing the flag alone is insufficient for tsbuild's current compiler shape.
  A synthetic `createPrograms` snapshot does not carry `tsconfig.json`'s
  `contentMappers` registrations.
- A configured project loaded with the API's `openProjects` mechanism does run
  the mapper successfully.

This means a future implementation cannot be a one-line API flag change.

## Work required for future support

### 1. Establish an explicit trust boundary

Add an opt-in programmatic project option and a CLI flag. Both should remain
disabled by default. Do not expose authorization as a `tsconfig.json` value.

Enabling it for one `TypeScriptProject` must start a new TypeScript API process
with permission before that process is used; the flag is not a per-build toggle.

### 2. Use configured TypeScript projects

Mapper-enabled builds need a configured-project snapshot created from the
resolved `tsconfig.json`, rather than only the current synthetic program. This
is necessary because content-mapper registration lives outside
`compilerOptions` and is not part of the current `CreateProgramOptions` surface.

The configured-project design must preserve tsbuild's existing behavior for:

- programmatic compiler-option overrides;
- project references;
- configuration diagnostics;
- deterministic root names;
- output and declaration options;
- watch snapshot reuse.

Projects without content mappers should retain the simpler synthetic-program
path if it avoids overhead or complexity.

### 3. Integrate mapper-owned dependencies with watch mode

Dynamic mappers can report watched configuration files such as framework
package manifests. tsbuild must receive mapper-invalidating changes and notify
the TypeScript snapshot, in addition to watching ordinary project sources.

Source additions and removals for configured mapper extensions must also update
the program's root set correctly. Existing `include` and `exclude` behavior
should be relied on where TypeScript already handles it.

### 4. Handle runtime transformation separately

TypeScript content mapping provides virtual source for analysis, not runtime
bundling. tsbuild still needs one of:

- an esbuild loader or plugin supplied by the framework integration;
- a tsbuild-owned adapter from the content-mapper protocol to esbuild;
- an explicitly type-check-only mode for mapped files.

The adapter approach should not be assumed. The TypeScript mapper protocol is
optimized for type checking and span mappings, while esbuild transforms need
real executable JavaScript/CSS output and its own source maps and dependency
graph.

### 5. Verify declaration output

TypeScript mappers may define `outputExtensions`, virtual imports, supplemental
files, and rewritten extension paths. The declaration bundler must be tested
against:

- mapped source dependencies;
- mapper-provided output extensions;
- declaration entry points for non-TypeScript source files;
- extension rewriting in external and bundled declarations;
- source text and paths that do not correspond to emitted JavaScript.

### 6. Add focused integration coverage

Before enabling the feature, cover:

- a mapper config without explicit permission;
- a mapper-enabled type-check failure;
- diagnostics mapped to the original file;
- dynamic mapper configuration invalidation in watch mode;
- declaration output and extension rewriting;
- an esbuild plugin handling the same mapped source;
- mapper process failure and option diagnostics.

## Current conclusion

Supporting `runExternalCode` now would make tsbuild's trust model less clear
without providing a complete build for mapped files. Reconsider this when a
usable esbuild integration exists for the target frameworks and the configured
project snapshot path can preserve tsbuild's compiler-option and watch
guarantees.

## References

- [TypeScript 7.1 release notes](https://devblogs.microsoft.com/typescript/announcing-typescript-7-1/)
- [Content mapper introduction](https://www.typescriptlang.org/docs/handbook/content-mappers/introduction.html)
- [Content mapper implementation](https://www.typescriptlang.org/docs/handbook/content-mappers/implementation.html)

