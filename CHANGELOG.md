## [4.0.2](https://github.com/D1g1talEntr0py/tsbuild/compare/v4.0.1...v4.0.2) (2026-12-20)

### Bug Fixes

* **tests:** update UnsupportedSyntaxError test to correctly truncate long node text ([0d2f94e](https://github.com/D1g1talEntr0py/tsbuild/commit/0d2f94e12d6b9dba4f6c200ca1beadcdb7dea3a5))

## [4.0.1](https://github.com/D1g1talEntr0py/tsbuild/compare/v4.0.0...v4.0.1) (2026-12-20)

### Bug Fixes

* **benchmark:** update tool selection to use literal names and enhance smoke check description ([4490a96](https://github.com/D1g1talEntr0py/tsbuild/commit/4490a96a60ad11e142e5e01271999600ac87f7a0))

# [4.0.0](https://github.com/D1g1talEntr0py/tsbuild/compare/v3.2.0...v4.0.0) (2026-12-20)

* fix(config)!: unify project and CLI option resolution ([da936c3](https://github.com/D1g1talEntr0py/tsbuild/commit/da936c34ce624b38271b8007bcfe3554abc46b6e))
* refactor(build)!: remove cross-process build caching ([8978088](https://github.com/D1g1talEntr0py/tsbuild/commit/8978088c42132f30c3dfbc7bba745b43c2cc0698))
* refactor(core)!: migrate build pipeline to TypeScript 7 snapshots ([88a19ad](https://github.com/D1g1talEntr0py/tsbuild/commit/88a19ad05037e1553bc81919723fa3da747f6052))
* refactor(core)!: migrate build pipeline to TypeScript 7 snapshots ([a500ad8](https://github.com/D1g1talEntr0py/tsbuild/commit/a500ad8fad0a4298edc78f1970c8c4cf2fc0945c))

### Bug Fixes

* **compiler:** honor configured TypeScript targets ([127e70b](https://github.com/D1g1talEntr0py/tsbuild/commit/127e70b71290c74ead194ec5a98d7600483de570))
* **dts:** emit shared declarations at stable paths ([d8c0770](https://github.com/D1g1talEntr0py/tsbuild/commit/d8c0770ed7ae718a314fa301b4af485e9920749c))
* **errors:** preserve cross-realm errors ([ba63434](https://github.com/D1g1talEntr0py/tsbuild/commit/ba63434909ff52374abe0dcf94e88fce4effb653))
* **errors:** preserve cross-realm errors ([ad174f8](https://github.com/D1g1talEntr0py/tsbuild/commit/ad174f8190caf9d97613a0ced0acc9a9ec08e621))
* **lifecycle:** drain project resources before closing ([3e84cca](https://github.com/D1g1talEntr0py/tsbuild/commit/3e84ccabefce320d2f2215c926a0fb3b7cc5db35))
* **paths:** harden path and output resolution ([d8fb5a7](https://github.com/D1g1talEntr0py/tsbuild/commit/d8fb5a7ab519d46c158f317c7ed622a039fef3b7))
* **watch:** dispatch ordinary edits promptly and serialize rebuilds ([3f4c460](https://github.com/D1g1talEntr0py/tsbuild/commit/3f4c460c1c265e6bea31c36ff507f60b52050dc3))
* **watch:** report rebuild failures without stopping queue ([184e0c8](https://github.com/D1g1talEntr0py/tsbuild/commit/184e0c8ce074b87566880fe8f58ac09816b8bcc8))

### Features

* **build:** support recursive and inferred entry points ([d5f56a6](https://github.com/D1g1talEntr0py/tsbuild/commit/d5f56a6044440d39f1464bb013ea360246a1c856))
* **core:** modularize the API, reports, and declarations ([f953a3e](https://github.com/D1g1talEntr0py/tsbuild/commit/f953a3e042688682cd42411400983b5c033f8523))

### Performance Improvements

* **bench:** measure build process-tree RSS ([7fb8763](https://github.com/D1g1talEntr0py/tsbuild/commit/7fb8763bf530d635591543a5dc13979cbc4575ea))
* **bench:** record latest benchmark measurements ([0fa213c](https://github.com/D1g1talEntr0py/tsbuild/commit/0fa213ca1328328e6db6d8cf3ebbd92b52b0d54d))
* **bench:** refresh benchmark tooling and measurements ([9dd31ad](https://github.com/D1g1talEntr0py/tsbuild/commit/9dd31adce738e6d77614ee42e9192af32e1944dd))
* **cli:** enable Node module compile cache ([c0c0069](https://github.com/D1g1talEntr0py/tsbuild/commit/c0c0069df4e43b1be6bbaf2b96011d2174b14a12))
* **dts:** add declaration quality benchmark ([4ace145](https://github.com/D1g1talEntr0py/tsbuild/commit/4ace14538423613a1ee88ee921c9493a36e60af9))
* **dts:** add declaration quality benchmark ([37ec4d9](https://github.com/D1g1talEntr0py/tsbuild/commit/37ec4d92a9c2a9e9e739aa5138f75e1c81c72779))
* **profile:** measure high-complexity type-checking ([cbb3028](https://github.com/D1g1talEntr0py/tsbuild/commit/cbb3028d3d6429614080d13a2120bd2fa62d8437))

### BREAKING CHANGES

* Remove --force/-f and --clearCache/-c; non-watch builds always type-check and emit when output is enabled.
* Require TypeScript >=7.1.0-0; TypeScript 5 and 6 are no longer supported.
* Require TypeScript >=7.1.0-0; TypeScript 5 and 6 are no longer supported.
* TypeScriptProject no longer accepts CLI options as a third constructor argument; pass them under `cli` in the second options object.

# [3.2.0](https://github.com/D1g1talEntr0py/tsbuild/compare/v3.1.0...v3.2.0) (2026-11-21)

### Bug Fixes

* **build:** include external patterns in config fingerprint ([a2ee52b](https://github.com/D1g1talEntr0py/tsbuild/commit/a2ee52b1b15b8a9057b36ce8374806d001f96036))

### Features

* **dts:** reference other entries in declaration bundles ([15268e4](https://github.com/D1g1talEntr0py/tsbuild/commit/15268e417962d075b42f0a5256aad2fb5790c18e))

# [3.1.0](https://github.com/D1g1talEntr0py/tsbuild/compare/v3.0.3...v3.1.0) (2026-11-08)


### Bug Fixes

* **tests:** update ES target mappings in constants test ([236de6e](https://github.com/D1g1talEntr0py/tsbuild/commit/236de6e43ac21509852db4dfb62f145e8f851920))
* **watch:** migrate watcher lifecycle to Watchr 6 ([0eb6e9c](https://github.com/D1g1talEntr0py/tsbuild/commit/0eb6e9c55219cb91c0a25efb4702987ef77367d5))


### Features

* **build:** resolve nested entries and unbundled imports ([9c630b7](https://github.com/D1g1talEntr0py/tsbuild/commit/9c630b7329ba9705c5c7291abc5a4853488728b1))

## [3.0.3](https://github.com/D1g1talEntr0py/tsbuild/compare/v3.0.2...v3.0.3) (2026-09-26)


### Bug Fixes

* **dts:** preserve module markers in declaration bundles ([9c5a2de](https://github.com/D1g1talEntr0py/tsbuild/commit/9c5a2de3abac7d8d231b06dba698f0beada70f8c))
* **file-manager:** rewrite side-effect import specifiers ([4103457](https://github.com/D1g1talEntr0py/tsbuild/commit/4103457d7605332fd84f8d255cc377d589397bb6))

## [3.0.2](https://github.com/D1g1talEntr0py/tsbuild/compare/v3.0.1...v3.0.2) (2026-09-12)


### Bug Fixes

* **dts:** prevent multi-declarator variable ranges from swallowing merged declarations ([ee76be9](https://github.com/D1g1talEntr0py/tsbuild/commit/ee76be91bf0ad6734d26c220c14465225e5ceef1))

## [3.0.1](https://github.com/D1g1talEntr0py/tsbuild/compare/v3.0.0...v3.0.1) (2026-09-06)


### Bug Fixes

* **cache:** increment cache version due to regression introduced in recent changes ([9007615](https://github.com/D1g1talEntr0py/tsbuild/commit/9007615b47e9777967bc17467c2c6a4860bf8c0b))

# [3.0.0](https://github.com/D1g1talEntr0py/tsbuild/compare/v2.5.1...v3.0.0) (2026-09-06)


* refactor(project)!: extract build orchestration modules ([f410fad](https://github.com/D1g1talEntr0py/tsbuild/commit/f410fadf8cdcacff2e73bd6408a040d8c4da1e34))


### Bug Fixes

* **dts:** preserve aliased bundled re-exports ([c956093](https://github.com/D1g1talEntr0py/tsbuild/commit/c9560934a14797e7529a35a7747688d48f8ffa43))


### BREAKING CHANGES

* tsbuild.force, tsbuild.watch, tsbuild.minify, and tsbuild.clearCache are no longer valid tsconfig or TypeScriptOptions fields; pass them as the explicit third TypeScriptProject constructor argument or CLI flags instead.

## [2.5.1](https://github.com/D1g1talEntr0py/tsbuild/compare/v2.5.0...v2.5.1) (2026-09-02)


### Performance Improvements

* **watch:** reuse esbuild context and builder program across rebuilds ([d782717](https://github.com/D1g1talEntr0py/tsbuild/commit/d7827172d6299dd73ef53023abaf86632b6bbd75))

# [2.5.0](https://github.com/D1g1talEntr0py/tsbuild/compare/v2.4.0...v2.5.0) (2026-08-30)


### Features

* Update project to enforce Linux/POSIX environment and improve TypeScript plugin handling ([f075ec6](https://github.com/D1g1talEntr0py/tsbuild/commit/f075ec64f6b06794be54c6b7f56c4f2c6b3ba1d4))

# [2.4.0](https://github.com/D1g1talEntr0py/tsbuild/compare/v2.3.2...v2.4.0) (2026-08-29)


### Bug Fixes

* **bundler:** improves errors and alias bundling ([fdf9892](https://github.com/D1g1talEntr0py/tsbuild/commit/fdf98925701390f20b531ea843606e2e7480f807))
* **files:** normalizes file urls and brotli ([b003d1d](https://github.com/D1g1talEntr0py/tsbuild/commit/b003d1dcf96e2d03d969f521a2f39122d4840769))
* **process:** hardens cleanup and deregisters ([3bb1312](https://github.com/D1g1talEntr0py/tsbuild/commit/3bb1312f0bbb61c3a10d1081b5793c734b56b90a))


### Features

* **config:** documents iife plugins and exits ([9427af9](https://github.com/D1g1talEntr0py/tsbuild/commit/9427af9f0bf906634a70d099330f06e32445315a))


### Performance Improvements

* **docs:** refreshes performance baselines ([223c825](https://github.com/D1g1talEntr0py/tsbuild/commit/223c82535cd62e01fef02e8def6d09067c336f0f))
* **format:** migrates ansi styling to styletext ([662455b](https://github.com/D1g1talEntr0py/tsbuild/commit/662455bcde200babbf743685a529d4bd7cdfc1d0))

## [2.3.2](https://github.com/D1g1talEntr0py/tsbuild/compare/v2.3.1...v2.3.2) (2026-08-23)


### Bug Fixes

* **release:** update release configuration and dependencies ([b7112db](https://github.com/D1g1talEntr0py/tsbuild/commit/b7112db71616b22a7ea8a25673bc111260e7666e))

## [2.3.1](https://github.com/D1g1talEntr0py/tsbuild/compare/v2.3.0...v2.3.1) (2026-08-14)
* **files:** preserve suffixes in relative module specifiers (69f202a7bfc26b7129e7f4faaf0576783660061f)
* **watch:** use high-resolution timing for rename detection (cd3da0cf454b74778c58587a4c256376bd9b0de6)
* enhance core infrastructure and type system (44bdd7dd0b680da1da5afecc16260d9cb1323a1f)
* **project:** reorganize project structure and cleanup (7731a819579bed16e47bd6ac2b0b320b6551087b)
* **deps:** update dependencies and tooling configuration (3ca746d9867df56a289e45dea08f9db7a6d703d7)
* **compat:** Updated the watcher’s rebuild scheduling so a pending rebuild timer is restarted when new events arrive during an active rename cycle. This fixes compatibility with TypeScript 5.6.3 and 5.7 (a2e1d5e27fa2b77f5f55fd88811d17b0eb2a9f4a)

## [2.3.0](https://github.com/D1g1talEntr0py/tsbuild/compare/v2.2.4...v2.3.0) (2026-08-08)
* **watch:** coalesce rename bursts into stable rebuilds (a1931c37ab330645c99d9e0e0f19847e4bd7b135)
- introduces queue revision tracking to avoid stale rebuild dispatches
- coalesces rename-related event bursts and suppresses duplicate follow-up noise
- waits for watcher readiness so immediate post-build edits are not missed
- keeps dependency and entry mappings synchronized across rename events

* **cli:** print errors before setting exit code (3044b67e7404945e1caeb4f136c488e8825a23cc)
- surfaces typed build failures with readable terminal output
- reports unexpected failures before assigning fallback nonzero status
- improves diagnosis for command-line build failures

* **dts:** preserve external re-exports in bundled types (c6670c6c493ad5e2b51cf77ec202a8819ec9aa8c)
- keeps externally sourced re-exports instead of removing them unconditionally
- strips only re-exports that are actually flattened into bundled output
- adds regression coverage to protect public api forwarding behavior

* **io:** batch writes and return file metadata (db6efa67de3e70ba001e9b80ed8893872ed6a6e6)
- consolidates declaration and build output writes into bounded batched operations
- returns written-file metadata from shared write paths to remove duplicate bookkeeping
- avoids unnecessary text decoding when rewrite work is not required
- preserves executable-bit handling for entry outputs with shebangs

* **logging:** flush performance records synchronously (4db809e0653d4117cca89cb3e4b8ea863c331b3d)
- adds explicit synchronous flush support for queued performance observer records
- clears marks and measures after logging to avoid long-run accumulation
- simplifies decorator usage by always attaching measured results

* oops, forgot that I need to at least support Node 24 and removed the getOrInsert() calls (73da20688e5c1ec6b78134dcd846ff77db949c6b)
* **process:** treat sigint as graceful cancellation (2c887725a687500fcf6eea71948ad7c95bc0bd44)
- routes process exit and interrupt handling through one cleanup path
- removes interrupt warning noise during intentional user cancellation
- exits with success status to avoid false lifecycle failures in watch mode

* **imports:** normalize internal module paths (fdfdf37049e0c0700dcf7bc31446b6e41aeec696)
- replaces mixed alias-style internal imports with consistent relative imports
- aligns nearby formatting with stricter lint expectations
- trims redundant local comments and minor expression noise

* **utils:** centralize json usage and helpers (d89d30c12a710fa1e83a8e65c175bab394fb0c23)
- routes manifest and config serialization through shared typed json helpers
- extends json parse and serialize helpers with optional transform hooks
- simplifies utility branches and async return paths for readability

* **deps:** refresh watcher and toolchain versions (9a7673866c8bb2882e4b9b05eb53cc338202b758)
- updates runtime and lint-related package versions for stability and compatibility
- removes obsolete transitive tooling that is no longer required after upgrades
- refreshes lock data and workspace release-age exceptions for reproducible installs

## [2.2.4](https://github.com/D1g1talEntr0py/tsbuild/compare/v2.2.3...v2.2.4) (2026-08-01)
* update TypeScript project transpilation and output handling (2d512d1a48f284bcf6c378562fc3bdc3918f3905)
- Refactored transpilation process in TypeScriptProject to improve plugin handling and output file management.
- Replaced iifePlugin with createIifePluginHandle for better encapsulation of IIFE plugin functionality.
- Introduced createWriteOutputPlugin to manage output file writing and permissions.
- Enhanced error handling and logging during transpilation.
- Added tests for private methods in performance logger decorator.
- Improved file writing tests to cover concurrency and shebang handling.
- Updated output plugin tests to validate specifier rewriting and permissions.

* **docs:** update schema again to fix some errors (182f1fb9907382bc5d390ea5cbe68dd8966603fe)
* **docs:** updated readme (1eb3c9a7ddfe7359c6b7b08b5739e0344123bb1b)
* update dev dependencies and pnpm-workspace.yaml to include minimumReleaseAgeExclude for specific package (34abe9183783f6d595824612a437662527d64d52)
* update schema URLs in configuration files and improve README instructions for IntelliSense setup (5fb4f2a8dc1bca9d639f7f08edff2b9c7f3b7512)
* **test:** fix failing test due to vitest coverage parsing error by excluding tsbuild.ts (38610825e9bead1b0b2d56dfe3980336a85b6c1b)

## [2.2.3](https://github.com/D1g1talEntr0py/tsbuild/compare/v2.2.2...v2.2.3) (2026-07-30)
* **docs:** update README and schema documentation; adjust TypeScriptProject watch mode handling (0677b9952e9391e7f7edab95d38917092a5047c0)

## [2.2.2](https://github.com/D1g1talEntr0py/tsbuild/compare/v2.2.1...v2.2.2) (2026-07-30)
* update .gitignore and enhance JSON schema documentation for tsbuild (26c3b1aefe572ded3d86ae6ae28bbf33329b294f)

## [2.2.1](https://github.com/D1g1talEntr0py/tsbuild/compare/v2.2.0...v2.2.1) (2026-07-29)
* resolved bug where the .js extension was not being added to the output when bundle was false (72174601e312d47f839bbdd36888c042c51adfb2)

## [2.2.0](https://github.com/D1g1talEntr0py/tsbuild/compare/v2.1.0...v2.2.0) (2026-07-29)
* enhance TypeScript project build process and add new features (d50a24aee7b0188072f9d2da49edeb7a360bcbdd)
- Refactor build planning logic into a separate method for clarity and maintainability.
- Introduce a fast path for handling file size changes without hashing content during rebuilds.
- Implement a new pattern matcher utility for flexible string and regex matching.
- Add tests for file writing behavior and ensure directory reuse.
- Extend integration tests to validate metadata handling during watch mode.
- Update benchmark scripts to include type-checking commands for tools.
- Exclude TypeScript versions 7 and above from compatibility checks until API support is available.
- Clean up tsconfig.json by removing deprecated options.
- Adjust Vitest configuration to improve coverage reporting and exclude unnecessary files.

* **deps:** updated dependencies to fix security vulnerabilities (d8f37971b99532485191e4d483ddb60ef3a9ca9e)
- [CWE-400, CWE-407] brace-expansion: DoS via exponential-time expansion of consecutive non-expanding {} groups ()

* update GitHub Actions to use latest versions of checkout, setup-node, and codecov-action (c77a247f8224d94c151b9e69f84846cba96f3938)

## [2.1.0](https://github.com/D1g1talEntr0py/tsbuild/compare/v2.0.2...v2.1.0) (2026-06-26)

### Features

* **decorators:** support applying debounce to private class methods (0973fa95f36d461ae8f3fda3bc9fe74f27a1e907)
* **watch:** ignore metadata-only modifications during file watching (22308753dbb40d8641cda95387224f4616cf7c72)

### Code Refactoring

* simplify loops and organize internal module layout (750dfd90e40f2b78812eaf6db1c0b61a462cfaa5)

### Documentation

* fix badges to use shields.io to prevent out dated and misleading information (8d78acecf931d3517a1ef542afe15e5ffb3bf486)
* updated README.md CI badge to show the correct status (1a3599bd958e82b26f25e745462cef5e08673956)

### Miscellaneous Chores

* clean up ESLint and Vitest configurations (d0478a23c0aa3e0f0957950f81388c52197a5a7a)

### Build System

* **deps:** upgrade dynamic watcher and lint tooling packages (c9656b649824a84c4b903632216ea39d294674e7)
* **release:** add logic to handle the situation where GitHub refuses to create a release after publishing to npm (c967188b8c10586cddcfef462bde0bb2128fe379)

## [2.0.2](https://github.com/D1g1talEntr0py/tsbuild/compare/v2.0.1...v2.0.2) (2026-06-23)

### Performance Improvements

* memoize sourceToDeclarationPath lookups in declaration bundler (d1fbf2374c17fdc79b36c3b384a167b79eda1a08)
Add caching for sourceToDeclarationPath() results to eliminate redundant
path matching during multi-entry-point bundling. This method is called
frequently during module graph traversal and entry point resolution, often
with identical source paths. Caching prevents repeated expensive lookups
especially in the no-rootDir case which iterates through all declaration
files.

Performance impact:
- Single entry point: negligible (1-2 calls)
- Multi-entry point (10+ entries): up to 20-30% bundling time reduction
- Large projects with many imports: up to 50%+ reduction

Changes:


### Continuous Integration

* update node-versions to 24 and 26 (8d4a019f7016351e5c73e6a2a632cfd2ffc85c91)

## [2.0.1](https://github.com/D1g1talEntr0py/tsbuild/compare/v2.0.0...v2.0.1) (2026-06-21)

### Code Refactoring

* **build:** simplify build scripts and migrate linter configuration (939634a44d47302ef0b43098ab5c728fcbaaaf7f)
Replaces the custom, maintenance-heavy TS loader implementation with a standard, off-the-shelf runner. This reduces codebase complexity and aligns script running with modern tools.

* Deletes the custom runtime module loader and its dedicated configuration
* Updates project tasks to use the new lightweight dependency for TS compilation and execution
* Configures the watch runner and workspace properties for smooth development flows
* Migrates the linting configuration to native TypeScript to leverage modern type-safe setup rules

* **deps:** upgrade memfs and lockfile dependencies (4688b35d32e1e8ef671ebb85e96acb607bbaeb57)
Upgrades the virtual filesystem and its associated subdependencies along with common utility packages to their modern patch releases.

* Updates virtual filesystem package to pull in upstream reliability enhancements
* Synchronizes transitive helper packages and serialisation utilities in the lockfile

## [2.0.0](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.9.3...v2.0.0) (2026-06-21)

### ⚠ BREAKING CHANGES

* emitDecoratorMetadata/experimentalDecorators are no
longer supported. The optional @swc/core integration has been removed
along with the decoratorMetadata field from BuildOptions. Projects
using legacy decorator metadata must migrate to TC39 standard decorators,
which are supported natively with no additional dependencies.

- Remove src/plugins/decorator-metadata.ts (SWC esbuild plugin)
- Remove src/@types/swc.d.ts (ambient @swc/core declaration)
- Remove decoratorMetadata from BuildOptions type
- Remove emitDecoratorMetadata from buildFingerprint
- Remove experimentalDecorators from esbuild tsconfigRaw pass-through
- Remove related tests and update README/package.json

Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>

### Code Refactoring

* remove legacy decorator support and SWC dependency (fc9988feb266879ea404740858b9e06a045ec9c3)

### Documentation

* rename decorator section and note legacy metadata removal (bc50fb3af13f9296e9d00aba28777fdd555211b5)

### Tests

* fixed a race condition during test teardown (21b47ba8d2078c695758fb1c08119fb870722421)
* fixed add/rename/unlink tests (92375a668c119f8ab7ec24ed34756d7beb3fd066)

## [1.9.3](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.9.2...v1.9.3) (2026-06-20)

### Bug Fixes

* **cache:** enforce cache consistency and versioned filenames (f53caf43eae6df7e3cc73c48768756633585a4f4)
* Version-stamp declaration caches to reflect schema compatibility
* Add an integrity guard to remove stale build-info records when caches are missing
* Sync cache identification names in configuration guides


### Code Refactoring

* **core:** introduce file extension constants (a7886b4a1566d9fc3288771b84e312dc7e7e00f6)
* Group common file extensions into a centralized registry
* Replace magic string extension matches with strongly-typed values
* Set cache filename dynamically from the format version index


### Miscellaneous Chores

* **deps:** upgrade package manager and node types (276bb236e6e2a4becd90091cb695d1bdc06b926c)
* Upgrade pnpm to version 11.8.0
* Update node types to compile using version 26.0.0
* Reorder import statements inside scripts/loader.ts


### Tests

* **helpers:** introduce disk-based helper and expand unit tests (45be45187098ac3d0d0e7242df4d75125219c8d5)
* Create a real temp project builder in test helpers
* Add robust tests matching edge cases for core path and directory functions
* Remove unused test configurations to prevent duplicate coverage logs

* **integration:** run builds against temporary directories on disk (2d68b6a2850edfeca1141a7893287d9de5687b19)
* Migrate watch and CLI test cases from memory-mocks to actual file blocks
* Clean up unused virtual-loader and mock plugins
* Assert on-disk bundle characteristics and source maps directly

## [1.9.2](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.9.1...v1.9.2) (2026-06-18)

### Code Refactoring

* migrate class private fields to standard ES private names (de28ee0ab09d685b845dd6a45d179a7551afbe7a)

### Documentation

* update copilot instructions for step-loop cycle and terminal usage (e3288cd97ce5f5810c3b4b97c50332336746794b)
Adds guidelines for the development change-test loop cycle and enforces a rule to avoid prefixing commands in the terminal with redundant directory changes.


### Miscellaneous Chores

* **benchmark:** simplify benchmark tool output directory configuration (4a2ed917460159c922e1cb0e0cf0e37966beeb8a)
Consolidates the benchmark task build destination directory to use a single unified path name for output files.

* **githooks:** make commit-msg hook executable (40e886425642873d96e2395474ac37d933f76336)
* upgrade dependencies and package manager version (cd5a295ac7e5efd5f18aa4d609d77265a86f211c)
Updates the pnpm package manager to 11.7.0 and bumps several development dependencies, including typescript-eslint, vitest, and eslint-plugin-jsdoc, to their latest patch versions.


### Continuous Integration

* **tests:** defer importing type-script-project.ts until it is needed (26856454610061a1adecad72fe9012c618963dc9)
* **tests:** fix failing compatibility checks (591c4bb6eafe1562a96932f4d00554d89993697d)

## [1.9.1](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.9.0...v1.9.1) (2026-06-14)

### Performance Improvements

* **loader:** improve loader caching key uniqueness and safety (319eb4f938458aa69ccdc71783a8116934769e6a)
- Add file inode and configuration status metrics to the transformation cache keys
- Migrate from async block writes to safe, synchronous filesystem writes
- Recover on-the-fly from zero-byte or corrupt cached module assets


### Code Refactoring

* **tsbuild:** remove test-only flush methods and standardize process exit (bebbc91a1516dff7560fd373358496d170f15e60)
- Avoid direct process.exit calls and handle exit state through process.exitCode
- Remove the flushBackgroundCleanup project hook, refactoring test suites to poll for output removal instead
- Simplify dependency path resolution by referencing internal promises directly


### Documentation

* refine project guidelines and update copilot instructions (3b7d6bed70d84968be88793897bfa5580931d098)
- Clean up githooks file permissions and mode headers
- Condense Copilot instructions into a unified, high-density reference snapshot
- Document target values and criteria for performance optimization checks


### Miscellaneous Chores

* **bench:** remove platform-specific details and introduce non-dts benchmarks (5887e241de3d4c22967030815f3ff548ac445276)
- Remove platform-specific MAXRSS memory measurements to ensure portable benchmark execution
- Introduce comparative benchmarks testing tsbuild with decoration emitting disabled
- Improve child process crash diagnostics and print cleaner terminal result layouts


### Build System

* **deps:** upgrade Node engine, package manager, and dependencies (a695f4e2e1a7af8b2036e8ed1f2c766cdcaeb21f)
- Raise Node.js requirement to >=22.6.0 and pnpm package manager to 11.6.0
- Upgrade esbuild production dependency to 0.28.1
- Update multiple devDependencies including ESLint, typescript-eslint, memory-fs, and Vitest
- Regenerate the lockfile to align with package version bumps

## [1.9.0](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.8.10...v1.9.0) (2026-05-23)

### Features

* **cache:** implement configuration fingerprinting for incremental builds (4bb8b9ec6415cd5a3bd15d9a5265725c3ff0242c)
- Introduces deterministic JSON fingerprinting covering platform, target, formats, and bundler options
- Replaces strict boolean minification caching with robust multi-variable configuration fingerprints
- Compares fresh configurations with on-disk persisted fingerprint states to flush outputs dynamically
- Enhances cache manager implementations allowing seamless integration with esbuild pipelines
- Overrides unit tests validating caching scenarios evaluating string-based hashes correctly


### Performance Improvements

* **core:** optimize iteration loops during data serialization (08cd6d3f77af3b58072dab008bee7a3217cc1d56)
- Restructures array destructuring and explicit index loops addressing slow map operations
- Avoids `Object.entries()` array memory spikes during physical build loop mapping
- Optimizes the declaration exports loop preventing excessive intermediary filtering blocks
- Reduces overall execution times slightly during intensive build output parsing


### Documentation

* **readme:** update build documentation with cache and loader details (764514b987812743ffd11153e678e6723f8e09e4)
- Details the configuration change detection mechanism that avoids stale caches when the config differs
- Adds a dedicated section for the self-hosting loader to help clarify bootstrapping logic


### Styles

* **docs:** prune redundant jsdoc comments across codebase (3b106dade1b5bc7dc713ef37463a984ca40f02b4)
- Removes repetitive property comments from standard interfaces like typescript configurations
- Strips excess constructor `@param` tags throughout standard object models
- Erases leftover `@returns` definitions across standard helper functions
- Fixes minor spacing issues affecting multiple comment block fragments


### Miscellaneous Chores

* **eslint:** disable excessive jsdoc property requirements (11f4d21f0515841cdd2c5b1e112db67f42cbaf02)
- Reduces the strictness of JSDoc returns and param description rules
- Subdues linting checks on empty constructors and standard types to cut down developer fatigue


### Tests

* **project:** refactor integration suites adopting build method structures (749970133479e51bc8d9a68c591ac926d394170e)
- Rewrites older validation strategies bypassing internal private methods completely
- Tests public `project.build()` execution flows simulating realistic cli invocations directly
- Handles unexpected esbuild crash reporting verifications robustly
- Adjusts browser platform resolving logic testing ensuring appropriate outputs trigger successfully
- Drops deprecated testing suites previously locked behind internal mock validations

## [1.8.10](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.8.9...v1.8.10) (2026-05-23)

### Bug Fixes

* **cache:** fix minify state caching and rename manager interfaces (a66c98ec190b7398b2a9a81d9b02bbf36617c8e4)
- Added `latestFiles` field to prevent `saveMinifyState()` from overwriting concurrent build declarations
- Updated `save()` signature to accept and persist `minify: boolean` correctly
- Fixed `saveMinifyState()` to empty its Map when invalidated, avoiding stale cache writes
- Updated rebuild forcing logic to trigger when minify mode differs in either direction
- Renamed `shouldForceForMinify` to `requiresRebuild`
- Renamed cache types to `BuildCache` and `BuildCacheManager` for clearer API boundaries
- Propagated minify configuration arguments into `FileManager` and `TypeScriptProject`
- Added thorough regression tests for incremental cache behaviors and minify configurations

* **iife:** forward minify option to secondary esbuild call (bec434d1ab86ef2de1b3defdc2922fda9cb62890)
- Captured the minify option from build.initialOptions in iifePlugin
- Passed the minify parameter down through buildIife() hook
- Enabled minify inside secondary esbuild configurations when requested
- Added plugin tests to ensure minify toggles are correctly respected for true and false


### Miscellaneous Chores

* **ci:** Update GitHub Actions to latest version (68c227fadab5d71d40afb6c965eeb91139294261)

### Tests

* **core:** improve watch mode and fix diverse testing warnings (b30822589036113be622c655e9a8f995a0f78992)
- Replaced private method watch() calls with project.build() in integration tests alongside setImmediate flush
- Added `@d1g1tal/watchr` vi.mock stub to enable integration testing isolation
- Removed leftover `process.exit()` spies
- Improved object indexing semantics (dot vs bracket notation) safely ignoring TypeScript index issues in tsbuild.test.ts and benchmark.ts
- Added assertions via `.toBeDefined()` and updated mock object casting mechanisms
- Updated `tsconfig.json` to properly traverse and handle local `src/@types` directory


### Build System

* **deps:** update dependencies to latest (c7fc745a1f61ad92c3e9328e6e187fdbb8d29348)
- Updated @types/node, @typescript-eslint plugins, @vitest tools, and eslint-plugin-jsdoc to latest versions in package.json
- Updated object-deep-merge, postcss, and semver to their latest versions
- Refreshed pnpm-lock.yaml to lock all dependency updates

## [1.8.9](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.8.8...v1.8.9) (2026-05-18)

### Bug Fixes

* **diagnostics:** deduplicate type-checking errors (0732f6be4b4cf260d500602411781297b348fb29)
- Changes diagnostic array type to allow mutability
- Implements Map-based deduplication for semantic diagnostics
- Deduplicates errors based on file name, start position, and error code
- Adds comprehensive unit tests to verify deduplication behavior under various compiler configurations


### Build System

* **config:** enable stricter typescript compiler options (9c51544b3d21df253beb5a31cd5e1559c9982044)
- Enables noUnusedLocals, noUnusedParameters, and noPropertyAccessFromIndexSignature in tsconfig
- Changes property access to index signatures for process.env and module default exports
- Removes unused TypeScript Node import from type definitions
- Removes unused elapsed performance measurement method from TypeScriptProject

## [1.8.8](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.8.7...v1.8.8) (2026-05-17)

### Bug Fixes

* **project:** do not auto-inject node types for non-node platforms (7e23a502d4fda7805fd0fd35081a1b3fdbdda160)
- Check if the target platform is Node before automatically applying 'node' to the compiler types array
- Ensure user-specified types arrays are properly respected on browser builds
- Include assertions and test coverage to verify DOM library types do not implicitly load @types/node


### Performance Improvements

* **loader:** implement deterministic stat caching and stable path hashing (585b055934e61d6d8f6133b9a280658c1afbae57)
- Add a fast-path to skip caching logic for non-relative bare specifiers
- Snapshot the cache directory on startup to prevent repeated ENOENT lookups
- Hash the running Node version and esbuild version into the cache key for robust invalidation
- Implement a SHA-256 stable path hashing and share `statSync` calls between `resolve` and `load`


### Code Refactoring

* simplify internals in declaration bundler and logger (70b91297a12138a35f45cb759ef65b53adf13b73)
- Remove redundant files existence check before creating the out directory in bundler
- Remove unneeded node module imports and process logic in logger
- Optimize declaration source collection loop in declaration bundler
- Ensure recursive mkdir handles already-existing folders safely


### Miscellaneous Chores

* update dependencies and rewrite benchmarks with mitata (5ace062e6a5d8fa070493aadb12d4986a55df0c4)
- Update various dev dependencies including pnpm, vitest, eslint, and typescript-eslint
- Replace tinybench with mitata for benchmarking
- Rewrite the benchmark script to compare bundlers and measure artifact metadata
- Update the generated benchmarking docs with the new mitata measurements

## [1.8.7](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.8.6...v1.8.7) (2026-05-09)

### Performance Improvements

* **core:** speed up build and cleanup paths (9d44486ac97b3d7ea5a647246cf814649fffe27a)
- defer cache persistence until after parallel build phases complete
- add manifest-based stale output cleanup and incremental state probes
- optimize file clearing, path normalization, and dependency collection
- reduce declaration bundling and preprocessing overhead
- refactor the iife plugin to reuse in-memory primary outputs


### Tests

* **perf:** update coverage for build optimizations (284857a6dac88fe0fb6940060f10ea92fc898962)
- refresh benchmark measurements for the new tinybench-based runner
- remove tests for the exported performance step helper
- add coverage for the new cache manifest and stale output cleanup paths
- adapt iife plugin tests to the outputFiles-based primary build flow


### Build System

* **tooling:** migrate scripts to strip-types loader (7f236e0e92ec4a790a00b3fdbcbdcdc62756bdf4)
- replace tsx-based build and tooling entrypoints with node --experimental-strip-types
- add the custom loader used to resolve and transpile local TypeScript scripts
- move the benchmark runner to the test scripts directory and switch it to tinybench
- update lint config for JavaScript script files and package manager metadata
- refresh workspace and lockfile dependencies for the toolchain migration

## [1.8.6](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.8.5...v1.8.6) (2026-04-14)

### Bug Fixes

* ensure the source map is referenced in the iife output when source maps are enabled (f6bc57d11cfd7f8289f85c37aea5b6ff983fc302)

## [1.8.5](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.8.4...v1.8.5) (2026-04-14)

### Bug Fixes

* **iife:** resolve paths absolutely and output to nested directory (7514592a039f02e070b71f4c30c6cd88a99bd17d)
- Changes IIFE output to resolve paths absolutely instead of relatively
- Creates a dedicated `iife` output directory under the main `outdir`
- Fixes virtual loader plugin to handle the new directory structure properly
- Adds an integration test for IIFE builds


### Build System

* **deps-dev:** bump typescript-eslint dependencies (e4abe9fe4083b89953f94f4cd17622387844b844)
- Updates `@typescript-eslint/eslint-plugin`, `@typescript-eslint/parser`, and `typescript-eslint` from 8.58.1 to 8.58.2
- Updates `pnpm-lock.yaml` with the new versions and their sub-dependencies

## [1.8.4](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.8.3...v1.8.4) (2026-04-12)

### Performance Improvements

* **build:** delegate file writing to esbuild (84a64e212a9dc7f309bb2dcbe74ffa990c06065b)
- Enables esbuild write option for direct-to-disk transpilation output
- Moves relative module specifier rewriting logic to FileManager
- Simplifies output plugin to only manage shebang executable permissions via chmod
- Adapts IIFE plugin to process metafile outputs instead of in-memory files
- Updates tests and mock helpers to align with file writing capabilities

* **dts:** optimize declaration bundler module resolution and graph traversal (59606c0ccfe54ac74068fe6ab8f6d26d7edd97b6)
- Optimizes module pattern matching by using Sets and RegEx arrays instead of iteration
- Refactors bundled specifiers state to use ReadonlySet for O(1) lookups
- Simplifies deduplication of non-mergeable imports using Sets
- Yields the event loop before cpu-intensive declaration bundling to prevent I/O blocking


### Miscellaneous Chores

* **perf:** add performance baseline documentation and benchmark script (3e897aaa7a35022b8d9ec1d4222448973eb57a2b)
- Adds documentation detailing performance baselines and architectures
- Introduces performance measurements log
- Adds quick reference for performance monitoring
- Introduces new benchmark script for running automated metrics collection
- Registers bench script in package.json

## [1.8.3](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.8.2...v1.8.3) (2026-04-11)

### Performance Improvements

* **core:** optimize build performance and decrease startup time (5cc35a8e0c6acc45dff38f6186e9f5b8f59ee8bf)
- use sets instead of arrays for faster lookups
- replace string concatenation with array joins
- replace object.keys with for-in loops
- cache regex patterns and avoid repeated compilations
- dynamically import esbuild and watchr to reduce startup time
- replace map/reduce chains with single loops for better performance


### Miscellaneous Chores

* **deps:** update dependency @types/node to ^25.6.0 (a99b720acf5c2d3ed4116605e66fbd0f0174259f)

## [1.8.2](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.8.1...v1.8.2) (2026-04-09)

### Bug Fixes

* **build:** add handling for modules where the export uses 'as' (d96f626e7329188e702cd32bd8ba028810647d06)

## [1.8.1](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.8.0...v1.8.1) (2026-04-09)

### Bug Fixes

* **iife:** ensure module exports are added to 'globalThis' (23933af3534c86b20ee364aae67e955d3cf374a6)
- change esbuild format from iife to esm to capture exports
- add wrapAsIife function to manually wrap esm content and assign exports
- execute esbuild per entry point to inline all dynamic chunks
- update tests to verify global export assignments and correct build options

## [1.8.0](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.7.5...v1.8.0) (2026-04-09)

### Features

* **build:** add support for esbuild plugins and iife output (b4ffefbf01e0b3c1bb017f9ce0f87608235c9a6b)
- add iife plugin to generate iife bundle
- add resolve-plugin to resolve string/tuple plugin options to plugin instances
- update type definitions for BuildOptions and create PluginReference type
- update json schema to support new plugin format and iife options
- register plugins during build


### Miscellaneous Chores

* **deps:** remove overrides from package.json and update watchr package (7d87c0b207a76a17c37fb10df2d1686d5f23713b)
* **deps:** update dependencies (142c13fff1425e477239ac7f8bdb0a8fcffd3c07)
- update @types/node to ^25.5.2
- update @typescript-eslint/eslint-plugin to ^8.58.1
- update @typescript-eslint/parser to ^8.58.1
- update @vitest/coverage-v8 to ^4.1.4
- update typescript-eslint to ^8.58.1
- update vitest to ^4.1.4
- update various transitive dependencies in pnpm-lock.yaml


### Tests

* **plugins:** add tests for iife and resolve plugins (63371ebd3652831ae168a1fbc18f32d2d436707b)
- add unit tests for iife plugin covering build options, entry point identification, virtual loader, and file output
- add unit tests for resolve-plugin utility covering pass-through, string, tuple references, and error handling
- add a test fixture for the iife plugin

## [1.7.5](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.7.4...v1.7.5) (2026-04-07)

### Bug Fixes

* **deps:** update vitest to latest to resolve CVE-2026-39363 (4bd805572667f2b5e778c19ac70e5971e27f0c08)
Updates vitest to the latest version to mitigate CVE-2026-39363 inherently through the natural dependency updates.


### Miscellaneous Chores

* **deps:** enforce latest esbuild and vite versions (2894d8dea77f3c8743854cdf56d839705ab604f8)
Overrides esbuild and vite transient dependencies. Ensures vitest allows the use of the latest esbuild version, as oxc does not support typescript decorators.

## [1.7.4](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.7.3...v1.7.4) (2026-04-06)

### Bug Fixes

* **typescript:** address regression where 'noEmit' would not catch all type errors (ece0de27a4e3019c3dfc437e40894b61a7ac04a3)
- collect syntatic, semantic, and declaration diagnostics independently when 'noEmit' is true
- emit correctly within 'noEmit' mode to guarantee the incrementally updated tsbuildinfo cache is correctly generated
- adjoin extensive test coverage evaluating diagnostic consistency against varied declaration violations


### Code Refactoring

* **types:** add explicit return types to support isolateddeclarations (ca0b2ee7757de487a5bf64d36fd346faf35adba4)
- add explicit return types to functions across constants, decorators, and internal libraries
- annotate return types on file manager, cache, logger, process manager, and path utilities
- ensure process manager exit handler properly invokes close on registered instances
- update typescript configuration to enable isolateddeclarations for the project

## [1.7.3](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.7.2...v1.7.3) (2026-04-04)

### Bug Fixes

* update esbuild and remaining dependencies (d9fd8e31d2598cc8efc657eb594cb7c8985767d8)
- update esbuild from ^0.27.4 to ^0.28.0
- update @types/node from ^25.5.0 to ^25.5.2
- update eslint from ^10.1.0 to ^10.2.0
- update pnpm-lock.yaml to reflect new dependency versions
- add stableTypeOrdering: true to tsconfig.json
- change moduleResolution: Bundler to module: preserve in tsconfig.json
- add clarifying comment about global regex usage in src/type-script-project.ts


### Miscellaneous Chores

* **docs:** remove AI generate document unrelated to the project (3f31ad1ce93deff047a859961514e3978633fc6a)

## [1.7.2](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.7.1...v1.7.2) (2026-04-01)

### Bug Fixes

* resolve regex state, circular dependencies, and path handling (321769cd3bf64bb3d40e06ae3b437d121dbe3fda)
- Remove global flags from regex constants to prevent stateful matching bugs
- Update regex usage in tests and environment variable expansion to avoid index issues
- Track visited paths in declaration-bundler to prevent infinite dependency loops
- Fix file watcher ignore logic to properly match specific directories
- Fix source maps generated by decorator metadata plugin to use relative paths


### Code Refactoring

* improve type definitions and utility names (dc21288c723217b678630371b6aacead82fef47c)
- Rename Function type to Fn to prevent conflicts with global Function type
- Rename PrettyModify type utility to Modify for concise naming
- Change typeReferences and fileReferences to ReadonlySet for better immutability guarantees
- Update DtsCompilerOptions paths array type from RelativePath to string


### Miscellaneous Chores

* **deps:** updated dev dependencies (4137a8cc6f79110297347a02a9b9fef32e35d865)
* update dependencies and release configuration (3f19d52c7f199ddbf4afcd91a1b52d79d6c25bd3)
- Add major release trigger for breaking changes in semantic-release config
- Update eslint-plugin-jsdoc to version 62.9.0
- Update transitive dependencies in lockfile

## [1.7.1](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.7.0...v1.7.1) (2026-03-29)

### Code Refactoring

* **bundler:** remove internal index files and improve declaration bundling (0299420b919a09fab5f3988124296e8105a21c7f)
- Updates package.json types and exports to point to type-script-project instead of index
- Removes src/index.ts and src/dts/index.ts files
- Updates test imports to reference declaration-bundler directly instead of via index
- Fixes declaration bundler to gracefully handle entry points without declaration files
- Updates declaration bundler to ensure the output directory exists before writing
- Refines declaration identifier conflict mapping to use Set for finalTypeExports
- Updates file-manager to skip processing and writing empty declaration files
- Removes internal Symbol.toStringTag from FileManager


### Styles

* update editorconfig indent size to 2 (e56b2b6dc13e4b53ff064db8a8b950cc1c6b23ae)
- Changes indent_size from 1 to 2 in .editorconfig

## [1.7.0](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.6.5...v1.7.0) (2026-03-27)

### Features

* **build:** add support for ES2025 ScriptTarget (2aecca9dc4ac67cd3e27021e34054a7c7552ebe9)
- Add `ES2025` targeting map for TS `ScriptTarget.ES2025` so newly produced esbuild configurations will honor it.


### Bug Fixes

* **dts:** infer reference types for node protocols and correct module mapping (03c4ec5859b3741b7f30d590b38ea9c729128eea)
- Add logic in the `DeclarationBundler` to automatically infer `/// <reference types="node" />` when `node:` protocol imports are merged in, so the generated `.d.ts` file remains self-contained.
- Stop stripping inline `type` keywords from import statements in the `DeclarationProcessor`, preserving them for `.d.ts` output correctness.
- Remove unused `inlineTypePattern` import due to removing the stripping logic.
- Fix minor property initialization order formatting in `DeclarationBundler`.
- Add testing specific to these fixes in `declaration-bundler.test.ts` and `declaration-processor.test.ts`.

* **env:** support dynamic process.env extraction in config values (9469b5963d9ac5c1473bf500e96baa841b04b586)
- Expand `process.env` references dynamically in ESBuild `define` objects to support runtime-bound values instead of just static strings.

* **release:** manually update the workspace file since pnpm can't seem to get it right (8795a7497ab9cc26991001ef09145f8d92097841)

### Code Refactoring

* **core:** simplify promise handling in TypeScript build configuration (e7b154ad9cf38347bf93cb3a48301753cead58e0)
- Remove intermediate `entryPointsPromise` variable and `.catch()` swallowing since rejection is natively handled when awaited later in the `build()` process.
- Improve the `tsbuildOptions` setup.

* **style:** remove explicit return types and clean up syntax (c306735aefb8ff4d4227f5bdaae21e7d0ed53f32)
- Remove redundant explicit return types from internal utility functions across several files (`constants`, `decorators`, `dts`, `file-manager`, `files`, `json`, `logger`, `paths`, etc.).
- Allow TypeScript to infer these return types automatically, reducing visual noise.
- Simplify closures to arrow functions or shortened arrow syntax where applicable.


### Documentation

* **EADDRINUSE:** add issue draft for WSL2 network issue (5f5ea0d31f6df8e85a4e586c5f8018a56e5b2702)
- Add a detailed bug report draft describing the `EADDRINUSE` issue that occurs on every single activation attempt when running under WSL2 with `networkingMode=Mirrored`.
- Include a minimal reproduction case that demonstrates the underlying Node.js `net.createServer().listen()` race condition in WSL2 mirrored networking.
- Provide expected behavior and output logs for the VS Code extension failure.
- Suggest a direct bind and instance retention fix instead of the current close-and-reopen approach.

* **README:** update isolatedModules and TS strict requirements (c4a491791b8ad9d90c909ce9a2f8d03e1aeb0521)
- Update the minimum supported TypeScript badge to `>=5.6.3`.
- Clarify that `isolatedModules` is strictly required due to the reliance on esbuild for transpilation.
- Remove the `strict` option note for newer TS versions since it is enabled by default in TypeScript 6.0+.
- Add an "Advanced Features" section explicitly explaining *why* `isolatedModules` is necessary for esbuild.


### Miscellaneous Chores

* **deps:** update package and lockfile dependencies (5a9f0623ffc63b42ddcdd7d2bc1882510f0a7d60)
- Update various devDependencies, including `typescript` to `^6.0.2` and related `@typescript-eslint` packages.
- Update `vitest` and coverage plugins to `^4.1.2`.
- Remove `@babel/plugin-proposal-decorators` and `@rolldown/plugin-babel` and replace Babel decorator handling in vitest config with a custom `esbuild` transformer.
- Add a `test:compat` script entry to test against 5 minor versions of TypeScript.
- Specify a peer dependency requirement for `typescript: >=5.6.3`.
- Modify `package.json` `types` field.
- Refresh and resolve `pnpm-lock.yaml` according to the new dependency state.

* **vscode:** set TS SDK path in settings (6e6622483d6648ba6cf283b362622665bd1dbede)
- Configure `.vscode/settings.json` to use the workspace `node_modules/typescript/lib` for the TypeScript language server.


### Tests

* **compat:** introduce multi-version TypeScript testing script (3ad98b8cc914d6e7c37237713b11568e97ef1bbf)
- Add a new compatibility test script `test-ts-compat.ts` that iterates through minor TypeScript versions dynamically.
- Conditionally add support for testing `ES2024` and `ES2025` script targets only if the installed version of TS contains them.
- Implement a comprehensive type-guard/API compatibility test in `typescript-compatibility.test.ts` to guarantee runtime API availability.
- Update `tsconfig.json` for tests with required strict compatibility changes.


### Continuous Integration

* **github:** add workflow for testing TypeScript compatibility (0c9bbbf8301ad66c4321fa9878169d66bbb1eda7)
- Create a new GitHub Actions workflow to run the test suite against multiple versions of TypeScript (5.6.3 to 6.0).
- Ensure backwards compatibility of the tools when run with older minimal supported TypeScript versions.
- Set up basic jobs utilizing `pnpm` and Node.js 24.

## [1.6.5](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.6.4...v1.6.5) (2026-03-21)

### Code Refactoring

* **bundler:** remove unused getModuleExports method (40be90ce03de5ada924ac6ac5d0966cceda7ade1)
- Remove dead private method getModuleExports from DeclarationBundler class


### Tests

* add json, incremental-build-cache tests and shared declaration fixtures (dadea76ceb2fa487124031bbef2b2532195a60dd)
- Add comprehensive tests for Json.parse and Json.serialize with primitives, arrays, and objects
- Add tests for IncrementalBuildCache covering restore, save, invalidate, isBuildInfoFile, and isValid
- Add tests for corrupt cache file handling, cache invalidation skipping restore, and round-trip save/restore
- Add shared declaration fixture file with reusable type definitions for bundler and processor tests
- Remove old build-cache.test.ts in favor of new incremental-build-cache.test.ts

* rewrite test suite with parameterized patterns and expanded coverage (dd30d901a7bcffcf743ae7bb91d6309377cdb49d)
- Rewrite text-formatter tests with it.each matrix patterns for formatting, color, bright, background, and bright background categories
- Rewrite paths tests with it.each matrix for isPath, add parse and isFile coverage, remove TestHelper boilerplate
- Rewrite logger tests with it.each matrices for isWrittenFiles/colorize/prettyBytes, remove memfs dependency, add header/separator/step/subSteps/EntryType tests
- Rewrite decorator-metadata plugin tests removing TestHelper dependency, simplify mock setup
- Rewrite external-modules plugin tests with it.each for bare specifiers and local paths, add packageName extraction tests
- Rewrite output plugin tests, add rewriteRelativeSpecifiers unit tests for extension-less and bare specifier handling
- Simplify process-manager tests by condensing redundant assertions and removing duplicate spy verifications
- Rewrite tsbuild CLI tests with it.each for --help/-h and --version/-v flags, group into describe blocks
- Expand type-script-project tests with triggerRebuild (rename, unlink, empty changes), close, handleBuildError (watch mode), resolveConfiguration (browser platform, entry point inference, invalid tsconfig, malformed package.json), getEntryPoints, and transpile (env expansion, esbuild warnings/errors, SWC decorator metadata plugin)
- Streamline integration tests with condensed fixtures and consistent Logger mock formatting
- Rewrite constants, declaration-bundler, declaration-processor, decorator, entry-points, errors, file-manager, and files tests with simplified patterns

## [1.6.4](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.6.3...v1.6.4) (2026-03-21)

### Bug Fixes

* **logging:** bypass formatting for empty error message arrays (7ced5ad268029ee763bafdfeda405c50faec8ad3)
- Check for messages length before invoking the format function
- Preclude unnecessary iteration over empty diagnostic outputs
- Prevent empty lines from being emitted to the console log stream


### Performance Improvements

* **plugins:** optimize build plugins and file operations (d5669224bff868001baf43a99efb409ec33d521e)
- Cache SWC transformFile reference lazy-loaded for decorator metadata
- Build reusable O(1) matchers for external modules string and RegExp patterns
- Extract package names properly handling scoped and unscoped module paths
- Cache shared TextEncoder and TextDecoder instances for output generation
- Preserve shebangs and set correct execute permissions on output scripts
- Optimize extension rewriting to only trigger string replacements when modified


### Miscellaneous Chores

* **deps:** update watchr and eslint dependencies (619d559159bb358cef75b36e99223999a0c6da57)
- Update @d1g1tal/watchr package to version 1.0.4
- Update eslint package to version 10.1.0
- Synchronize pnpm-lock.yaml with new dependency versions
- Update typescript-eslint plugin and parser dependencies in lockfile

## [1.6.3](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.6.2...v1.6.3) (2026-03-18)

### Bug Fixes

* updated regex to allow minified output to have the proper extensions in the imports (23ab153ec4e1e07a10a4c21b692491031557f03b)

## [1.6.2](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.6.1...v1.6.2) (2026-03-18)

### Bug Fixes

* **compiler:** rewrite relative specifiers to include .js extension (39bc1a19d6d79cebb298e7717435591099f47c11)
- Add relativeSpecifierPattern to detect bare relative imports
- Implement rewriteRelativeSpecifiers to append .js for ESM Node resolution
- Apply rewriteRelativeSpecifiers before writing files in FileManager
- Update fileMapper in output plugin to rewrite JS contents


### Miscellaneous Chores

* **workspace:** update workspace configurations and metadata (af85d4d72aa726a9f1d2b5ef60dc2e3beae8318c)
- Remove FORCE_JAVASCRIPT_ACTIONS_TO_NODE24 from github actions CI
- Add compiler, type-checking, and library keywords to package.json
- Format babel preset plugins array in vitest.config.ts
- Disable typecheck in vitest configuration explicitly

## [1.6.1](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.6.0...v1.6.1) (2026-03-18)

### Bug Fixes

* **test:** workaround vitest 4.1 decorator regression (e018d99561fad324f4f8c73bf34fd6b4fcd881e5)
- add @rolldown/plugin-babel and @babel/plugin-proposal-decorators to devDependencies
- update vitest.config.ts to transform decorators using babel
- introduce tests/tsconfig.json for test environment typing
- bump typescript-eslint and @types/node dependencies
- sync pnpm-lock.yaml with updated dependencies


### Miscellaneous Chores

* **pkg:** update package manager and project scripts (57a0ff3aa552d49aa56745bd0179ee245fd70ac7)
- bump pnpm packageManager field to 10.32.1
- include CHANGELOG.md in the list of published files
- remove deprecated prepare script
- add test:watch convenience script for vitest

* **style:** add editorconfig (55d07cb8090f6874e7f16a5c7943309e6ade8f64)
- establish consistent coding styles across the workspace
- configure standard indents, charsets, and newline rules


### Continuous Integration

* force actions to use Node.js 24 (9eaac47d702c40ce9d8aeb7b7e6d990ccfa3b51d)
* updated actions to latest versions (a5a7b0f36420cad83192fca489c5ff9bc376b9d7)
* upgrade github actions runner versions (b9ed4f72294dee56713155623b016fc4951c8931)
- bump actions/checkout to v6
- bump pnpm/action-setup to v5
- bump actions/setup-node to v6
- enforce using latest npm globally in publish workflow

## [1.6.0](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.5.0...v1.6.0) (2026-03-12)

### Features

* **logger:** add ANSI-safe header width and styled build banner (6dd2e72306dcc29998b2a1900c51e044d5cd0b9a)
- Fix header box width calculation by stripping ANSI escape codes before measuring message length
- Add TextFormat import to TypeScriptProject for use in the build header
- Prefix build header message with a styled blue TS logo
- Rename logPerformance label from 'Process Declarations' to 'Bundle Declarations'
- Update logger subSteps test to cover filtering behaviour and new PerformanceSubStep shape
- Add test case asserting nothing is logged when all steps are below the threshold


### Bug Fixes

* **incremental:** prevent false change detection on .tsbuildinfo writes (8cb4d9631336d1a2a4401da0b1bcdacdc873bb6a)
- Remove forced declarationDir: undefined override from compiler option overrides
- Remove corresponding type entry from CompilerOptionOverrides
- Move hasEmittedFiles tracking inside the non-buildinfo branch of fileWriter so only real output files (not .tsbuildinfo) set the flag
- Return true from the hasChanged check when declaration:false is set, ensuring esbuild always runs when declarations are disabled
- Add test verifying that writing only .tsbuildinfo does not set the emitted flag
- Update existing incremental no-changes test to properly simulate a prior build with cached declarations
- Update test asserting esbuild is always invoked for declaration:false projects
- Remove outdated declarationDir override test
- Remove outdated test asserting esbuild was skipped for declaration:false incremental builds
- Add incremental: false to basic build integration tests to keep them hermetic


### Performance Improvements

* **logger:** filter sub-steps below 5ms to reduce build output noise (fe37d375ca8f3ee79f3c1602cc0240f0d6aefd94)
- Add ms field to PerformanceSubStep type to carry the raw numeric duration
- Update addPerformanceStep to accept a number and derive the formatted string internally
- Update TypeScriptProject.elapsed() to return a number instead of a pre-formatted string
- Update all call sites to pass numeric millisecond values
- Filter out sub-steps with ms < 5 before logging; return early if nothing remains
- Update tests to reflect the new numeric API and updated PerformanceSubStep shape


### Documentation

* update runtime requirements, watchr link, and exports docs (5fe88a82785f56743f82e68622e9986924444b10)
- Bump minimum Node.js requirement from 20.16.0 to 22+ in README and copilot instructions
- Bump minimum pnpm requirement from 9+ to 10+ in copilot instructions
- Update watchr link in README to point to the correct fork repository
- Update exports condition list to include node and module conditions
- Remove stale Performance Notes and Testing Gaps sections from copilot instructions


### Miscellaneous Chores

* **deps:** update dependencies (3b4a3acacd4306e9110b1d1858ce2e43326c8c31)

### Build System

* **deps:** bump esbuild, vitest, and related packages (4f10321b7772e0ea6c94faa86d38f3156d3a0f7b)
- Upgrade esbuild from 0.27.3 to 0.27.4
- Upgrade vitest and @vitest/* packages from 4.0.18 to 4.1.0
- Upgrade @vitest/coverage-v8 from 4.0.18 to 4.1.0
- Upgrade eslint-plugin-jsdoc from 62.7.1 to 62.8.0
- Add convert-source-map 2.0.0 as new transitive dependency
- Upgrade ast-v8-to-istanbul from 0.3.12 to 1.0.0
- Upgrade es-module-lexer from 1.7.0 to 2.0.0
- Upgrade std-env from 3.10.0 to 4.0.0
- Upgrade tinyrainbow from 3.0.3 to 3.1.0
- Update pnpm-lock.yaml to reflect all dependency changes
- Remove prepublishOnly script from package.json

## [1.5.0](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.4.1...v1.5.0) (2026-03-08)

### Features

* **compiler:** always inject 'node' into compiler types (04f1e680dc9a8a76458fd82831f007463588fa6b)
- Merges 'node' into the resolved types array when building the TypeScript incremental program, using a Set to deduplicate
- User-specified types from tsconfig and tool options are preserved and merged, so 'node' is always present without overwriting other entries

* **compiler:** force declarationDir to undefined in overrides (f1fd8efb22658cedf75f296567fc96af618731c8)
- Adds declarationDir: undefined to CompilerOptionOverrides type and constant so .d.ts output always goes to outDir, making declaration files reliably discoverable by the bundler regardless of user tsconfig settings
- Updates the constants test to assert declarationDir is undefined in the overrides object


### Documentation

* update minimum node.js version to 22+ (39e4a319afe4718b052ee2170583e9a928c2dc8a)
- Updates the README description to reflect that the tool targets Node.js 22+ instead of the previously stated 20.16.0+


### Miscellaneous Chores

* **ci:** update the noode version for the README.md badge and packageManager pnpm version (89467c98966ea232fc015df8c6e5fbcaeb327b55)
* **docs:** moved quick start section after installation and fixed some spelling errors (ea23a1a3e2a576c73caaa79514db3306576cd1fd)
* **docs:** update the incremental builds section (9a971879a09a48ffb91177a34a3b9daaa8046f38)

### Tests

* **compiler:** add tests for declarationDir and types overrides (a5ba00a8ed1190ff531e1dbb0af4db8880bbb18f)
- Adds a test asserting declarationDir is overridden to undefined even when set in tsconfig
- Adds a test asserting types defaults to include 'node' when not specified in tsconfig
- Adds a test asserting user-specified types are merged with the 'node' default
- Adds a test asserting 'node' is not duplicated when the user already includes it
- Adds a @types/node stub in the memfs test environment to prevent TS2688 errors during test runs where node_modules is unavailable
- Fixes mock type casts to use 'as unknown as Diagnostic' for stricter TypeScript compatibility
- Changes private transpile() call in a test to use bracket access to avoid visibility errors

## [1.4.1](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.4.0...v1.4.1) (2026-03-08)

### Bug Fixes

* **ci:** drop node 20 and fix publish git checks (3ff1b239fcc1f7d2d0814bc59d3a61632671e043)
- Removes Node.js 20 from the CI test matrix, keeping only 22 and 24 as actively tested versions
- Adds --no-git-checks to the publish command to prevent pnpm from blocking the release due to git state checks in the semantic-release automation context

## [1.4.0](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.3.2...v1.4.0) (2026-03-08)

### Features

* **cache:** add isValid() to BuildCache interface (2987352e2391ccf62c032e68ee668468cd18ddf0)
- Adds isValid() method to IncrementalBuildCache returning !this.invalidated
- Adds isValid(): boolean to the BuildCache interface with JSDoc
- Adds missing JSDoc comments to other BuildCache interface methods
- Fixes incremental build header label to only show when cache is actually valid


### Documentation

* expand Quick Start section in README (c31223b8296100af4899fcdec468580b5fe72a4f)
- Adds minimal config example showing no tsbuild section is needed
- Adds noExternal usage example for bundling a specific package
- Adds preferred incremental tsconfig setup with annotated options
- Adds preferred non-incremental tsconfig setup for CI environments
- Clarifies entry point inference and external dependency defaults


### Build System

* update package metadata, deps, and release config (f203cf1611b337509e1f8c30d3b3ff9aebd28f1e)
- Reorganizes package.json field order, grouping author/license/homepage/repository/bugs/maintainers/engines/publishConfig near the top
- Adds maintainers field with name and email
- Adds README.md and LICENSE to published files list
- Moves keywords field to end of package.json
- Updates release commands in .releaserc.json to use pnpm with lint and build steps before pack
- Switches publishCmd to pnpm publish --provenance
- Reorders tsconfig.json compiler options for clarity, groups isolated/verbatim options, moves lib after noUncheckedIndexedAccess, removes moduleDetection: force
- Bumps @types/node, eslint, and memfs dev dependencies to latest minor versions
- Updates pnpm-lock.yaml to reflect all dependency version changes

## [1.3.2](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.3.1...v1.3.2) (2026-03-01)

### Bug Fixes

* updated the entry point inferrence handling message to be more helpful (eeddaaab6faf553098cbf0e85ecd9f0c05d22718)

### Tests

* remove test coverage (6f2ba17ce701d2b37232ab0f8fb64f4891557bee)

## [1.3.1](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.3.0...v1.3.1) (2026-03-01)

### Bug Fixes

* **entry-points:** Resolves conditional exports (65a5d4835ba51e906422982ad1e4d1ba83eeae94)

### Documentation

* updated readme to include tsdown in the tool comparison section (ad3f38a38d05314aabbcc10bba1e55856b50086d)

### Miscellaneous Chores

* **repo:** Updates ignore and README badges (9bdd6ce61a2f97b92ede9f118df7b20aaabb0074)

## [1.3.0](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.2.5...v1.3.0) (2026-02-28)

### Features

* **logger:** add sub-step tree logging to performance output (2a775ca35d4b3524d2862f6e3b5e15040c2efb55)
Introduces timed sub-step display beneath each build step in the
performance log, making it easy to see where time is spent within a
single decorated method.

- Adds PerformanceSubStep type and exports it from the public types index
- Extends PerformanceEntryDetail to carry an optional steps array
- Adds Logger.subSteps() with tree-style ├─/└─ formatting and aligned columns
- Adds module-level pendingSteps buffer to the performance decorator
- Exports addPerformanceStep() so callers can register sub-steps during a decorated call
- Flushes pending steps into the measurement detail inside the measure decorator
- Calls Logger.subSteps() from the observer when steps are present
- Adds unit tests for Logger.subSteps() alignment and single-item edge case
- Adds unit test verifying sub-step attachment and observer rendering
- Updates Logger mock in all affected test files to include subSteps

* **type-script-project:** add per-phase timing to type-check step (acaf8a0c432bb9d340f2441a59577153c7d67ade)
Instruments the three distinct phases of a type-check cycle with
sub-step performance marks so the log shows exactly where build
time is being spent.

- Imports addPerformanceStep and the perf_hooks performance API
- Wraps emit, diagnostics collection, and finalize with performance marks
- Adds a private static elapsed() helper to compute and format duration from a named mark
- Updates finalize() call-site to drop the now-unnecessary await


### Performance Improvements

* **file-manager:** defer emit work and make cache saves async (afe576b5969c7088ccfd77a22e6cd0b6555e1974)
Reduces time spent inside TypeScript's synchronous emit() call by
deferring declaration pre-processing and .tsbuildinfo I/O to a
separate step after emit() returns. Cache persistence becomes a
fire-and-forget promise, unblocking the current build's parallel
phases.

- Buffers raw declaration text and .tsbuildinfo content in fileWriter instead of processing synchronously
- Introduces processEmittedFiles() to run AST creation and pre-processing after emit
- Changes finalize() from async to sync; starts a background save promise
- Adds flush() to await any in-flight background I/O when needed
- Updates initialize() and close() to handle pending save state correctly
- Removes the unused synchronous sys import from typescript
- Updates JSDoc to reflect the deferred processing model
- Removes await from all finalize() call-sites in tests
- Adds explicit finalize() calls in tests that inspect declaration files directly
- Adds await flush() in tests that read cache state from a second instance

## [1.2.5](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.2.4...v1.2.5) (2026-02-28)

### Bug Fixes

* **decorator-metadata:** make @swc/core a true optional dep (69d35717e6f941cf9591097629b51858d3d282f0)
The static import of @swc/core was removed in an earlier commit that
made it an optional peer dependency, but the plugin still used a
static import at the top of the file, causing the now-working
type-checker to surface a TS2307 resolution error.

Converts the import to a dynamic import inside the onLoad callback so
it is only resolved when the plugin is actually used. Adds a minimal
ambient module declaration so TypeScript can resolve the shape of the
dynamic import without requiring @swc/core to be installed.

Changed files:
- src/@types/swc.d.ts
- src/plugins/decorator-metadata.ts

* **type-check:** include semantic diagnostics in type-check (2a3400a73aef2a6b6ac6c3e29ad56369c666ea6a)
Previously, only emit-phase diagnostics were checked, causing all
semantic errors (e.g. TS2307, TS2322) to be silently ignored.

Fixes this by explicitly calling getSemanticDiagnostics() and merging
the result with emit diagnostics before checking for errors.

Changed files:
- src/type-script-project.ts
- tests/type-script-project.test.ts

## [1.2.4](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.2.3...v1.2.4) (2026-02-28)

### Code Refactoring

* **deps:** remove @swc/core optional dependency (6eeff9af10e8e0ca469699cccd580127c5160df5)
- Removes @swc/core and @swc/types as optional dependencies from package.json
- Updates pnpm-lock.yaml to drop all @swc/* package entries and snapshots
- Bumps pnpm packageManager version to 10.30.3
- Rewrites README introduction to clarify the tool's purpose and tone
- Adds TC39 standard decorators as a first-class supported feature with no extra dependencies
- Splits legacy decorator metadata into its own feature bullet, noting @swc/core must be installed manually
- Replaces the three-phase build description with a clearer two-phase explanation
- Adds a Quick Start section showing the minimal tsconfig.json setup and how to run a build
- Simplifies installation instructions by removing the --no-optional flag example
- Adds an explicit note that @swc/core will never be installed automatically
- Expands the Configuration section with an explanation of how tsconfig.json compilerOptions are honoured automatically
- Adds a comment to the entryPoints example clarifying that entry points can be inferred from package.json
- Adds a CLI usage note clarifying global vs local install invocation
- Adds a dedicated Incremental Builds section documenting both caches, the .tsbuild/ directory, and the --force and --clearCache flags
- Rewrites the Decorator Metadata section to lead with TC39 standard decorators and move legacy decorator metadata to a secondary subsection
- Clarifies that the build fails with a helpful message if @swc/core is missing when emitDecoratorMetadata is set
- Corrects the parallel processing performance note to accurately describe declaration bundling and transpilation running in parallel after type checking
- Fixes the circular dependency warning description to say tsbuild continues rather than just emitting a warning
- Updates the Limitations section to remove the Experimental label and improve the plugins limitation description
- Updates the comparison table to split decorator support into TC39 and legacy rows
- Changes the license from ISC to MIT
- Removes the closing disclaimer recommending tsup for production use

## [1.2.3](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.2.2...v1.2.3) (2026-02-25)

### Bug Fixes

* **deps:** update minimatch (958d33ffed3a53997b260afe6e2dc40b9553681a)

## [1.2.2](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.2.1...v1.2.2) (2026-02-25)

### Bug Fixes

* **build:** log configuration errors before exiting (7a2497ae68be5924f19c61aab3936d0f0805453a)
ConfigurationError was being thrown but never logged, leaving the user
with no visible feedback about what went wrong during the build.

- Handles ConfigurationError separately from other BuildError subclasses
  in the build error handler
- Logs the error message via the logger before setting the exit code
- Clarifies the comment for TypeCheckError and BundleError, which are
  already logged at the point they are thrown

* **entry-points:** use file stem instead of package name for root export (f641c1f0f6e20d79ac9566297b204458d4c37699)
Previously, the root export ('.') used the unscoped package name as the
entry point key, which could conflict with bin entries and was
unpredictable when the source file name differed from the package name.

- Adds a `stemOf` helper to extract the filename stem from a path
- Uses the file stem of the resolved source path as the entry key for
  the root export ('.') and for string exports
- Non-root subpath exports continue to use the subpath-derived name
- Fixes a bug where bin entries with different names were silently
  dropped because they collided with the package-name-based export key


### Tests

* **entry-points:** update tests to reflect file-stem entry naming (38c296d1441ecfb435e6b7fd69493ab936be11fc)
Follows up on the change that uses file stems instead of package names
for root export entry point keys.

- Updates all test expectations that previously expected the unscoped
  package name (e.g., 'my-pkg') as the root entry key to now expect the
  file stem (e.g., 'index')
- Renames a test to better describe the new behaviour of combining
  exports and bin when their names differ
- Adds a new test that mirrors the real-world tsbuild package layout,
  where exports '.' resolves to index.ts and bin resolves to tsbuild.ts,
  verifying both are included as separate entries
- Adds a missing `name` field to a test fixture that requires it
- Updates a test description to reflect that file stem is used for root
  exports while subpath names are used for other exports

## [1.2.1](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.2.0...v1.2.1) (2026-02-25)

### Bug Fixes

* **paths:** return false for non-existent paths in type checks (393856cfff44dedffa1e63b3f5fa5a9b3863d023)
- Handle ENOENT in isDirectory and isFile instead of throwing
- Re-throw any unexpected errors to preserve error visibility
- Update JSDoc to document non-existence behavior
- Add unit tests covering existing directory, existing file, and non-existent path cases for both methods
- Mock node:fs and node:fs/promises with memfs for isolated in-memory testing

* **type-script-project:** validate entry points exist and suppress unhandled rejection (758be0311f505f9f0417036912a35a186dfa96fc)
- Throw a ConfigurationError when an entry point path does not exist as a file or directory
- Suppress the unhandled rejection warning on the entry points promise since the rejection is handled when awaited in build()
- Inline a single-use variable in dependency path parsing for clarity
- Remove stale commented-out entry points from tsconfig.json
- Add a test asserting that a missing entry point causes exit code 3 during build

## [1.2.0](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.1.3...v1.2.0) (2026-02-24)

### Features

* **entry-points:** add unscoped name support and drop .mjs mapping (d11c55e994b6ca780b52e67ad7c8c6dda26c8a9b)
- Removes .mjs and .d.mts from the output-to-source extension map since the project is ESM-only and only emits .js
- Adds an unscope() helper to strip npm scope prefixes (e.g. @scope/pkg → pkg) so scoped package names produce clean entry point keys
- Applies unscoping when deriving entry point names from the root export (.) and when using package.json name as a fallback key
- Enables tsconfig.json to rely on auto-inferred entry points by commenting out the explicit entryPoints config, exercising the zero-config path


### Code Refactoring

* **type-script-project:** remove unused packageJson field (96c5659ac9e9617feea3454414880b8ebb23f466)
- Drops the cached packageJson instance field that was read but never used outside of the dependency resolution method
- Simplifies the class by eliminating unnecessary state that was populated as a side-effect of reading dependencies


### Documentation

* update README with new features and revised benchmarks (2f3141830cca6d7dc3d2ecea5efae87a6cdd56a6)
- Documents the zero-config entry point auto-inference feature including resolution order and constraints
- Documents circular dependency detection behavior in the declaration bundler
- Adds the zero-config entry point feature to the feature highlights list
- Updates build time benchmarks to reflect current measured performance


### Miscellaneous Chores

* consolidate agent guidelines into copilot-instructions (0830c1c47b583fac5ce3d472f52694cc073b1f33)
- Removes the standalone AGENTS.md file to reduce documentation fragmentation
- Inlines the core principles, coding rules, testing rules, and workflow rules directly into .github/copilot-instructions.md
- Condenses verbose guidelines into concise bullet points while preserving all essential constraints
- Ensures Copilot and other agents read a single authoritative source of truth

* **release:** make all commit types visible in changelog (f884bcf888927bb9c273aa52962de1cd742b91c3)
- Removes the hidden:true flag from docs, style, chore, test, build, and ci commit types in .releaserc.json
- All commit types will now appear in generated changelogs regardless of semantic-release conventions


### Tests

* **entry-points:** update tests for .mjs removal and scoped names (1eba92d4ed914182bf0445684ec415c17b4dba7b)
- Removes test cases for .mjs and .d.mts extension mappings that no longer exist in the source
- Updates the module field fallback test to use .js instead of .mjs
- Corrects the expectation for .mjs exports to be undefined (unmappable) rather than resolving
- Adds a new test covering scoped package name stripping across exports, bin, and the root export key

## [1.1.3](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.1.2...v1.1.3) (2026-02-24)

### Bug Fixes

* **dts:** improve circular dependency detection with full cycle path (b5bbb2bf6028eca05cdf13d6d7eb24058917a0f6)
- Tracks the current visit stack so the exact cycle can be reconstructed
- Reports the full chain of modules involved in the cycle instead of just the entry point
- Properly cleans up visiting state and stack when a module is not found
- Updates the test assertion to verify the full cycle path is reported

## [1.1.2](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.1.1...v1.1.2) (2026-02-24)

### Bug Fixes

* **bundler:** flatten qualified names from bundled namespace imports (883c4a4e47df1d2de7e91e549e37cae0c09753e8)
- Adds tracking of namespace aliases created from bundled `import * as Alias` statements
- When a bundled module is inlined, its namespace import is stripped, so all `Alias.X` qualified references must be rewritten to plain `X` to avoid broken output
- Fixes identifier re-insertion bug where the rename visitor was walking import/export declarations that had already been removed via magic.remove(), causing overwrite() to reinsert removed text and produce corrupted output like `};Json$1JsonPrimitive$1`
- Restricts the rename visitor to declaration statements only, skipping import/export declarations
- Imports two new TypeScript AST helpers needed for the above fixes

## [1.1.1](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.1.0...v1.1.1) (2026-02-24)

### Bug Fixes

* **dts:** correct scoped package name in DTS output (9c40f48a896d5dab7d05c130eb624d288d0f6967)
Two bugs caused scoped npm package imports (e.g. `@d1g1tal/watchr`) to be
emitted as unscoped names (`watchr`) in the bundled declaration output.

- Race condition in `IncrementalBuildCache`: `loadCache()` starts reading
  the cache file asynchronously in the constructor, but `invalidate()` is
  called afterward; the I/O read could complete before `rmSync` deleted the
  file, so stale cache data was returned by `restore()` even after
  `--clearCache`; fixed by adding an `invalidated` flag that makes
  `restore()` bail out immediately when set
- Ambiguous path matching in `sourceToDeclarationPath`: when both a stale
  cache entry (`dist/src/@types/index.d.ts` from an old build) and the
  correct current entry (`dist/@types/index.d.ts`) exist in
  `declarationFiles`, the stale one (inserted earlier from `restore()`) was
  returned first; fixed by selecting the match with the shortest relative
  path since TypeScript strips `rootDir` from output paths
- Add test for the `invalidated` flag race-condition fix in
  `tests/build-cache.test.ts`
- Add test for shortest-path preference in
  `tests/declaration-bundler.test.ts`

## [1.1.0](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.0.3...v1.1.0) (2026-02-24)

### Features

* **entry-points:** infer entry points from package.json when none configured (a3c73da481e4e59416e2f6e4483e932c525d0968)
- add src/entry-points.ts with inferEntryPoints() that reverse-maps output paths
  from exports, bin, main, and module fields back to source files
- add PackageJson type covering exports, bin, main, module, dependencies,
  and peerDependencies fields
- integrate inferEntryPoints into TypeScriptProject.readConfiguration() so
  projects with no explicit entryPoints config auto-infer from package.json
- update schema.json markdownDescription for entryPoints to document the
  auto-inference behaviour
- replace ProjectDependencies with PackageJson in getProjectDependencyPaths()
  and cache the parsed package.json on the instance for reuse
- add tests/entry-points.test.ts covering all inference paths


### Bug Fixes

* **dts:** fix modifier removal eating next token's leading character (7a0f90321ca00879557ec55e2464b72d97bfe528)
- replace hard-coded '+ 1' offset in fixModifiers with a call to the
  existing getTrailingWhitespaceLength() helper so that only actual
  whitespace after the modifier keyword is consumed, not the first
  character of the following token
- add tests covering export modifier at end of line, export default, and
  export with multiple trailing spaces

* **dts:** separate external declarations, fix rename collisions, warn on circular deps (5daeb0a227b502a6fda29f24d756dfc1f1fb7df6)
- introduce externalDeclarationFiles Map separate from declarationFiles so
  externally-resolved node_modules .d.ts files never pollute the project map
- update moduleResolutionHost.fileExists and readFile to check both maps
- store disk-loaded external declarations in externalDeclarationFiles instead
  of declarationFiles to prevent memory accumulation across entry points
- add clearExternalFiles() method and call it after all bundling completes to
  free memory used by externally-resolved declarations
- expand buildDependencyGraph and topological-sort visit() to look up cached
  declarations in both maps
- fix rename collision detection: iterate with an incrementing suffix and
  skip candidates already present in declarationSources instead of always
  using sequential indices
- emit a Logger.warn() message when a circular dependency is detected rather
  than silently returning
- replace TODO comment on posix.normalize with an accurate explanation
- add tests for circular dependency warning, rename collision avoidance,
  and external-file cleanup path

* **errors:** make UnsupportedSyntaxError extend BundleError with exit code 2 (ee239c97a05b0f2fb58e911ab83cd90519ffd3b8)
- change UnsupportedSyntaxError base class from Error to BundleError so
  it carries exit code 2 and participates in the standard error hierarchy
- set this.name to 'UnsupportedSyntaxError' for correct identification
  after instanceof checks across prototype chains
- update JSDoc to clarify it is thrown during DTS processing
- add test asserting instanceof BundleError, instanceof BuildError,
  exit code 2, and correct name

## [1.0.3](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.0.2...v1.0.3) (2026-02-24)

### Bug Fixes

* **build:** fix --force flag, new-file watch handling, and minor correctness issues (c005d19c406aafd44c54836f4ca38026f72a2ba5)
- Fixes the `--force` flag being silently ignored when incremental
  TypeScript reports no changed files; reorders the condition so `force`
  independently bypasses the `filesWereEmitted` gate
- Fixes newly added source files being silently dropped during a watch
  rebuild by adding a `FileEvent.add` handler that appends the path to
  `rootNames` when not already present
- Passes `configFileParsingDiagnostics` when recreating the incremental
  program so config-level errors are surfaced rather than swallowed
- Removes a stale `compilerOptionOverrides` spread that was clobbering
  user-provided compiler options
- Caches the package.json dependency read as a lazy promise to avoid
  repeated file reads across multiple calls
- Adds tests covering the --force bypass and the new-file rootNames
  insertion, including a guard against duplicate entries

* **dts:** fix identifier rename whitespace bug and optimise directory lookups (1321f065be435d37cfd524e2bd11908e4c57c5db)
- Fixes a bug where renaming conflicting exported identifiers consumed
  leading trivia (whitespace), turning `type Options` into `typeOptions$1`;
  replaces `node.pos` with `node.getStart()` which excludes trivia
- Removes an erroneous `isModuleBlock` recursion in identifier collection
  that could cause duplicate or mis-scoped renames, and drops its import
- Replaces the O(n) linear scan on every `directoryExists` call with an
  O(1) pre-computed `Set` of all ancestor directory paths, built once
  after declaration files are loaded
- Removes the fragile on-demand lazy loading of external declaration files
  from within the import-resolution loop
- Replaces the manual collect-sort-apply transformation pattern in
  `postProcess` with direct `MagicString` edits during the AST walk,
  removing the `CodeTransformation` type and its reverse-order comparator
- Adds a regression test for the whitespace-preservation fix


### Code Refactoring

* clean up dead code and simplify type constraints (3ccfd81f146b968ed1e4af46971927261a9eea36)
- Relaxes overly strict self-referential generic constraints on
  `TypedFunction` and `OptionalReturn` to use a simpler upper bound,
  eliminating circular constraint errors
- Removes unused recursive JSON utility types (`JsonArray`, `JsonObject`,
  `JsonValue`) that were never consumed outside the type file
- Removes the `NodeType` string-literal constant and its export, which
  was dead code left over from an earlier ESTree-based AST walking approach
- Removes its corresponding test coverage
- Updates the debounce module to drop the now-unnecessary `TypedFunction`
  import and inlines a more precise constraint directly on the method

## [1.0.2](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.0.1...v1.0.2) (2026-02-24)

### Bug Fixes

* **ci:** attach npm package tarball to github release (b0c0c49a868eabf7da9d86608c8d53f6056cb201)

## [1.0.1](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.0.0...v1.0.1) (2026-02-24)

### Bug Fixes

* **ci:** add registry-url to setup-node for trusted publisher OIDC (420d5200bf0685b57d2713fe59bebae49981fdfe)
* **ci:** use exec plugin for npm publish to support trusted publishers (89efe130d17d417962a3b27735990629343ee11c)

# Changelog

## 1.0.0 (2026-02-16)


### Features

* initial release ([8a49106](https://github.com/D1g1talEntr0py/tsbuild/commit/8a49106dcc03c911b1670ed07e86c29717007a26))
