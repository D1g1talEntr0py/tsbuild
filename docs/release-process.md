# Release Process

## Overview

This project uses [git-cliff](https://git-cliff.org/) and [Conventional Commits](https://www.conventionalcommits.org). The workflow calculates the version from commits since the latest stable `v` tag, regenerates the full changelog from Git history, publishes to npm, and creates a GitHub release. There are no manual version bumps.

## Step-by-Step: Making a Release

### 1. Write Code on a Feature Branch

```sh
git checkout -b feat/my-feature
```

### 2. Commit Using Conventional Commit Messages

Use `type(optional-scope): description`. To enable the commit-message hook locally, run `git config core.hooksPath .githooks`.

| Type | Bump | Example |
|---|---|---|
| `feat` | Minor (`1.x.0`) | `feat: add watch mode` |
| `fix` | Patch (`1.0.x`) | `fix: resolve path edge case` |
| `perf` | Patch (`1.0.x`) | `perf: cache module resolution` |
| `revert` | Patch (`1.0.x`) | `revert: undo feature X` |

Any conventional type with `!` (for example `refactor(core)!: remove an API`) or a `BREAKING CHANGE:` / `BREAKING-CHANGE:` footer triggers a **major** bump (`x.0.0`). The footer must be separated from the subject or body by a blank line, or follow another footer:

```text
feat: drop old runtime support

BREAKING CHANGE: Minimum Node.js version is now 24.11.1.
```

`docs`, `style`, `chore`, `refactor`, `test`, `build`, `ci`, and other types do **not** trigger releases on their own. They still appear in the changelog when a later release occurs. Unconventional commits are also included under **Other Changes**. The changelog includes all commits, including release commits; no types are filtered out.

### 3. Push and Open a Pull Request

```sh
git push -u origin feat/my-feature
```

Open a PR targeting `main`. CI runs lint, type-check, tests/coverage, and build across Node.js 24 and 26. All checks must pass.

### 4. Merge to `main`

The commit messages on `main` are what determines eligibility. With a **squash merge**, edit the squash message to retain the correct conventional type, scope, and breaking marker/footer. With a **merge commit**, each individual commit is analyzed. Use the conventional format for all commits, even if they do not independently release.

### 5. Automated Release

The `publish.yml` workflow does not run on pushes directly. It starts only after the `CI` workflow completes **successfully** for a push to `main`, checks out the exact commit CI tested, and serializes releases. It skips cleanly when CI failed or when `main` has already moved past the tested commit (the newer commit's CI run triggers its own release). Otherwise it:

1. Fetches all Git history and tags and checks commits since the latest stable release tag for eligibility.
2. Calculates the next version using `git cliff --bumped-version`; empty or unchanged results are skipped.
3. Installs dependencies and runs `pnpm audit`, `pnpm lint`, `pnpm type-check`, and `pnpm test:coverage`.
4. Generates release notes from unreleased commits and regenerates the **full** `CHANGELOG.md` from Git history.
5. Updates `package.json` without an automatic npm Git tag, then runs `pnpm build --minify`, `pnpm pack`, and package-content validation.
6. Rechecks that the tested commit is still the tip of `main`, then publishes to npm with provenance via Trusted Publishing.
7. Commits `CHANGELOG.md` and `package.json` on top of the tested commit with `[skip ci]`, tags it, and atomically pushes the branch and tag.
8. Creates a GitHub release with the notes and the package artifact.

Non-release-only pushes do not modify the changelog or package version; their commits are included when a subsequent release regenerates the full history.

To retry a release, re-run the latest `CI` run for `main` from the Actions tab; a successful re-run triggers the release again. There is no manual Release trigger, so CI cannot be bypassed.

### 6. Verify

- Check the [Actions tab](../../actions) for the workflow run.
- Check [npm](https://www.npmjs.com/package/@d1g1tal/tsbuild) for the published version.
- Check [Releases](../../releases) for the GitHub release and artifact.

## Local Preview

Install the same git-cliff version as CI (`2.14.2`). From the repository root, run:

```sh
git log "$(git describe --tags --abbrev=0)..HEAD" --format='%s%n%b'
git cliff --github-repo D1g1talEntr0py/tsbuild --bumped-version
git cliff --github-repo D1g1talEntr0py/tsbuild --unreleased --strip header
git cliff --github-repo D1g1talEntr0py/tsbuild
```

The workflow checks the commit subjects and breaking footers shown by `git log` before using git-cliff's version: git-cliff itself can suggest a patch for arbitrary commits. The last two commands print output without modifying the changelog. To preview a specific upcoming version, add `--tag vX.Y.Z` to those two commands. Set `GITHUB_TOKEN` if you encounter GitHub API rate limits.

## Troubleshooting

**No release was created after merging:**
- Only `feat`, `fix`, `perf`, `revert`, and conventional commits marked breaking trigger releases. `refactor` alone does not release.
- The release runs only after `CI` succeeds for that push. Check that the CI run passed and that no newer commit landed on `main` before it finished.

**Wrong version bump:**
- Check the actual commit subject and footer on `main`. `feat` bumps minor, `fix`/`perf`/`revert` bump patch, and breaking commits bump major, even for other types.

**npm publish failed:**
- Verify the `npm` environment exists in GitHub Settings → Environments and that Trusted Publishing is configured on npmjs.com for this repository and the `publish.yml` workflow.

**npm published, but GitHub Release is missing:**
- The workflow publishes before committing/tagging and creating the GitHub release. Inspect the failed run and create the missing GitHub release from the existing tag if npm already published; do not rerun a publish of the same version. If the tag is also missing, first verify the npm version and coordinate with the maintainer before retrying or manually tagging the release commit.
