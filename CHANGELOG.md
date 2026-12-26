# Changelog

All notable changes to this project are documented here.
## [4.0.4](https://github.com/D1g1talEntr0py/tsbuild/compare/v4.0.3...v4.0.4) - 2026-12-26

### Bug Fixes
* **schema:** update pnpm workspace configuration and schema.json ([d6f45d7](https://github.com/D1g1talEntr0py/tsbuild/commit/d6f45d71b179922917870857a58794fcf9118934))
* **tests:** add AJV validation for output styles in schema tests instead of testing the internal structure which is completely pointless ([0290ac4](https://github.com/D1g1talEntr0py/tsbuild/commit/0290ac4ed9cb73d983b264cabebfb63089f5f684))
## [4.0.3](https://github.com/D1g1talEntr0py/tsbuild/compare/v4.0.2...v4.0.3) - 2026-12-23

### Bug Fixes
* **release:** wait for successful ci before publishing ([a9540a8](https://github.com/D1g1talEntr0py/tsbuild/commit/a9540a8c1fbd23320586222838ca27373b635938))
* **release:** avoid broken pipe when validating package contents ([f2bd207](https://github.com/D1g1talEntr0py/tsbuild/commit/f2bd20705043a0fa6813a9e332675fc64d323e4b))

### Chores
* **release:** 4.0.3 [skip ci] ([ee9a87e](https://github.com/D1g1talEntr0py/tsbuild/commit/ee9a87ead631183026d102038e87c02051767e2d))

### Code Refactoring
* **guards:** pass compilation strategies directly ([94f3ae1](https://github.com/D1g1talEntr0py/tsbuild/commit/94f3ae1a90888bd61b505c9f40df8b1a369ed5f5))

### Build System
* **tooling:** update dependencies and enable eslint project service ([baea0cf](https://github.com/D1g1talEntr0py/tsbuild/commit/baea0cf1a8d0813b1826fb71df8bbbdba42141db))

### Continuous Integration
* **release:** migrate publishing to git-cliff ([f622cd9](https://github.com/D1g1talEntr0py/tsbuild/commit/f622cd975d54762e14025c5aeec54f29fac0410e))
## [4.0.2](https://github.com/D1g1talEntr0py/tsbuild/compare/v4.0.1...v4.0.2) - 2026-12-20

### Bug Fixes
* **tests:** update UnsupportedSyntaxError test to correctly truncate long node text ([0d2f94e](https://github.com/D1g1talEntr0py/tsbuild/commit/0d2f94e12d6b9dba4f6c200ca1beadcdb7dea3a5))

### Chores
* **release:** 4.0.2 [skip ci] ([1a5462c](https://github.com/D1g1talEntr0py/tsbuild/commit/1a5462cfa78791b2306acb6705d05aff09335eaa))
## [4.0.1](https://github.com/D1g1talEntr0py/tsbuild/compare/v4.0.0...v4.0.1) - 2026-12-20

### Bug Fixes
* **benchmark:** update tool selection to use literal names and enhance smoke check description ([4490a96](https://github.com/D1g1talEntr0py/tsbuild/commit/4490a96a60ad11e142e5e01271999600ac87f7a0))

### Chores
* **release:** 4.0.1 [skip ci] ([edb85d7](https://github.com/D1g1talEntr0py/tsbuild/commit/edb85d7098a93d9763069b55c21634ad33aabc4f))
## [4.0.0](https://github.com/D1g1talEntr0py/tsbuild/compare/v3.2.0...v4.0.0) - 2026-12-20

### Breaking Changes
* **core:** migrate build pipeline to TypeScript 7 snapshots ([a500ad8](https://github.com/D1g1talEntr0py/tsbuild/commit/a500ad8fad0a4298edc78f1970c8c4cf2fc0945c))
  * Require TypeScript >=7.1.0-0; TypeScript 5 and 6 are no longer supported.
* **build:** remove cross-process build caching ([8978088](https://github.com/D1g1talEntr0py/tsbuild/commit/8978088c42132f30c3dfbc7bba745b43c2cc0698))
  * Remove --force/-f and --clearCache/-c; non-watch builds always type-check and emit when output is enabled.
* **core:** migrate build pipeline to TypeScript 7 snapshots ([88a19ad](https://github.com/D1g1talEntr0py/tsbuild/commit/88a19ad05037e1553bc81919723fa3da747f6052))
  * Require TypeScript >=7.1.0-0; TypeScript 5 and 6 are no longer supported.
* **config:** unify project and CLI option resolution ([da936c3](https://github.com/D1g1talEntr0py/tsbuild/commit/da936c34ce624b38271b8007bcfe3554abc46b6e))
  * TypeScriptProject no longer accepts CLI options as a third constructor argument; pass them under `cli` in the second options object.

### Features
* **build:** support recursive and inferred entry points ([d5f56a6](https://github.com/D1g1talEntr0py/tsbuild/commit/d5f56a6044440d39f1464bb013ea360246a1c856))
* **core:** modularize the API, reports, and declarations ([f953a3e](https://github.com/D1g1talEntr0py/tsbuild/commit/f953a3e042688682cd42411400983b5c033f8523))

### Bug Fixes
* **errors:** preserve cross-realm errors ([ad174f8](https://github.com/D1g1talEntr0py/tsbuild/commit/ad174f8190caf9d97613a0ced0acc9a9ec08e621))
* **dts:** emit shared declarations at stable paths ([d8c0770](https://github.com/D1g1talEntr0py/tsbuild/commit/d8c0770ed7ae718a314fa301b4af485e9920749c))
* **watch:** report rebuild failures without stopping queue ([184e0c8](https://github.com/D1g1talEntr0py/tsbuild/commit/184e0c8ce074b87566880fe8f58ac09816b8bcc8))
* **compiler:** honor configured TypeScript targets ([127e70b](https://github.com/D1g1talEntr0py/tsbuild/commit/127e70b71290c74ead194ec5a98d7600483de570))
* **paths:** harden path and output resolution ([d8fb5a7](https://github.com/D1g1talEntr0py/tsbuild/commit/d8fb5a7ab519d46c158f317c7ed622a039fef3b7))
* **lifecycle:** drain project resources before closing ([3e84cca](https://github.com/D1g1talEntr0py/tsbuild/commit/3e84ccabefce320d2f2215c926a0fb3b7cc5db35))
* **errors:** preserve cross-realm errors ([ba63434](https://github.com/D1g1talEntr0py/tsbuild/commit/ba63434909ff52374abe0dcf94e88fce4effb653))
* **watch:** dispatch ordinary edits promptly and serialize rebuilds ([3f4c460](https://github.com/D1g1talEntr0py/tsbuild/commit/3f4c460c1c265e6bea31c36ff507f60b52050dc3))

### Performance Improvements
* **dts:** add declaration quality benchmark ([37ec4d9](https://github.com/D1g1talEntr0py/tsbuild/commit/37ec4d92a9c2a9e9e739aa5138f75e1c81c72779))
* **profile:** measure high-complexity type-checking ([cbb3028](https://github.com/D1g1talEntr0py/tsbuild/commit/cbb3028d3d6429614080d13a2120bd2fa62d8437))
* **bench:** measure build process-tree RSS ([7fb8763](https://github.com/D1g1talEntr0py/tsbuild/commit/7fb8763bf530d635591543a5dc13979cbc4575ea))
* **cli:** enable Node module compile cache ([c0c0069](https://github.com/D1g1talEntr0py/tsbuild/commit/c0c0069df4e43b1be6bbaf2b96011d2174b14a12))
* **dts:** add declaration quality benchmark ([4ace145](https://github.com/D1g1talEntr0py/tsbuild/commit/4ace14538423613a1ee88ee921c9493a36e60af9))
* **bench:** record latest benchmark measurements ([0fa213c](https://github.com/D1g1talEntr0py/tsbuild/commit/0fa213ca1328328e6db6d8cf3ebbd92b52b0d54d))
* **bench:** refresh benchmark tooling and measurements ([9dd31ad](https://github.com/D1g1talEntr0py/tsbuild/commit/9dd31adce738e6d77614ee42e9192af32e1944dd))

### Documentation
* **build:** clarify lifecycle and performance notes ([e5a4f51](https://github.com/D1g1talEntr0py/tsbuild/commit/e5a4f51a355474aee9dbc33cb3eb726d8d7ccb37))
* document module layers and content-mapper constraints ([6175285](https://github.com/D1g1talEntr0py/tsbuild/commit/6175285a25030f3ac43b62de4dc47c8e13474a09))

### Styles
* **types:** condense type guard validation ([e7de0d5](https://github.com/D1g1talEntr0py/tsbuild/commit/e7de0d575c501019e57942d68f70218e02800fa4))

### Chores
* **vscode:** remove deprecated spellcheck entries ([5bac29e](https://github.com/D1g1talEntr0py/tsbuild/commit/5bac29efd9919aa2f30c608bc9426969c6596877))
* **deps:** update TypeScript tooling and pnpm ([7139ed8](https://github.com/D1g1talEntr0py/tsbuild/commit/7139ed8c229bce9fba6c5fa16c05ef652498a349))
* **deps:** update pnpm and override minimatch ([626ba84](https://github.com/D1g1talEntr0py/tsbuild/commit/626ba84baaaa1534550351a8e4eef29933f4e976))
* **release:** 3.1.0 [skip ci] ([579e6c6](https://github.com/D1g1talEntr0py/tsbuild/commit/579e6c61c21c6dda385739bf5168605759e2f598))
* **merge:** integrate main into ts7 ([73029fd](https://github.com/D1g1talEntr0py/tsbuild/commit/73029fdcc58632b4c3dd062fb07c8e5c12136567))
* **merge:** integrate main into ts7 ([a5dc008](https://github.com/D1g1talEntr0py/tsbuild/commit/a5dc0081f8a6c08ffe4ed8286eb2aad18f174603))
* **merge:** integrate ts7 into api-tuning ([5d2aaee](https://github.com/D1g1talEntr0py/tsbuild/commit/5d2aaee5211bdf6c24c36beecb1cfdda07fc8aa1))
* **deps:** update TypeScript tooling and pnpm ([643989d](https://github.com/D1g1talEntr0py/tsbuild/commit/643989d6e9c24eaec3815bf6d6b1510f330a52c2))
* **build:** finish cache-removal cleanup ([127fad7](https://github.com/D1g1talEntr0py/tsbuild/commit/127fad7018782ad7b548344876db95d6e48d72b7))
* **vscode:** remove spelling dictionary entries ([9370141](https://github.com/D1g1talEntr0py/tsbuild/commit/9370141b6869a376f64d33ab1ff8847113dd5055))
* **vscode:** remove deprecated spellcheck entries ([34c17bd](https://github.com/D1g1talEntr0py/tsbuild/commit/34c17bde70b45b582526b88826595b0f622361a1))
* **merge:** reconcile remote ts7 history ([b32097d](https://github.com/D1g1talEntr0py/tsbuild/commit/b32097d8040c33186f3e473bdf96ac6758d1ae2e))
* **deps:** update TypeScript and lint dependencies ([796ecd6](https://github.com/D1g1talEntr0py/tsbuild/commit/796ecd699d0ca2a714b3a526c0a042b034ab783a))
* **deps:** update TypeScript to 7.1.2 and tooling ([4e41667](https://github.com/D1g1talEntr0py/tsbuild/commit/4e41667914fbf291521ca9d58cb2d90db84507b7))
* **release:** 4.0.0 [skip ci] ([9811926](https://github.com/D1g1talEntr0py/tsbuild/commit/9811926e9313c3fd27c8fe01f053c9862c90f67e))

### Code Refactoring
* **paths:** centralize path helpers and classification ([d06a06c](https://github.com/D1g1talEntr0py/tsbuild/commit/d06a06c24471e98c9de53fad21d7ba3037d3fd00))
* **core:** simplify utility signatures and call sites ([6252e1b](https://github.com/D1g1talEntr0py/tsbuild/commit/6252e1b3ddb12112b3d86f8d27e00e650dae5388))
* **types:** add reusable type-definition utilities ([08f237e](https://github.com/D1g1talEntr0py/tsbuild/commit/08f237ea2b7be6be9a4b974e100c9dde7d04b123))
* **logging:** centralize build report styles ([00886d6](https://github.com/D1g1talEntr0py/tsbuild/commit/00886d6b1a1be7cc75d34d4fbbf530e1e698fe8d))
* **dts:** streamline declaration processing ([4b47ed3](https://github.com/D1g1talEntr0py/tsbuild/commit/4b47ed38598eb21807361340fa1d29f2857fd204))
* **paths:** centralize path helpers and classification ([369ae8f](https://github.com/D1g1talEntr0py/tsbuild/commit/369ae8f6cbc084814f7d77cc469a9e6e55563e9c))
* **core:** simplify utility signatures and call sites ([2db708e](https://github.com/D1g1talEntr0py/tsbuild/commit/2db708eb4b3a24bf5291b2af9b53fec78a7ea886))
## [3.2.0](https://github.com/D1g1talEntr0py/tsbuild/compare/v3.1.0...v3.2.0) - 2026-11-21

### Features
* **dts:** reference other entries in declaration bundles ([15268e4](https://github.com/D1g1talEntr0py/tsbuild/commit/15268e417962d075b42f0a5256aad2fb5790c18e))

### Bug Fixes
* **build:** include external patterns in config fingerprint ([a2ee52b](https://github.com/D1g1talEntr0py/tsbuild/commit/a2ee52b1b15b8a9057b36ce8374806d001f96036))

### Chores
* **deps:** update package manager and tooling dependencies ([cfba886](https://github.com/D1g1talEntr0py/tsbuild/commit/cfba886d4cd3855c399e20d9dd0b62b395ed7a4b))
* **release:** 3.2.0 [skip ci] ([b22bb93](https://github.com/D1g1talEntr0py/tsbuild/commit/b22bb93fe4a1b35e7cb10f1e4d51f00e8cf95d62))
## [3.1.0](https://github.com/D1g1talEntr0py/tsbuild/compare/v3.0.3...v3.1.0) - 2026-11-08

### Features
* **build:** resolve nested entries and unbundled imports ([9c630b7](https://github.com/D1g1talEntr0py/tsbuild/commit/9c630b7329ba9705c5c7291abc5a4853488728b1))

### Bug Fixes
* **watch:** migrate watcher lifecycle to Watchr 6 ([0eb6e9c](https://github.com/D1g1talEntr0py/tsbuild/commit/0eb6e9c55219cb91c0a25efb4702987ef77367d5))
* **tests:** update ES target mappings in constants test ([236de6e](https://github.com/D1g1talEntr0py/tsbuild/commit/236de6e43ac21509852db4dfb62f145e8f851920))

### Chores
* **deps:** update tooling dependencies ([0238e46](https://github.com/D1g1talEntr0py/tsbuild/commit/0238e464fb4fdecb0e0da4de60e710964dc26c13))
* **vscode:** enable the native TypeScript server ([0679eba](https://github.com/D1g1talEntr0py/tsbuild/commit/0679eba5a5abedfe71130eb2cc42fbdc7662ddb5))
* **release:** 3.1.0 [skip ci] ([db3371e](https://github.com/D1g1talEntr0py/tsbuild/commit/db3371e64b95797c8b344b81136eae9fdba0029d))
## [3.0.3](https://github.com/D1g1talEntr0py/tsbuild/compare/v3.0.2...v3.0.3) - 2026-09-26

### Bug Fixes
* **dts:** preserve module markers in declaration bundles ([9c5a2de](https://github.com/D1g1talEntr0py/tsbuild/commit/9c5a2de3abac7d8d231b06dba698f0beada70f8c))
* **file-manager:** rewrite side-effect import specifiers ([4103457](https://github.com/D1g1talEntr0py/tsbuild/commit/4103457d7605332fd84f8d255cc377d589397bb6))

### Chores
* **deps:** update packages to latest releases ([ce6d92a](https://github.com/D1g1talEntr0py/tsbuild/commit/ce6d92a6910c801d91875d8e715c91c46cd57923))
* **pnpm:** remove tsnode release-age exception ([7dafd03](https://github.com/D1g1talEntr0py/tsbuild/commit/7dafd03dd6694c16938286f1ce8cad33f8b5c766))
* **release:** 3.0.3 [skip ci] ([39128fd](https://github.com/D1g1talEntr0py/tsbuild/commit/39128fd1ddef99cbbd9f0aa96f295b7c3fa5f452))

### Tests
* **bench:** use the default output directory ([69fa53c](https://github.com/D1g1talEntr0py/tsbuild/commit/69fa53c8d0ad462ac337a1e14f25aeb91394097e))
## [3.0.2](https://github.com/D1g1talEntr0py/tsbuild/compare/v3.0.1...v3.0.2) - 2026-09-12

### Bug Fixes
* **dts:** prevent multi-declarator variable ranges from swallowing merged declarations ([ee76be9](https://github.com/D1g1talEntr0py/tsbuild/commit/ee76be91bf0ad6734d26c220c14465225e5ceef1))

### Chores
* **config:** update tsconfig.json schema reference to local schema.json ([a7c6b8f](https://github.com/D1g1talEntr0py/tsbuild/commit/a7c6b8fb3e535ebc93af28868c3c2010c2259295))
* **deps:** update dependencies and package manager configuration ([db95468](https://github.com/D1g1talEntr0py/tsbuild/commit/db9546874447d3657d9bbebe7fb6fad6fc42a47a))
* **release:** 3.0.2 [skip ci] ([86427f1](https://github.com/D1g1talEntr0py/tsbuild/commit/86427f1ed585f26304c516bb22715333d01a95f0))

### Code Refactoring
* **errors:** introduce isErrnoException guard for safe error code narrowing ([5a78e33](https://github.com/D1g1talEntr0py/tsbuild/commit/5a78e33ef941bed9a6c6d7c717d65281ca877a32))
* **logger:** track build phase overhead and group nested sub-step timings ([37e8888](https://github.com/D1g1talEntr0py/tsbuild/commit/37e8888cdc6700327a40befb6abbf9dc9e0ca444))
* **core:** refine type definitions, helper methods, and explicit void return signatures ([662d7fe](https://github.com/D1g1talEntr0py/tsbuild/commit/662d7fe24cac40bd2b660276bfde3384302f1e0b))

### Tests
* **ci:** use actual version number instead of hard-coded value in tests. ([7ac3887](https://github.com/D1g1talEntr0py/tsbuild/commit/7ac388715c1508b9958dc3ead6712abf80e13f2e))
* **ci:** fix flakey watch-mode test. It now waits for the replacement watcher to finish scanning and include build/plugin-extra.ts before modifying that dependency. Previously, output availability raced ahead of watcher readiness, allowing the dependency edit to be missed. ([8ac9a3a](https://github.com/D1g1talEntr0py/tsbuild/commit/8ac9a3ab1ae04bb06cfe9aab0a2ffe0554dd04a6))
## [3.0.1](https://github.com/D1g1talEntr0py/tsbuild/compare/v3.0.0...v3.0.1) - 2026-09-06

### Bug Fixes
* **cache:** increment cache version due to regression introduced in recent changes ([9007615](https://github.com/D1g1talEntr0py/tsbuild/commit/9007615b47e9777967bc17467c2c6a4860bf8c0b))

### Chores
* **release:** 3.0.1 [skip ci] ([55533af](https://github.com/D1g1talEntr0py/tsbuild/commit/55533af4cf45717a98d126a256da5cd0d2f938d7))
## [3.0.0](https://github.com/D1g1talEntr0py/tsbuild/compare/v2.5.1...v3.0.0) - 2026-09-06

### Breaking Changes
* **project:** extract build orchestration modules ([f410fad](https://github.com/D1g1talEntr0py/tsbuild/commit/f410fadf8cdcacff2e73bd6408a040d8c4da1e34))
  * tsbuild.force, tsbuild.watch, tsbuild.minify, and tsbuild.clearCache are no longer valid tsconfig or TypeScriptOptions fields; pass them as the explicit third TypeScriptProject constructor argument or CLI flags instead.

### Bug Fixes
* **dts:** preserve aliased bundled re-exports ([c956093](https://github.com/D1g1talEntr0py/tsbuild/commit/c9560934a14797e7529a35a7747688d48f8ffa43))

### Documentation
* **performance:** refresh build architecture and baseline ([b03eb6e](https://github.com/D1g1talEntr0py/tsbuild/commit/b03eb6e7b2ca13a8f3e57ece6f0491ab7500687e))

### Chores
* **deps:** update development tooling ([815091e](https://github.com/D1g1talEntr0py/tsbuild/commit/815091e9b527baeafd57f022b1ff69867f5553be))
* **release:** 3.0.0 [skip ci] ([cffb028](https://github.com/D1g1talEntr0py/tsbuild/commit/cffb02861a662bfa363ce52bdfba4ecc91d6e069))

### Code Refactoring
* **plugins:** make plugin resolution disposable ([5742e7d](https://github.com/D1g1talEntr0py/tsbuild/commit/5742e7ded246e288657e1c277dfdbf1abe6716b9))

### Tests
* **ci:** fix broken race condition in watch test ([c9b75a5](https://github.com/D1g1talEntr0py/tsbuild/commit/c9b75a514cd7e7470d2254ce3bf49c9ee5a414f5))
## [2.5.1](https://github.com/D1g1talEntr0py/tsbuild/compare/v2.5.0...v2.5.1) - 2026-09-02

### Performance Improvements
* **watch:** reuse esbuild context and builder program across rebuilds ([d782717](https://github.com/D1g1talEntr0py/tsbuild/commit/d7827172d6299dd73ef53023abaf86632b6bbd75))

### Chores
* **ci:** update TypeScript installation commands and improve version handling in the compatibility tests ([2ee28ae](https://github.com/D1g1talEntr0py/tsbuild/commit/2ee28aedb0531ef01315f81312bbcbcefdb4d1d2))
* **bench:** fix benchmark by using the --allow-build=esbuild flag ([6517c65](https://github.com/D1g1talEntr0py/tsbuild/commit/6517c65305da152f96085394b0477b31e16805e9))
* **deps:** update dev dependencies and improve README for IntelliSense support ([92dab8f](https://github.com/D1g1talEntr0py/tsbuild/commit/92dab8f675ab566ab2a4c132844245157ebb40fa))
* **deps:** bump pnpm and eslint-plugin-jsdoc ([8c162f0](https://github.com/D1g1talEntr0py/tsbuild/commit/8c162f0827919642adceb6d3608409f4bb519447))
* add perf profiling script ([dbaa915](https://github.com/D1g1talEntr0py/tsbuild/commit/dbaa915b1edb495769677bc1fc4aa2d209ec049f))
* remove unused debounce decorator ([d19cd2e](https://github.com/D1g1talEntr0py/tsbuild/commit/d19cd2e0c841a075dfa50377db588805cd53e985))
* **release:** 2.5.1 [skip ci] ([fd5d4b2](https://github.com/D1g1talEntr0py/tsbuild/commit/fd5d4b2edc3b0a7e8c3f14999bfaeef5cd589d99))
## [2.5.0](https://github.com/D1g1talEntr0py/tsbuild/compare/v2.4.0...v2.5.0) - 2026-08-30

### Features
* Update project to enforce Linux/POSIX environment and improve TypeScript plugin handling ([f075ec6](https://github.com/D1g1talEntr0py/tsbuild/commit/f075ec64f6b06794be54c6b7f56c4f2c6b3ba1d4))

### Chores
* **deps:** update tsnode and watchr versions in package.json and pnpm-lock.yaml ([10bd947](https://github.com/D1g1talEntr0py/tsbuild/commit/10bd9479c488ba7bd2ea86274391e1dd56c032a3))
* **release:** 2.5.0 [skip ci] ([4ca73ae](https://github.com/D1g1talEntr0py/tsbuild/commit/4ca73ae32213a50a779e6ac03ef0d40adebaa046))

### Tests
* add new tests for scoped TypeScript plugins and improve existing test cases ([b34b0d1](https://github.com/D1g1talEntr0py/tsbuild/commit/b34b0d1bebe6dc865b7589e2b318c8d74860e48b))
## [2.4.0](https://github.com/D1g1talEntr0py/tsbuild/compare/v2.3.2...v2.4.0) - 2026-08-29

### Breaking Changes
* **runtime:** raises node and pnpm baselines ([30a4683](https://github.com/D1g1talEntr0py/tsbuild/commit/30a46835b35e72ad8e90edc3302020c4061e1897))
* **errors:** moves dts syntax error type ([ea5ef7e](https://github.com/D1g1talEntr0py/tsbuild/commit/ea5ef7e6f39a244a2851d08ee71ab691e3b111db))

### Features
* **config:** documents iife plugins and exits ([9427af9](https://github.com/D1g1talEntr0py/tsbuild/commit/9427af9f0bf906634a70d099330f06e32445315a))

### Bug Fixes
* **files:** normalizes file urls and brotli ([b003d1d](https://github.com/D1g1talEntr0py/tsbuild/commit/b003d1dcf96e2d03d969f521a2f39122d4840769))
* **process:** hardens cleanup and deregisters ([3bb1312](https://github.com/D1g1talEntr0py/tsbuild/commit/3bb1312f0bbb61c3a10d1081b5793c734b56b90a))
* **bundler:** improves errors and alias bundling ([fdf9892](https://github.com/D1g1talEntr0py/tsbuild/commit/fdf98925701390f20b531ea843606e2e7480f807))

### Performance Improvements
* **format:** migrates ansi styling to styletext ([662455b](https://github.com/D1g1talEntr0py/tsbuild/commit/662455bcde200babbf743685a529d4bd7cdfc1d0))
* **docs:** refreshes performance baselines ([223c825](https://github.com/D1g1talEntr0py/tsbuild/commit/223c82535cd62e01fef02e8def6d09067c336f0f))

### Chores
* **release:** 2.4.0 [skip ci] ([4e72031](https://github.com/D1g1talEntr0py/tsbuild/commit/4e72031cb0d545495ecafd7498a7abf05708e316))

### Code Refactoring
* **types:** removes unused public types ([27a3a19](https://github.com/D1g1talEntr0py/tsbuild/commit/27a3a198951f7d3ddfad40ae0dd5a85c4d16231a))
* **test:** adds regression coverage ([6d73a31](https://github.com/D1g1talEntr0py/tsbuild/commit/6d73a31a3a41da05f98c7d337aeb1f66b99c2959))
## [2.3.2](https://github.com/D1g1talEntr0py/tsbuild/compare/v2.3.1...v2.3.2) - 2026-08-23

### Bug Fixes
* **release:** update release configuration and dependencies ([b7112db](https://github.com/D1g1talEntr0py/tsbuild/commit/b7112db71616b22a7ea8a25673bc111260e7666e))

### Chores
* **release:** 2.3.2 [skip ci] ([0735536](https://github.com/D1g1talEntr0py/tsbuild/commit/073553608f19c19f38a1ff94e3edf475ed3cb976))
## [2.3.1](https://github.com/D1g1talEntr0py/tsbuild/compare/v2.3.0...v2.3.1) - 2026-08-14

### Bug Fixes
* **files:** preserve suffixes in relative module specifiers ([69f202a](https://github.com/D1g1talEntr0py/tsbuild/commit/69f202a7bfc26b7129e7f4faaf0576783660061f))

### Performance Improvements
* **watch:** use high-resolution timing for rename detection ([cd3da0c](https://github.com/D1g1talEntr0py/tsbuild/commit/cd3da0cf454b74778c58587a4c256376bd9b0de6))

### Chores
* **release:** 2.3.1 [skip ci] ([9331697](https://github.com/D1g1talEntr0py/tsbuild/commit/93316977b073e30ef0e5f01ead1f2451c0a8001e))

### Code Refactoring
* enhance core infrastructure and type system ([44bdd7d](https://github.com/D1g1talEntr0py/tsbuild/commit/44bdd7dd0b680da1da5afecc16260d9cb1323a1f))
* **project:** reorganize project structure and cleanup ([7731a81](https://github.com/D1g1talEntr0py/tsbuild/commit/7731a819579bed16e47bd6ac2b0b320b6551087b))

### Build System
* **deps:** update dependencies and tooling configuration ([3ca746d](https://github.com/D1g1talEntr0py/tsbuild/commit/3ca746d9867df56a289e45dea08f9db7a6d703d7))

### Continuous Integration
* **compat:** Updated the watcher’s rebuild scheduling so a pending rebuild timer is restarted when new events arrive during an active rename cycle. This fixes compatibility with TypeScript 5.6.3 and 5.7 ([a2e1d5e](https://github.com/D1g1talEntr0py/tsbuild/commit/a2e1d5e27fa2b77f5f55fd88811d17b0eb2a9f4a))
## [2.3.0](https://github.com/D1g1talEntr0py/tsbuild/compare/v2.2.4...v2.3.0) - 2026-08-08

### Features
* **watch:** coalesce rename bursts into stable rebuilds ([a1931c3](https://github.com/D1g1talEntr0py/tsbuild/commit/a1931c37ab330645c99d9e0e0f19847e4bd7b135))

### Bug Fixes
* **io:** batch writes and return file metadata ([db6efa6](https://github.com/D1g1talEntr0py/tsbuild/commit/db6efa67de3e70ba001e9b80ed8893872ed6a6e6))
* **dts:** preserve external re-exports in bundled types ([c6670c6](https://github.com/D1g1talEntr0py/tsbuild/commit/c6670c6c493ad5e2b51cf77ec202a8819ec9aa8c))
* **logging:** flush performance records synchronously ([4db809e](https://github.com/D1g1talEntr0py/tsbuild/commit/4db809e0653d4117cca89cb3e4b8ea863c331b3d))
* **process:** treat sigint as graceful cancellation ([2c88772](https://github.com/D1g1talEntr0py/tsbuild/commit/2c887725a687500fcf6eea71948ad7c95bc0bd44))
* **cli:** print errors before setting exit code ([3044b67](https://github.com/D1g1talEntr0py/tsbuild/commit/3044b67e7404945e1caeb4f136c488e8825a23cc))
* oops, forgot that I need to at least support Node 24 and removed the getOrInsert() calls ([73da206](https://github.com/D1g1talEntr0py/tsbuild/commit/73da20688e5c1ec6b78134dcd846ff77db949c6b))

### Chores
* **deps:** refresh watcher and toolchain versions ([9a76738](https://github.com/D1g1talEntr0py/tsbuild/commit/9a7673866c8bb2882e4b9b05eb53cc338202b758))
* **release:** 2.3.0 [skip ci] ([4b6d3d0](https://github.com/D1g1talEntr0py/tsbuild/commit/4b6d3d060b7ffa31dbdfd4d28188076882503fd5))

### Code Refactoring
* **imports:** normalize internal module paths ([fdfdf37](https://github.com/D1g1talEntr0py/tsbuild/commit/fdfdf37049e0c0700dcf7bc31446b6e41aeec696))
* **utils:** centralize json usage and helpers ([d89d30c](https://github.com/D1g1talEntr0py/tsbuild/commit/d89d30c12a710fa1e83a8e65c175bab394fb0c23))
## [2.2.4](https://github.com/D1g1talEntr0py/tsbuild/compare/v2.2.3...v2.2.4) - 2026-08-01

### Chores
* **docs:** update schema again to fix some errors ([182f1fb](https://github.com/D1g1talEntr0py/tsbuild/commit/182f1fb9907382bc5d390ea5cbe68dd8966603fe))
* **docs:** updated readme ([1eb3c9a](https://github.com/D1g1talEntr0py/tsbuild/commit/1eb3c9a7ddfe7359c6b7b08b5739e0344123bb1b))
* update dev dependencies and pnpm-workspace.yaml to include minimumReleaseAgeExclude for specific package ([34abe91](https://github.com/D1g1talEntr0py/tsbuild/commit/34abe9183783f6d595824612a437662527d64d52))
* update schema URLs in configuration files and improve README instructions for IntelliSense setup ([5fb4f2a](https://github.com/D1g1talEntr0py/tsbuild/commit/5fb4f2a8dc1bca9d639f7f08edff2b9c7f3b7512))
* **release:** 2.2.4 [skip ci] ([9d6342e](https://github.com/D1g1talEntr0py/tsbuild/commit/9d6342e972402aeccc655381959fc1345de9d28f))

### Code Refactoring
* update TypeScript project transpilation and output handling ([2d512d1](https://github.com/D1g1talEntr0py/tsbuild/commit/2d512d1a48f284bcf6c378562fc3bdc3918f3905))

### Continuous Integration
* **test:** fix failing test due to vitest coverage parsing error by excluding tsbuild.ts ([3861082](https://github.com/D1g1talEntr0py/tsbuild/commit/38610825e9bead1b0b2d56dfe3980336a85b6c1b))
## [2.2.3](https://github.com/D1g1talEntr0py/tsbuild/compare/v2.2.2...v2.2.3) - 2026-07-30

### Bug Fixes
* **docs:** update README and schema documentation; adjust TypeScriptProject watch mode handling ([0677b99](https://github.com/D1g1talEntr0py/tsbuild/commit/0677b9952e9391e7f7edab95d38917092a5047c0))

### Chores
* **release:** 2.2.3 [skip ci] ([bc9d863](https://github.com/D1g1talEntr0py/tsbuild/commit/bc9d863208868dcdee9348ba9d1bc719d3362bd6))
## [2.2.2](https://github.com/D1g1talEntr0py/tsbuild/compare/v2.2.1...v2.2.2) - 2026-07-30

### Bug Fixes
* update .gitignore and enhance JSON schema documentation for tsbuild ([26c3b1a](https://github.com/D1g1talEntr0py/tsbuild/commit/26c3b1aefe572ded3d86ae6ae28bbf33329b294f))

### Chores
* **release:** 2.2.2 [skip ci] ([32b3b38](https://github.com/D1g1talEntr0py/tsbuild/commit/32b3b388f0476e998be42c3ab904e087f1baeadd))
## [2.2.1](https://github.com/D1g1talEntr0py/tsbuild/compare/v2.2.0...v2.2.1) - 2026-07-29

### Bug Fixes
* resolved bug where the .js extension was not being added to the output when bundle was false ([7217460](https://github.com/D1g1talEntr0py/tsbuild/commit/72174601e312d47f839bbdd36888c042c51adfb2))

### Chores
* **release:** 2.2.1 [skip ci] ([a52a04b](https://github.com/D1g1talEntr0py/tsbuild/commit/a52a04ba33f106113ad8f9e7e2d92a91391f1c58))
## [2.2.0](https://github.com/D1g1talEntr0py/tsbuild/compare/v2.1.0...v2.2.0) - 2026-07-29

### Features
* enhance TypeScript project build process and add new features ([d50a24a](https://github.com/D1g1talEntr0py/tsbuild/commit/d50a24aee7b0188072f9d2da49edeb7a360bcbdd))

### Bug Fixes
* **deps:** updated dependencies to fix security vulnerabilities ([d8f3797](https://github.com/D1g1talEntr0py/tsbuild/commit/d8f37971b99532485191e4d483ddb60ef3a9ca9e))

### Chores
* update GitHub Actions to use latest versions of checkout, setup-node, and codecov-action ([c77a247](https://github.com/D1g1talEntr0py/tsbuild/commit/c77a247f8224d94c151b9e69f84846cba96f3938))
* **release:** 2.2.0 [skip ci] ([c3f1a03](https://github.com/D1g1talEntr0py/tsbuild/commit/c3f1a032caf62eb1fcce635a1cdb8e0b8df2ad8b))
## [2.1.0](https://github.com/D1g1talEntr0py/tsbuild/compare/v2.0.2...v2.1.0) - 2026-06-26

### Features
* **decorators:** support applying debounce to private class methods ([0973fa9](https://github.com/D1g1talEntr0py/tsbuild/commit/0973fa95f36d461ae8f3fda3bc9fe74f27a1e907))
* **watch:** ignore metadata-only modifications during file watching ([2230875](https://github.com/D1g1talEntr0py/tsbuild/commit/22308753dbb40d8641cda95387224f4616cf7c72))

### Documentation
* updated README.md CI badge to show the correct status ([1a3599b](https://github.com/D1g1talEntr0py/tsbuild/commit/1a3599bd958e82b26f25e745462cef5e08673956))
* fix badges to use shields.io to prevent out dated and misleading information ([8d78ace](https://github.com/D1g1talEntr0py/tsbuild/commit/8d78acecf931d3517a1ef542afe15e5ffb3bf486))

### Chores
* clean up ESLint and Vitest configurations ([d0478a2](https://github.com/D1g1talEntr0py/tsbuild/commit/d0478a23c0aa3e0f0957950f81388c52197a5a7a))
* **release:** 2.1.0 [skip ci] ([ef78379](https://github.com/D1g1talEntr0py/tsbuild/commit/ef78379476c829355bec3c15dae44bc6b2792f75))

### Code Refactoring
* simplify loops and organize internal module layout ([750dfd9](https://github.com/D1g1talEntr0py/tsbuild/commit/750dfd90e40f2b78812eaf6db1c0b61a462cfaa5))

### Build System
* **release:** add logic to handle the situation where GitHub refuses to create a release after publishing to npm ([c967188](https://github.com/D1g1talEntr0py/tsbuild/commit/c967188b8c10586cddcfef462bde0bb2128fe379))
* **deps:** upgrade dynamic watcher and lint tooling packages ([c9656b6](https://github.com/D1g1talEntr0py/tsbuild/commit/c9656b649824a84c4b903632216ea39d294674e7))
## [2.0.2](https://github.com/D1g1talEntr0py/tsbuild/compare/v2.0.1...v2.0.2) - 2026-06-23

### Performance Improvements
* memoize sourceToDeclarationPath lookups in declaration bundler ([d1fbf23](https://github.com/D1g1talEntr0py/tsbuild/commit/d1fbf2374c17fdc79b36c3b384a167b79eda1a08))

### Chores
* **release:** 2.0.2 [skip ci] ([6aea076](https://github.com/D1g1talEntr0py/tsbuild/commit/6aea076903e4361798b76506001fe7f4ba41ed5c))

### Continuous Integration
* update node-versions to 24 and 26 ([8d4a019](https://github.com/D1g1talEntr0py/tsbuild/commit/8d4a019f7016351e5c73e6a2a632cfd2ffc85c91))

### Other Changes
* Potential fix for pull request finding ([a204976](https://github.com/D1g1talEntr0py/tsbuild/commit/a2049767e4c66df4abbfb18f45af732ea9e5c37a))
* Merge pull request #5 from D1g1talEntr0py/d1g1talentr0py-perf-memoize-source-to-dts ([f7a39d7](https://github.com/D1g1talEntr0py/tsbuild/commit/f7a39d758f2050066a6db1133a424d98478e1a32))
## [2.0.1](https://github.com/D1g1talEntr0py/tsbuild/compare/v2.0.0...v2.0.1) - 2026-06-21

### Chores
* **release:** 2.0.1 [skip ci] ([88a8760](https://github.com/D1g1talEntr0py/tsbuild/commit/88a87602d3102d5d5847226c14336cdb50ecccec))

### Code Refactoring
* **build:** simplify build scripts and migrate linter configuration ([939634a](https://github.com/D1g1talEntr0py/tsbuild/commit/939634a44d47302ef0b43098ab5c728fcbaaaf7f))
* **deps:** upgrade memfs and lockfile dependencies ([4688b35](https://github.com/D1g1talEntr0py/tsbuild/commit/4688b35d32e1e8ef671ebb85e96acb607bbaeb57))
## [2.0.0](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.9.3...v2.0.0) - 2026-06-21

### Breaking Changes
* remove legacy decorator support and SWC dependency ([fc9988f](https://github.com/D1g1talEntr0py/tsbuild/commit/fc9988feb266879ea404740858b9e06a045ec9c3))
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

### Documentation
* rename decorator section and note legacy metadata removal ([bc50fb3](https://github.com/D1g1talEntr0py/tsbuild/commit/bc50fb3af13f9296e9d00aba28777fdd555211b5))

### Chores
* **release:** 2.0.0 [skip ci] ([778154e](https://github.com/D1g1talEntr0py/tsbuild/commit/778154e9c5e05b79fd6fd07cb5c26a5cdd11808a))

### Tests
* fixed add/rename/unlink tests ([92375a6](https://github.com/D1g1talEntr0py/tsbuild/commit/92375a668c119f8ab7ec24ed34756d7beb3fd066))
* fixed a race condition during test teardown ([21b47ba](https://github.com/D1g1talEntr0py/tsbuild/commit/21b47ba8d2078c695758fb1c08119fb870722421))

### Other Changes
* Potential fix for pull request finding ([2d254ca](https://github.com/D1g1talEntr0py/tsbuild/commit/2d254caf495ef8e5cf2835eaebcdd168c6ec4518))
* Potential fix for pull request finding ([025c381](https://github.com/D1g1talEntr0py/tsbuild/commit/025c381e6a405d8a31242f0568742fe3a317e38c))
* Merge pull request #4 from D1g1talEntr0py/d1g1talentr0py-remove-legacy-decorator-swc ([008a9a5](https://github.com/D1g1talEntr0py/tsbuild/commit/008a9a5d26ae52fd0d5954d2f7006e96a97877d1))
## [1.9.3](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.9.2...v1.9.3) - 2026-06-20

### Bug Fixes
* **cache:** enforce cache consistency and versioned filenames ([f53caf4](https://github.com/D1g1talEntr0py/tsbuild/commit/f53caf43eae6df7e3cc73c48768756633585a4f4))

### Chores
* **deps:** upgrade package manager and node types ([276bb23](https://github.com/D1g1talEntr0py/tsbuild/commit/276bb236e6e2a4becd90091cb695d1bdc06b926c))
* **release:** 1.9.3 [skip ci] ([00c5a6d](https://github.com/D1g1talEntr0py/tsbuild/commit/00c5a6d6d4855b1c4ca49be99d95576e28bc95e9))

### Code Refactoring
* **core:** introduce file extension constants ([a7886b4](https://github.com/D1g1talEntr0py/tsbuild/commit/a7886b4a1566d9fc3288771b84e312dc7e7e00f6))

### Tests
* **helpers:** introduce disk-based helper and expand unit tests ([45be451](https://github.com/D1g1talEntr0py/tsbuild/commit/45be45187098ac3d0d0e7242df4d75125219c8d5))
* **integration:** run builds against temporary directories on disk ([2d68b6a](https://github.com/D1g1talEntr0py/tsbuild/commit/2d68b6a2850edfeca1141a7893287d9de5687b19))
## [1.9.2](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.9.1...v1.9.2) - 2026-06-18

### Documentation
* update copilot instructions for step-loop cycle and terminal usage ([e3288cd](https://github.com/D1g1talEntr0py/tsbuild/commit/e3288cd97ce5f5810c3b4b97c50332336746794b))

### Chores
* **githooks:** make commit-msg hook executable ([40e8864](https://github.com/D1g1talEntr0py/tsbuild/commit/40e886425642873d96e2395474ac37d933f76336))
* upgrade dependencies and package manager version ([cd5a295](https://github.com/D1g1talEntr0py/tsbuild/commit/cd5a295ac7e5efd5f18aa4d609d77265a86f211c))
* **benchmark:** simplify benchmark tool output directory configuration ([4a2ed91](https://github.com/D1g1talEntr0py/tsbuild/commit/4a2ed917460159c922e1cb0e0cf0e37966beeb8a))
* **release:** 1.9.2 [skip ci] ([94e7a92](https://github.com/D1g1talEntr0py/tsbuild/commit/94e7a92972d86fc6883306c7dbbd253d4a061b24))

### Code Refactoring
* migrate class private fields to standard ES private names ([de28ee0](https://github.com/D1g1talEntr0py/tsbuild/commit/de28ee0ab09d685b845dd6a45d179a7551afbe7a))

### Continuous Integration
* **tests:** fix failing compatibility checks ([591c4bb](https://github.com/D1g1talEntr0py/tsbuild/commit/591c4bb6eafe1562a96932f4d00554d89993697d))
* **tests:** defer importing type-script-project.ts until it is needed ([2685645](https://github.com/D1g1talEntr0py/tsbuild/commit/26856454610061a1adecad72fe9012c618963dc9))
## [1.9.1](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.9.0...v1.9.1) - 2026-06-14

### Performance Improvements
* **loader:** improve loader caching key uniqueness and safety ([319eb4f](https://github.com/D1g1talEntr0py/tsbuild/commit/319eb4f938458aa69ccdc71783a8116934769e6a))

### Documentation
* refine project guidelines and update copilot instructions ([3b7d6be](https://github.com/D1g1talEntr0py/tsbuild/commit/3b7d6bed70d84968be88793897bfa5580931d098))

### Chores
* **bench:** remove platform-specific details and introduce non-dts benchmarks ([5887e24](https://github.com/D1g1talEntr0py/tsbuild/commit/5887e241de3d4c22967030815f3ff548ac445276))
* **release:** 1.9.1 [skip ci] ([da820b0](https://github.com/D1g1talEntr0py/tsbuild/commit/da820b08ecb5f2dc08ee5a2fe450e97bea373420))

### Code Refactoring
* **tsbuild:** remove test-only flush methods and standardize process exit ([bebbc91](https://github.com/D1g1talEntr0py/tsbuild/commit/bebbc91a1516dff7560fd373358496d170f15e60))

### Build System
* **deps:** upgrade Node engine, package manager, and dependencies ([a695f4e](https://github.com/D1g1talEntr0py/tsbuild/commit/a695f4e2e1a7af8b2036e8ed1f2c766cdcaeb21f))
## [1.9.0](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.8.10...v1.9.0) - 2026-05-23

### Features
* **cache:** implement configuration fingerprinting for incremental builds ([4bb8b9e](https://github.com/D1g1talEntr0py/tsbuild/commit/4bb8b9ec6415cd5a3bd15d9a5265725c3ff0242c))

### Performance Improvements
* **core:** optimize iteration loops during data serialization ([08cd6d3](https://github.com/D1g1talEntr0py/tsbuild/commit/08cd6d3f77af3b58072dab008bee7a3217cc1d56))

### Documentation
* **readme:** update build documentation with cache and loader details ([764514b](https://github.com/D1g1talEntr0py/tsbuild/commit/764514b987812743ffd11153e678e6723f8e09e4))

### Styles
* **docs:** prune redundant jsdoc comments across codebase ([3b106da](https://github.com/D1g1talEntr0py/tsbuild/commit/3b106dade1b5bc7dc713ef37463a984ca40f02b4))

### Chores
* **eslint:** disable excessive jsdoc property requirements ([11f4d21](https://github.com/D1g1talEntr0py/tsbuild/commit/11f4d21f0515841cdd2c5b1e112db67f42cbaf02))
* **release:** 1.9.0 [skip ci] ([f5f99f8](https://github.com/D1g1talEntr0py/tsbuild/commit/f5f99f87bd67551debba5f3d9a723600ccf25c9d))

### Tests
* **project:** refactor integration suites adopting build method structures ([7499701](https://github.com/D1g1talEntr0py/tsbuild/commit/749970133479e51bc8d9a68c591ac926d394170e))
## [1.8.10](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.8.9...v1.8.10) - 2026-05-23

### Bug Fixes
* **iife:** forward minify option to secondary esbuild call ([bec434d](https://github.com/D1g1talEntr0py/tsbuild/commit/bec434d1ab86ef2de1b3defdc2922fda9cb62890))
* **cache:** fix minify state caching and rename manager interfaces ([a66c98e](https://github.com/D1g1talEntr0py/tsbuild/commit/a66c98ec190b7398b2a9a81d9b02bbf36617c8e4))

### Chores
* **ci:** Update GitHub Actions to latest version ([68c227f](https://github.com/D1g1talEntr0py/tsbuild/commit/68c227fadab5d71d40afb6c965eeb91139294261))
* **release:** 1.8.10 [skip ci] ([96107a1](https://github.com/D1g1talEntr0py/tsbuild/commit/96107a1e53dd06aceaf982ece81e2d3d99d6bc38))

### Tests
* **core:** improve watch mode and fix diverse testing warnings ([b308225](https://github.com/D1g1talEntr0py/tsbuild/commit/b30822589036113be622c655e9a8f995a0f78992))

### Build System
* **deps:** update dependencies to latest ([c7fc745](https://github.com/D1g1talEntr0py/tsbuild/commit/c7fc745a1f61ad92c3e9328e6e187fdbb8d29348))
## [1.8.9](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.8.8...v1.8.9) - 2026-05-18

### Bug Fixes
* **diagnostics:** deduplicate type-checking errors ([0732f6b](https://github.com/D1g1talEntr0py/tsbuild/commit/0732f6be4b4cf260d500602411781297b348fb29))

### Chores
* **release:** 1.8.9 [skip ci] ([66f1330](https://github.com/D1g1talEntr0py/tsbuild/commit/66f13302fd171ef6664affb424ae73ce96f3e8bf))

### Build System
* **config:** enable stricter typescript compiler options ([9c51544](https://github.com/D1g1talEntr0py/tsbuild/commit/9c51544b3d21df253beb5a31cd5e1559c9982044))
## [1.8.8](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.8.7...v1.8.8) - 2026-05-17

### Bug Fixes
* **project:** do not auto-inject node types for non-node platforms ([7e23a50](https://github.com/D1g1talEntr0py/tsbuild/commit/7e23a502d4fda7805fd0fd35081a1b3fdbdda160))

### Performance Improvements
* **loader:** implement deterministic stat caching and stable path hashing ([585b055](https://github.com/D1g1talEntr0py/tsbuild/commit/585b055934e61d6d8f6133b9a280658c1afbae57))

### Chores
* update dependencies and rewrite benchmarks with mitata ([5ace062](https://github.com/D1g1talEntr0py/tsbuild/commit/5ace062e6a5d8fa070493aadb12d4986a55df0c4))
* **release:** 1.8.8 [skip ci] ([cf09f79](https://github.com/D1g1talEntr0py/tsbuild/commit/cf09f7983616412b726ec3ce8d0ab71a37ca1734))

### Code Refactoring
* simplify internals in declaration bundler and logger ([70b9129](https://github.com/D1g1talEntr0py/tsbuild/commit/70b91297a12138a35f45cb759ef65b53adf13b73))
## [1.8.7](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.8.6...v1.8.7) - 2026-05-09

### Performance Improvements
* **core:** speed up build and cleanup paths ([9d44486](https://github.com/D1g1talEntr0py/tsbuild/commit/9d44486ac97b3d7ea5a647246cf814649fffe27a))

### Chores
* **release:** 1.8.7 [skip ci] ([1bceaa5](https://github.com/D1g1talEntr0py/tsbuild/commit/1bceaa51669276fe2a00fe8aae9b87be7656e8de))

### Tests
* **perf:** update coverage for build optimizations ([284857a](https://github.com/D1g1talEntr0py/tsbuild/commit/284857a6dac88fe0fb6940060f10ea92fc898962))

### Build System
* **tooling:** migrate scripts to strip-types loader ([7f236e0](https://github.com/D1g1talEntr0py/tsbuild/commit/7f236e0e92ec4a790a00b3fdbcbdcdc62756bdf4))
## [1.8.6](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.8.5...v1.8.6) - 2026-04-14

### Bug Fixes
* ensure the source map is referenced in the iife output when source maps are enabled ([f6bc57d](https://github.com/D1g1talEntr0py/tsbuild/commit/f6bc57d11cfd7f8289f85c37aea5b6ff983fc302))

### Chores
* **release:** 1.8.6 [skip ci] ([91ef896](https://github.com/D1g1talEntr0py/tsbuild/commit/91ef89600885bb06ec243a2852733067592d6ac0))
## [1.8.5](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.8.4...v1.8.5) - 2026-04-14

### Bug Fixes
* **iife:** resolve paths absolutely and output to nested directory ([7514592](https://github.com/D1g1talEntr0py/tsbuild/commit/7514592a039f02e070b71f4c30c6cd88a99bd17d))

### Chores
* **release:** 1.8.5 [skip ci] ([07b97df](https://github.com/D1g1talEntr0py/tsbuild/commit/07b97dfa64b458d66126ba45ddd4cae3c67a99ad))

### Build System
* **deps-dev:** bump typescript-eslint dependencies ([e4abe9f](https://github.com/D1g1talEntr0py/tsbuild/commit/e4abe9fe4083b89953f94f4cd17622387844b844))
## [1.8.4](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.8.3...v1.8.4) - 2026-04-12

### Performance Improvements
* **dts:** optimize declaration bundler module resolution and graph traversal ([59606c0](https://github.com/D1g1talEntr0py/tsbuild/commit/59606c0ccfe54ac74068fe6ab8f6d26d7edd97b6))
* **build:** delegate file writing to esbuild ([84a64e2](https://github.com/D1g1talEntr0py/tsbuild/commit/84a64e212a9dc7f309bb2dcbe74ffa990c06065b))

### Chores
* **perf:** add performance baseline documentation and benchmark script ([3e897aa](https://github.com/D1g1talEntr0py/tsbuild/commit/3e897aaa7a35022b8d9ec1d4222448973eb57a2b))
* **release:** 1.8.4 [skip ci] ([c91f2b0](https://github.com/D1g1talEntr0py/tsbuild/commit/c91f2b04b8c453f757320e9f13571e6345fdb7c3))
## [1.8.3](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.8.2...v1.8.3) - 2026-04-11

### Performance Improvements
* **core:** optimize build performance and decrease startup time ([5cc35a8](https://github.com/D1g1talEntr0py/tsbuild/commit/5cc35a8e0c6acc45dff38f6186e9f5b8f59ee8bf))

### Chores
* **deps:** update dependency @types/node to ^25.6.0 ([a99b720](https://github.com/D1g1talEntr0py/tsbuild/commit/a99b720acf5c2d3ed4116605e66fbd0f0174259f))
* **release:** 1.8.3 [skip ci] ([344390a](https://github.com/D1g1talEntr0py/tsbuild/commit/344390a203cbab1f60f9ffc74a8f96c4254fbdc4))
## [1.8.2](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.8.1...v1.8.2) - 2026-04-09

### Bug Fixes
* **build:** add handling for modules where the export uses 'as' ([d96f626](https://github.com/D1g1talEntr0py/tsbuild/commit/d96f626e7329188e702cd32bd8ba028810647d06))

### Chores
* **release:** 1.8.2 [skip ci] ([a08a54f](https://github.com/D1g1talEntr0py/tsbuild/commit/a08a54f135c2be0cec22805b4b845b06c7166004))
## [1.8.1](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.8.0...v1.8.1) - 2026-04-09

### Bug Fixes
* **iife:** ensure module exports are added to 'globalThis' ([23933af](https://github.com/D1g1talEntr0py/tsbuild/commit/23933af3534c86b20ee364aae67e955d3cf374a6))

### Chores
* **release:** 1.8.1 [skip ci] ([d40ff5c](https://github.com/D1g1talEntr0py/tsbuild/commit/d40ff5ca2571e9d470d4b783050f0593486413f5))
## [1.8.0](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.7.5...v1.8.0) - 2026-04-09

### Features
* **build:** add support for esbuild plugins and iife output ([b4ffefb](https://github.com/D1g1talEntr0py/tsbuild/commit/b4ffefbf01e0b3c1bb017f9ce0f87608235c9a6b))

### Chores
* **deps:** remove overrides from package.json and update watchr package ([7d87c0b](https://github.com/D1g1talEntr0py/tsbuild/commit/7d87c0b207a76a17c37fb10df2d1686d5f23713b))
* **deps:** update dependencies ([142c13f](https://github.com/D1g1talEntr0py/tsbuild/commit/142c13fff1425e477239ac7f8bdb0a8fcffd3c07))
* **release:** 1.8.0 [skip ci] ([6ea02ab](https://github.com/D1g1talEntr0py/tsbuild/commit/6ea02abc70345b8d5faf2be0afc1a96c1c898b23))

### Tests
* **plugins:** add tests for iife and resolve plugins ([63371eb](https://github.com/D1g1talEntr0py/tsbuild/commit/63371ebd3652831ae168a1fbc18f32d2d436707b))
## [1.7.5](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.7.4...v1.7.5) - 2026-04-07

### Bug Fixes
* **deps:** update vitest to latest to resolve CVE-2026-39363 ([4bd8055](https://github.com/D1g1talEntr0py/tsbuild/commit/4bd805572667f2b5e778c19ac70e5971e27f0c08))

### Chores
* **deps:** enforce latest esbuild and vite versions ([2894d8d](https://github.com/D1g1talEntr0py/tsbuild/commit/2894d8dea77f3c8743854cdf56d839705ab604f8))
* **release:** 1.7.5 [skip ci] ([e30f848](https://github.com/D1g1talEntr0py/tsbuild/commit/e30f8488b711bb1ab4b81c3f9b33ff13a63bbfe5))
## [1.7.4](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.7.3...v1.7.4) - 2026-04-06

### Bug Fixes
* **typescript:** address regression where 'noEmit' would not catch all type errors ([ece0de2](https://github.com/D1g1talEntr0py/tsbuild/commit/ece0de27a4e3019c3dfc437e40894b61a7ac04a3))

### Chores
* **release:** 1.7.4 [skip ci] ([c08f105](https://github.com/D1g1talEntr0py/tsbuild/commit/c08f105a05d3208aecc706fcfe1bf9ee332fa3a7))

### Code Refactoring
* **types:** add explicit return types to support isolateddeclarations ([ca0b2ee](https://github.com/D1g1talEntr0py/tsbuild/commit/ca0b2ee7757de487a5bf64d36fd346faf35adba4))
## [1.7.3](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.7.2...v1.7.3) - 2026-04-04

### Bug Fixes
* update esbuild and remaining dependencies ([d9fd8e3](https://github.com/D1g1talEntr0py/tsbuild/commit/d9fd8e31d2598cc8efc657eb594cb7c8985767d8))

### Chores
* **docs:** remove AI generate document unrelated to the project ([3f31ad1](https://github.com/D1g1talEntr0py/tsbuild/commit/3f31ad1ce93deff047a859961514e3978633fc6a))
* **release:** 1.7.3 [skip ci] ([f7d35a3](https://github.com/D1g1talEntr0py/tsbuild/commit/f7d35a31847401993bb236a970fc381a261debf6))
## [1.7.2](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.7.1...v1.7.2) - 2026-04-01

### Bug Fixes
* resolve regex state, circular dependencies, and path handling ([321769c](https://github.com/D1g1talEntr0py/tsbuild/commit/321769cd3bf64bb3d40e06ae3b437d121dbe3fda))

### Chores
* **deps:** updated dev dependencies ([4137a8c](https://github.com/D1g1talEntr0py/tsbuild/commit/4137a8cc6f79110297347a02a9b9fef32e35d865))
* update dependencies and release configuration ([3f19d52](https://github.com/D1g1talEntr0py/tsbuild/commit/3f19d52c7f199ddbf4afcd91a1b52d79d6c25bd3))
* **release:** 1.7.2 [skip ci] ([84ae9bc](https://github.com/D1g1talEntr0py/tsbuild/commit/84ae9bc78504d2da5a7018bcd52f2526920bf1d5))

### Code Refactoring
* improve type definitions and utility names ([dc21288](https://github.com/D1g1talEntr0py/tsbuild/commit/dc21288c723217b678630371b6aacead82fef47c))
## [1.7.1](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.7.0...v1.7.1) - 2026-03-29

### Styles
* update editorconfig indent size to 2 ([e56b2b6](https://github.com/D1g1talEntr0py/tsbuild/commit/e56b2b6dc13e4b53ff064db8a8b950cc1c6b23ae))

### Chores
* **release:** 1.7.1 [skip ci] ([0f6994e](https://github.com/D1g1talEntr0py/tsbuild/commit/0f6994ecfe20380028ace534f5f616e0fcf3005a))

### Code Refactoring
* **bundler:** remove internal index files and improve declaration bundling ([0299420](https://github.com/D1g1talEntr0py/tsbuild/commit/0299420b919a09fab5f3988124296e8105a21c7f))
## [1.7.0](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.6.5...v1.7.0) - 2026-03-27

### Features
* **build:** add support for ES2025 ScriptTarget ([2aecca9](https://github.com/D1g1talEntr0py/tsbuild/commit/2aecca9dc4ac67cd3e27021e34054a7c7552ebe9))

### Bug Fixes
* **dts:** infer reference types for node protocols and correct module mapping ([03c4ec5](https://github.com/D1g1talEntr0py/tsbuild/commit/03c4ec5859b3741b7f30d590b38ea9c729128eea))
* **env:** support dynamic process.env extraction in config values ([9469b59](https://github.com/D1g1talEntr0py/tsbuild/commit/9469b5963d9ac5c1473bf500e96baa841b04b586))
* **release:** manually update the workspace file since pnpm can't seem to get it right ([8795a74](https://github.com/D1g1talEntr0py/tsbuild/commit/8795a7497ab9cc26991001ef09145f8d92097841))

### Documentation
* **EADDRINUSE:** add issue draft for WSL2 network issue ([5f5ea0d](https://github.com/D1g1talEntr0py/tsbuild/commit/5f5ea0d31f6df8e85a4e586c5f8018a56e5b2702))
* **README:** update isolatedModules and TS strict requirements ([c4a4917](https://github.com/D1g1talEntr0py/tsbuild/commit/c4a491791b8ad9d90c909ce9a2f8d03e1aeb0521))

### Chores
* **vscode:** set TS SDK path in settings ([6e66224](https://github.com/D1g1talEntr0py/tsbuild/commit/6e6622483d6648ba6cf283b362622665bd1dbede))
* **deps:** update package and lockfile dependencies ([5a9f062](https://github.com/D1g1talEntr0py/tsbuild/commit/5a9f0623ffc63b42ddcdd7d2bc1882510f0a7d60))
* **release:** 1.7.0 [skip ci] ([eacd338](https://github.com/D1g1talEntr0py/tsbuild/commit/eacd338776f198d3d09dde1d6b3e2fb7e3366b6c))

### Code Refactoring
* **style:** remove explicit return types and clean up syntax ([c306735](https://github.com/D1g1talEntr0py/tsbuild/commit/c306735aefb8ff4d4227f5bdaae21e7d0ed53f32))
* **core:** simplify promise handling in TypeScript build configuration ([e7b154a](https://github.com/D1g1talEntr0py/tsbuild/commit/e7b154ad9cf38347bf93cb3a48301753cead58e0))

### Tests
* **compat:** introduce multi-version TypeScript testing script ([3ad98b8](https://github.com/D1g1talEntr0py/tsbuild/commit/3ad98b8cc914d6e7c37237713b11568e97ef1bbf))

### Continuous Integration
* **github:** add workflow for testing TypeScript compatibility ([0c9bbbf](https://github.com/D1g1talEntr0py/tsbuild/commit/0c9bbbf8301ad66c4321fa9878169d66bbb1eda7))
## [1.6.5](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.6.4...v1.6.5) - 2026-03-21

### Chores
* **release:** 1.6.5 [skip ci] ([953ed26](https://github.com/D1g1talEntr0py/tsbuild/commit/953ed26febf839be184c54b9b3a814174e496c46))

### Code Refactoring
* **bundler:** remove unused getModuleExports method ([40be90c](https://github.com/D1g1talEntr0py/tsbuild/commit/40be90ce03de5ada924ac6ac5d0966cceda7ade1))

### Tests
* add json, incremental-build-cache tests and shared declaration fixtures ([dadea76](https://github.com/D1g1talEntr0py/tsbuild/commit/dadea76ceb2fa487124031bbef2b2532195a60dd))
* rewrite test suite with parameterized patterns and expanded coverage ([dd30d90](https://github.com/D1g1talEntr0py/tsbuild/commit/dd30d901a7bcffcf743ae7bb91d6309377cdb49d))
## [1.6.4](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.6.3...v1.6.4) - 2026-03-21

### Bug Fixes
* **logging:** bypass formatting for empty error message arrays ([7ced5ad](https://github.com/D1g1talEntr0py/tsbuild/commit/7ced5ad268029ee763bafdfeda405c50faec8ad3))

### Performance Improvements
* **plugins:** optimize build plugins and file operations ([d566922](https://github.com/D1g1talEntr0py/tsbuild/commit/d5669224bff868001baf43a99efb409ec33d521e))

### Chores
* **deps:** update watchr and eslint dependencies ([619d559](https://github.com/D1g1talEntr0py/tsbuild/commit/619d559159bb358cef75b36e99223999a0c6da57))
* **release:** 1.6.4 [skip ci] ([3aad9db](https://github.com/D1g1talEntr0py/tsbuild/commit/3aad9dbeef5523627245f2ae67711c79fc679e6d))
## [1.6.3](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.6.2...v1.6.3) - 2026-03-18

### Bug Fixes
* updated regex to allow minified output to have the proper extensions in the imports ([23ab153](https://github.com/D1g1talEntr0py/tsbuild/commit/23ab153ec4e1e07a10a4c21b692491031557f03b))

### Chores
* **release:** 1.6.3 [skip ci] ([376a4ab](https://github.com/D1g1talEntr0py/tsbuild/commit/376a4ab6e799e010931fcf1ab68cc98a3fadbbdf))
## [1.6.2](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.6.1...v1.6.2) - 2026-03-18

### Bug Fixes
* **compiler:** rewrite relative specifiers to include .js extension ([39bc1a1](https://github.com/D1g1talEntr0py/tsbuild/commit/39bc1a19d6d79cebb298e7717435591099f47c11))

### Chores
* **workspace:** update workspace configurations and metadata ([af85d4d](https://github.com/D1g1talEntr0py/tsbuild/commit/af85d4d72aa726a9f1d2b5ef60dc2e3beae8318c))
* **release:** 1.6.2 [skip ci] ([68bbcec](https://github.com/D1g1talEntr0py/tsbuild/commit/68bbcecf7df4c32c03aed11e7ff1cb640b4e5439))
## [1.6.1](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.6.0...v1.6.1) - 2026-03-18

### Bug Fixes
* **test:** workaround vitest 4.1 decorator regression ([e018d99](https://github.com/D1g1talEntr0py/tsbuild/commit/e018d99561fad324f4f8c73bf34fd6b4fcd881e5))

### Chores
* **style:** add editorconfig ([55d07cb](https://github.com/D1g1talEntr0py/tsbuild/commit/55d07cb8090f6874e7f16a5c7943309e6ade8f64))
* **pkg:** update package manager and project scripts ([57a0ff3](https://github.com/D1g1talEntr0py/tsbuild/commit/57a0ff3aa552d49aa56745bd0179ee245fd70ac7))
* **release:** 1.6.1 [skip ci] ([13f2896](https://github.com/D1g1talEntr0py/tsbuild/commit/13f289692810894fd4dfb082b06a07e1e64dd871))

### Continuous Integration
* force actions to use Node.js 24 ([9eaac47](https://github.com/D1g1talEntr0py/tsbuild/commit/9eaac47d702c40ce9d8aeb7b7e6d990ccfa3b51d))
* updated actions to latest versions ([a5a7b0f](https://github.com/D1g1talEntr0py/tsbuild/commit/a5a7b0f36420cad83192fca489c5ff9bc376b9d7))
* upgrade github actions runner versions ([b9ed4f7](https://github.com/D1g1talEntr0py/tsbuild/commit/b9ed4f72294dee56713155623b016fc4951c8931))
## [1.6.0](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.5.0...v1.6.0) - 2026-03-12

### Features
* **logger:** add ANSI-safe header width and styled build banner ([6dd2e72](https://github.com/D1g1talEntr0py/tsbuild/commit/6dd2e72306dcc29998b2a1900c51e044d5cd0b9a))

### Bug Fixes
* **incremental:** prevent false change detection on .tsbuildinfo writes ([8cb4d96](https://github.com/D1g1talEntr0py/tsbuild/commit/8cb4d9631336d1a2a4401da0b1bcdacdc873bb6a))

### Performance Improvements
* **logger:** filter sub-steps below 5ms to reduce build output noise ([fe37d37](https://github.com/D1g1talEntr0py/tsbuild/commit/fe37d375ca8f3ee79f3c1602cc0240f0d6aefd94))

### Documentation
* update runtime requirements, watchr link, and exports docs ([5fe88a8](https://github.com/D1g1talEntr0py/tsbuild/commit/5fe88a82785f56743f82e68622e9986924444b10))

### Chores
* **deps:** update dependencies ([3b4a3ac](https://github.com/D1g1talEntr0py/tsbuild/commit/3b4a3acacd4306e9110b1d1858ce2e43326c8c31))
* **release:** 1.6.0 [skip ci] ([01368a4](https://github.com/D1g1talEntr0py/tsbuild/commit/01368a4d4bf404c1d6b9c057d60037c8bcad6c21))

### Build System
* **deps:** bump esbuild, vitest, and related packages ([4f10321](https://github.com/D1g1talEntr0py/tsbuild/commit/4f10321b7772e0ea6c94faa86d38f3156d3a0f7b))
## [1.5.0](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.4.1...v1.5.0) - 2026-03-08

### Features
* **compiler:** force declarationDir to undefined in overrides ([f1fd8ef](https://github.com/D1g1talEntr0py/tsbuild/commit/f1fd8efb22658cedf75f296567fc96af618731c8))
* **compiler:** always inject 'node' into compiler types ([04f1e68](https://github.com/D1g1talEntr0py/tsbuild/commit/04f1e680dc9a8a76458fd82831f007463588fa6b))

### Documentation
* update minimum node.js version to 22+ ([39e4a31](https://github.com/D1g1talEntr0py/tsbuild/commit/39e4a319afe4718b052ee2170583e9a928c2dc8a))

### Chores
* **ci:** update the noode version for the README.md badge and packageManager pnpm version ([89467c9](https://github.com/D1g1talEntr0py/tsbuild/commit/89467c98966ea232fc015df8c6e5fbcaeb327b55))
* **docs:** moved quick start section after installation and fixed some spelling errors ([ea23a1a](https://github.com/D1g1talEntr0py/tsbuild/commit/ea23a1a3e2a576c73caaa79514db3306576cd1fd))
* **docs:** update the incremental builds section ([9a97187](https://github.com/D1g1talEntr0py/tsbuild/commit/9a971879a09a48ffb91177a34a3b9daaa8046f38))
* **release:** 1.5.0 [skip ci] ([a8af98d](https://github.com/D1g1talEntr0py/tsbuild/commit/a8af98d7bfb196458890739046bbdfdf1fa6b453))

### Tests
* **compiler:** add tests for declarationDir and types overrides ([a5ba00a](https://github.com/D1g1talEntr0py/tsbuild/commit/a5ba00a8ed1190ff531e1dbb0af4db8880bbb18f))
## [1.4.1](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.4.0...v1.4.1) - 2026-03-08

### Bug Fixes
* **ci:** drop node 20 and fix publish git checks ([3ff1b23](https://github.com/D1g1talEntr0py/tsbuild/commit/3ff1b239fcc1f7d2d0814bc59d3a61632671e043))

### Chores
* **release:** 1.4.1 [skip ci] ([0b2223c](https://github.com/D1g1talEntr0py/tsbuild/commit/0b2223c376950c3591638e72621d50678c077ec1))
## [1.4.0](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.3.2...v1.4.0) - 2026-03-08

### Features
* **cache:** add isValid() to BuildCache interface ([2987352](https://github.com/D1g1talEntr0py/tsbuild/commit/2987352e2391ccf62c032e68ee668468cd18ddf0))

### Documentation
* expand Quick Start section in README ([c31223b](https://github.com/D1g1talEntr0py/tsbuild/commit/c31223b8296100af4899fcdec468580b5fe72a4f))

### Chores
* **release:** 1.4.0 [skip ci] ([2c77346](https://github.com/D1g1talEntr0py/tsbuild/commit/2c77346b50c13bd7b9bb16949118adeff46936c2))

### Build System
* update package metadata, deps, and release config ([f203cf1](https://github.com/D1g1talEntr0py/tsbuild/commit/f203cf1611b337509e1f8c30d3b3ff9aebd28f1e))
## [1.3.2](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.3.1...v1.3.2) - 2026-03-01

### Bug Fixes
* updated the entry point inferrence handling message to be more helpful ([eeddaaa](https://github.com/D1g1talEntr0py/tsbuild/commit/eeddaaab6faf553098cbf0e85ecd9f0c05d22718))

### Chores
* **release:** 1.3.2 [skip ci] ([8214f51](https://github.com/D1g1talEntr0py/tsbuild/commit/8214f518172c55eb29af09dbd652080edbf0e633))

### Tests
* remove test coverage ([6f2ba17](https://github.com/D1g1talEntr0py/tsbuild/commit/6f2ba17ce701d2b37232ab0f8fb64f4891557bee))
## [1.3.1](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.3.0...v1.3.1) - 2026-03-01

### Bug Fixes
* **entry-points:** Resolves conditional exports ([65a5d48](https://github.com/D1g1talEntr0py/tsbuild/commit/65a5d4835ba51e906422982ad1e4d1ba83eeae94))

### Documentation
* updated readme to include tsdown in the tool comparison section ([ad3f38a](https://github.com/D1g1talEntr0py/tsbuild/commit/ad3f38a38d05314aabbcc10bba1e55856b50086d))

### Chores
* **repo:** Updates ignore and README badges ([9bdd6ce](https://github.com/D1g1talEntr0py/tsbuild/commit/9bdd6ce61a2f97b92ede9f118df7b20aaabb0074))
* **release:** 1.3.1 [skip ci] ([5029a74](https://github.com/D1g1talEntr0py/tsbuild/commit/5029a74bd9ac04f75bc37b95759c3c43da41fa56))
## [1.3.0](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.2.5...v1.3.0) - 2026-02-28

### Features
* **logger:** add sub-step tree logging to performance output ([2a775ca](https://github.com/D1g1talEntr0py/tsbuild/commit/2a775ca35d4b3524d2862f6e3b5e15040c2efb55))
* **type-script-project:** add per-phase timing to type-check step ([acaf8a0](https://github.com/D1g1talEntr0py/tsbuild/commit/acaf8a0c432bb9d340f2441a59577153c7d67ade))

### Performance Improvements
* **file-manager:** defer emit work and make cache saves async ([afe576b](https://github.com/D1g1talEntr0py/tsbuild/commit/afe576b5969c7088ccfd77a22e6cd0b6555e1974))

### Chores
* **release:** 1.3.0 [skip ci] ([3f09236](https://github.com/D1g1talEntr0py/tsbuild/commit/3f09236766e27e3b479f1129d9397cbba65fee8d))
## [1.2.5](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.2.4...v1.2.5) - 2026-02-28

### Bug Fixes
* **type-check:** include semantic diagnostics in type-check ([2a3400a](https://github.com/D1g1talEntr0py/tsbuild/commit/2a3400a73aef2a6b6ac6c3e29ad56369c666ea6a))
* **decorator-metadata:** make @swc/core a true optional dep ([69d3571](https://github.com/D1g1talEntr0py/tsbuild/commit/69d35717e6f941cf9591097629b51858d3d282f0))

### Chores
* **release:** 1.2.5 [skip ci] ([1e6107e](https://github.com/D1g1talEntr0py/tsbuild/commit/1e6107e44c9557174b06e351a8059e8e656e7b74))
## [1.2.4](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.2.3...v1.2.4) - 2026-02-28

### Chores
* **release:** 1.2.4 [skip ci] ([d29c88a](https://github.com/D1g1talEntr0py/tsbuild/commit/d29c88a0d81136ae4d36d49e54cd290420db562d))

### Code Refactoring
* **deps:** remove @swc/core optional dependency ([6eeff9a](https://github.com/D1g1talEntr0py/tsbuild/commit/6eeff9af10e8e0ca469699cccd580127c5160df5))
## [1.2.3](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.2.2...v1.2.3) - 2026-02-25

### Bug Fixes
* **deps:** update minimatch ([958d33f](https://github.com/D1g1talEntr0py/tsbuild/commit/958d33ffed3a53997b260afe6e2dc40b9553681a))

### Chores
* **release:** 1.2.3 [skip ci] ([b9f8f1b](https://github.com/D1g1talEntr0py/tsbuild/commit/b9f8f1b931d2788bb89fd0a3aab3b7cbe59167fe))
## [1.2.2](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.2.1...v1.2.2) - 2026-02-25

### Bug Fixes
* **entry-points:** use file stem instead of package name for root export ([f641c1f](https://github.com/D1g1talEntr0py/tsbuild/commit/f641c1f0f6e20d79ac9566297b204458d4c37699))
* **build:** log configuration errors before exiting ([7a2497a](https://github.com/D1g1talEntr0py/tsbuild/commit/7a2497ae68be5924f19c61aab3936d0f0805453a))

### Chores
* **release:** 1.2.2 [skip ci] ([7cd8c03](https://github.com/D1g1talEntr0py/tsbuild/commit/7cd8c035243de8820e37d9a525ca7faf1354c5c4))

### Tests
* **entry-points:** update tests to reflect file-stem entry naming ([38c296d](https://github.com/D1g1talEntr0py/tsbuild/commit/38c296d1441ecfb435e6b7fd69493ab936be11fc))
## [1.2.1](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.2.0...v1.2.1) - 2026-02-25

### Bug Fixes
* **paths:** return false for non-existent paths in type checks ([393856c](https://github.com/D1g1talEntr0py/tsbuild/commit/393856cfff44dedffa1e63b3f5fa5a9b3863d023))
* **type-script-project:** validate entry points exist and suppress unhandled rejection ([758be03](https://github.com/D1g1talEntr0py/tsbuild/commit/758be0311f505f9f0417036912a35a186dfa96fc))

### Chores
* **release:** 1.2.1 [skip ci] ([5960a2a](https://github.com/D1g1talEntr0py/tsbuild/commit/5960a2adee5baac9725c7a401e9a828bff695d78))
## [1.2.0](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.1.3...v1.2.0) - 2026-02-24

### Features
* **entry-points:** add unscoped name support and drop .mjs mapping ([d11c55e](https://github.com/D1g1talEntr0py/tsbuild/commit/d11c55e994b6ca780b52e67ad7c8c6dda26c8a9b))

### Documentation
* update README with new features and revised benchmarks ([2f31418](https://github.com/D1g1talEntr0py/tsbuild/commit/2f3141830cca6d7dc3d2ecea5efae87a6cdd56a6))

### Chores
* consolidate agent guidelines into copilot-instructions ([0830c1c](https://github.com/D1g1talEntr0py/tsbuild/commit/0830c1c47b583fac5ce3d472f52694cc073b1f33))
* **release:** make all commit types visible in changelog ([f884bcf](https://github.com/D1g1talEntr0py/tsbuild/commit/f884bcf888927bb9c273aa52962de1cd742b91c3))
* **release:** 1.2.0 [skip ci] ([9a2cf63](https://github.com/D1g1talEntr0py/tsbuild/commit/9a2cf6319343cfb5fb39dd2858fc87aa017090e6))

### Code Refactoring
* **type-script-project:** remove unused packageJson field ([96c5659](https://github.com/D1g1talEntr0py/tsbuild/commit/96c5659ac9e9617feea3454414880b8ebb23f466))

### Tests
* **entry-points:** update tests for .mjs removal and scoped names ([1eba92d](https://github.com/D1g1talEntr0py/tsbuild/commit/1eba92d4ed914182bf0445684ec415c17b4dba7b))
## [1.1.3](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.1.2...v1.1.3) - 2026-02-24

### Bug Fixes
* **dts:** improve circular dependency detection with full cycle path ([b5bbb2b](https://github.com/D1g1talEntr0py/tsbuild/commit/b5bbb2bf6028eca05cdf13d6d7eb24058917a0f6))

### Chores
* **release:** 1.1.3 [skip ci] ([9a491b4](https://github.com/D1g1talEntr0py/tsbuild/commit/9a491b450966a6f33b3a295fd96131b714572c85))

### Build System
* **deps:** bump eslint and eslint-plugin-jsdoc ([376c8f9](https://github.com/D1g1talEntr0py/tsbuild/commit/376c8f96f944116be8fc67089e1ed3c6f5f97d2e))
## [1.1.2](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.1.1...v1.1.2) - 2026-02-24

### Bug Fixes
* **bundler:** flatten qualified names from bundled namespace imports ([883c4a4](https://github.com/D1g1talEntr0py/tsbuild/commit/883c4a4e47df1d2de7e91e549e37cae0c09753e8))

### Chores
* **release:** 1.1.2 [skip ci] ([9b494bd](https://github.com/D1g1talEntr0py/tsbuild/commit/9b494bd319a14a9d9929f9b941981c33726e13a8))

### Tests
* **bundler:** add regression tests for namespace alias flattening and rename reinsertion ([2b21ec5](https://github.com/D1g1talEntr0py/tsbuild/commit/2b21ec5d4446a64e6efb7e4aea142d39e626cdbc))
## [1.1.1](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.1.0...v1.1.1) - 2026-02-24

### Bug Fixes
* **dts:** correct scoped package name in DTS output ([9c40f48](https://github.com/D1g1talEntr0py/tsbuild/commit/9c40f48a896d5dab7d05c130eb624d288d0f6967))

### Chores
* **release:** 1.1.1 [skip ci] ([8ff8052](https://github.com/D1g1talEntr0py/tsbuild/commit/8ff8052153191eae7cbbf5575cf6a84b18f931e0))
## [1.1.0](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.0.3...v1.1.0) - 2026-02-24

### Features
* **entry-points:** infer entry points from package.json when none configured ([a3c73da](https://github.com/D1g1talEntr0py/tsbuild/commit/a3c73da481e4e59416e2f6e4483e932c525d0968))

### Bug Fixes
* **dts:** separate external declarations, fix rename collisions, warn on circular deps ([5daeb0a](https://github.com/D1g1talEntr0py/tsbuild/commit/5daeb0a227b502a6fda29f24d756dfc1f1fb7df6))
* **dts:** fix modifier removal eating next token's leading character ([7a0f903](https://github.com/D1g1talEntr0py/tsbuild/commit/7a0f90321ca00879557ec55e2464b72d97bfe528))
* **errors:** make UnsupportedSyntaxError extend BundleError with exit code 2 ([ee239c9](https://github.com/D1g1talEntr0py/tsbuild/commit/ee239c97a05b0f2fb58e911ab83cd90519ffd3b8))

### Chores
* **release:** 1.1.0 [skip ci] ([42369c8](https://github.com/D1g1talEntr0py/tsbuild/commit/42369c82eac676ee60282c6179daee417ed3b0f0))
## [1.0.3](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.0.2...v1.0.3) - 2026-02-24

### Bug Fixes
* **dts:** fix identifier rename whitespace bug and optimise directory lookups ([1321f06](https://github.com/D1g1talEntr0py/tsbuild/commit/1321f065be435d37cfd524e2bd11908e4c57c5db))
* **build:** fix --force flag, new-file watch handling, and minor correctness issues ([c005d19](https://github.com/D1g1talEntr0py/tsbuild/commit/c005d19c406aafd44c54836f4ca38026f72a2ba5))

### Documentation
* **copilot-instructions:** clarify commit type semantics ([c4bbf58](https://github.com/D1g1talEntr0py/tsbuild/commit/c4bbf58dd04a989c3be73b24ae0dec49346558b0))

### Chores
* **release:** 1.0.3 [skip ci] ([08ed806](https://github.com/D1g1talEntr0py/tsbuild/commit/08ed806610f765e7e30fe8c629c25bd5a6e15a50))

### Code Refactoring
* clean up dead code and simplify type constraints ([3ccfd81](https://github.com/D1g1talEntr0py/tsbuild/commit/3ccfd81f146b968ed1e4af46971927261a9eea36))

### Continuous Integration
* fix npm auth and asset glob in release config ([49dba06](https://github.com/D1g1talEntr0py/tsbuild/commit/49dba061403ae87b2c4c8a7121d2919b30591557))
## [1.0.2](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.0.1...v1.0.2) - 2026-02-24

### Bug Fixes
* **ci:** attach npm package tarball to github release ([b0c0c49](https://github.com/D1g1talEntr0py/tsbuild/commit/b0c0c49a868eabf7da9d86608c8d53f6056cb201))

### Chores
* **release:** 1.0.2 [skip ci] ([47c454d](https://github.com/D1g1talEntr0py/tsbuild/commit/47c454de46f1a242018b424bbe76c79b9fe0d439))
## [1.0.1](https://github.com/D1g1talEntr0py/tsbuild/compare/v1.0.0...v1.0.1) - 2026-02-24

### Bug Fixes
* **ci:** add registry-url to setup-node for trusted publisher OIDC ([420d520](https://github.com/D1g1talEntr0py/tsbuild/commit/420d5200bf0685b57d2713fe59bebae49981fdfe))
* **ci:** use exec plugin for npm publish to support trusted publishers ([89efe13](https://github.com/D1g1talEntr0py/tsbuild/commit/89efe130d17d417962a3b27735990629343ee11c))

### Documentation
* add release process guide and commit guidelines ([1f6a54a](https://github.com/D1g1talEntr0py/tsbuild/commit/1f6a54a686334a7b58398b48434cecb92bda10da))

### Chores
* Cleanup AI slop ([00da3fd](https://github.com/D1g1talEntr0py/tsbuild/commit/00da3fd3d16e24c2d56cf52a7949b02d64b34f71))
* **main:** release 1.0.0 ([727c186](https://github.com/D1g1talEntr0py/tsbuild/commit/727c186e56410a52d420989a4b1b9dfc41a8c8a9))
* enforce Conventional Commits via hooks and CI ([c29b3a3](https://github.com/D1g1talEntr0py/tsbuild/commit/c29b3a33fa6de5190b0f6a64ade202f919947c81))
* **deps:** bump dev and optional dependencies ([fe538fc](https://github.com/D1g1talEntr0py/tsbuild/commit/fe538fcadacbe3128ef62f86fe862059812fe884))
* **release:** 1.0.1 [skip ci] ([be5cc55](https://github.com/D1g1talEntr0py/tsbuild/commit/be5cc5553ef0ef84bd010993fbcb62960d4a6a70))

### Tests
* Resolve CI test failures for SWC decorator metadata and clean build ([0859a6c](https://github.com/D1g1talEntr0py/tsbuild/commit/0859a6cb9395dc22ca82fd617aefd2bd2c38a8bf))
* Increase timout for tests and turn off fail-fast for CI ([216beb0](https://github.com/D1g1talEntr0py/tsbuild/commit/216beb07df662d7cc77e429fc0e01f0bc6bb1aa3))

### Continuous Integration
* Add missing 'packageManager' to package.json ([1cca406](https://github.com/D1g1talEntr0py/tsbuild/commit/1cca406eaa870d6bd64d986d78fb113afa0eebfa))
* Added 'publishConfig' to package.json ([4fb8c85](https://github.com/D1g1talEntr0py/tsbuild/commit/4fb8c8522d4a3611f55f724a9885ba8eafceac83))
* Fix code coverage to include the full git history ([870f5f9](https://github.com/D1g1talEntr0py/tsbuild/commit/870f5f9e02cc186590152b338a4b50024027d069))
* migrate from release-please to semantic-release ([a8642eb](https://github.com/D1g1talEntr0py/tsbuild/commit/a8642ebac7b396d0aef431c5cd85bad91ef5ea6d))

### Other Changes
* Merge pull request #1 from D1g1talEntr0py/release-please--branches--main--components--tsbuild ([241554e](https://github.com/D1g1talEntr0py/tsbuild/commit/241554eecf6463ef1fa9a3ea1bf7f53f92c760d1))
* Update dev dependencies and lockfile for latest tooling ([7e406a2](https://github.com/D1g1talEntr0py/tsbuild/commit/7e406a2bf5299efbcbbf70a6502688f287927847))
* Add Codecov upload to CI and document project badges ([81aa9ee](https://github.com/D1g1talEntr0py/tsbuild/commit/81aa9ee9b8b80fc07259c1b38290af7325dcd3d4))
## [1.0.0](https://github.com/D1g1talEntr0py/tsbuild/commits/v1.0.0) - 2026-02-16

### Features
* initial release ([8a49106](https://github.com/D1g1talEntr0py/tsbuild/commit/8a49106dcc03c911b1670ed07e86c29717007a26))
