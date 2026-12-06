# Dependabot pull requests with a CI check

## Intent

The project is trunk-based. Dependabot updates are the one exception: they arrive as pull requests. Each one runs the
full check suite before the owner merges it by hand. This lands before the GitHub Pages deploy
(`2026-12-04-github-pages-deploy-design.md`), which builds on the CI added here.

## Goals

- Dependabot opens weekly update pull requests for `npm` and `github-actions`.
- Every pull request runs, in order: `npm run lint` (includes typecheck), `npm test`, `npm run build`, e2e.
- Pass or fail shows on the pull request; the owner merges.

## Non-goals

- Auto-merge, auto-approve, or any workflow that writes to the pull request.
- Branch protection or required status checks.
- Pre-commit hook revisions (stay on `pre-commit autoupdate` by hand) and the Node version in `mise.toml`.
- Checks on push to `main` (the Pages deploy workflow covers that later).
- Security-only update tuning beyond what the version updates already deliver.

## Constraints

- Repo is private for now; Actions minutes count against the free quota.
- Node comes from `mise.toml` (`node = "26"`).
- Dependabot pull request runs get a read-only token and no secrets; the checks need neither.
- `talks/example/talk.md` documents tooling changes in the same change (`AGENTS.md`).

## Approaches

- A. Reusable `build-and-test.yml` now, called by `ci.yml`. Ready for the Pages `deploy.yml`, but an indirection with
  one caller until then.
- **B. Single `ci.yml` with inline steps (picked).** Simplest thing that serves today; the Pages work extracts the
  reusable workflow when `deploy.yml` becomes the second caller.

## Decided design

1. `.github/dependabot.yml`, version 2:
   - `npm` at `/`, weekly. Group `npm-minor-and-patch` covers `minor` and `patch` update types; majors stay one pull
     request per dependency.
   - `github-actions` at `/`, weekly, one group for all updates.
1. `.github/workflows/ci.yml`, on `pull_request`, permissions `contents: read`, job `buildAndTest` on `ubuntu-latest`:
   checkout, `jdx/mise-action`, `npm ci`, `npm run lint`, `npm test`, `npm run build`,
   `npx playwright install --with-deps chromium`, `npm run test:e2e:only`.
1. `talks/example/talk.md`: a short passage on CI and Dependabot. `README.md`: one line that pull requests run CI.
1. `docs/specs/2026-12-04-github-pages-deploy-design.md`: drop its `ci.yml`; the reusable workflow is extracted from
   this `ci.yml`, which then calls it.

## Calls made by Claude

- `ci.yml` runs on every pull request, not only Dependabot's.
- Concurrency group per pull request ref with `cancel-in-progress: true`, so a rebased Dependabot pull request does not
  run twice.
- No Playwright browser cache; add one only if run time becomes a measured problem.

## Left to the builder

- Exact pinned action versions (pin by full commit SHA or major tag, consistent across the file).
- Verification: `actionlint` (or equivalent) passes locally; the first real run happens on the pull request that adds
  these files.
