# GitHub Pages deploy with a CI gate

## Intent

Publish the talks, `talks/dotfiles-blocks` first among them, to GitHub Pages at
`https://leonardobazico.github.io/talks/`. The project is trunk-based: every push to `main` is a release
candidate, so CI on that push is the only gate between a commit and the live site. Dependabot updates are the one
exception to trunk-based flow: they arrive as pull requests and need the same checks before merge.

## Goals

- On pull requests and on push to `main`, run in order: `npm run lint` (includes typecheck), `npm test`, build, e2e.
- On push to `main`, publish only when all of those pass.
- The check job is defined once and shared by both workflows.
- The artifact e2e verifies is the artifact that publishes.
- Index page links, asset URLs, scripts, and the PixelCode font resolve under `/talks/`.
- Each talk publishes at `/talks/<slug>/` (for example `https://leonardobazico.github.io/talks/dotfiles-blocks/`), not
  `/talks/talks/<slug>/`.

## Non-goals

- Branch protection rules.
- Adding or changing Dependabot configuration.
- Publishing only a subset of talks. All talks publish.
- Custom domain.
- Changing `scripts/lint.sh`.

## Constraints

- Repo is public (since 2026-12-10), so Pages needs no paid plan and the deploy job needs no visibility guard. Pages is
  not enabled yet: Settings -> Pages -> Source: GitHub Actions must be set once before the first deploy succeeds.
- Node 26 (`package.json` engines, `mise.toml`).
- `talks/example/talk.md` documents any build-pipeline change in the same change (`AGENTS.md`).

## Approaches

- **A. Base path always on (picked).** `base: '/talks/'` in `vite.config.ts`. One build is linted, tested,
  e2e-checked, and published. Cost: local dev and preview URLs gain the `/talks/` prefix, and e2e paths follow.
- B. Base path only in the deploy job (`vite build --base=/talks/`). Local URLs unchanged, but e2e checks a root
  build while a second, prefixed build ships. Rejected: path bugs would surface only on Pages.
- Custom domain or `leonardobazico.github.io` user-site repo. Removes the base path but needs a domain or a repo move.
  Rejected as out of scope.

For the doubled `talks` segment (repo name plus the `talks/<slug>/` output folder):

- **Talks at the site root (picked).** Output `dist/<slug>/index.html`. Source stays in `talks/<slug>/`.
- Rename the repo again (for example back to `presentations`). Rejected: reverts a deliberate rename.
- Custom domain. Rejected: needs a domain and DNS, and the URL still reads `talks` twice across host and path.

## Decided design

1. `vite.config.ts`: `base: '/talks/'`.
1. `src/build/talks-plugin.ts`: talk pages build and serve at `/<slug>/` instead of `/talks/<slug>/` (build input
   URLs, `TALK_URL`, the slash redirect). A talk slug of `assets` (Vite's `build.assetsDir`) fails the build with a clear
   error.
1. `src/build/index-page.ts`: talk links are `<base><slug>/`, derived from Vite's resolved base. Unit test first.
1. `e2e/pages.ts` paths and `playwright.config.ts` `webServer.url` use the `/talks/<slug>/` form, single prefix
   (`webServer.url` becomes `http://localhost:4173/talks/`, since preview no longer serves `/`). Unit tests that hardcode
   the old talk URL follow the new shape: `tests/build/talks-plugin.test.ts`, `tests/build/talks-dev-server.test.ts`,
   `tests/build/talks-symlink-reload.test.ts`.
1. `package.json` already has `test:e2e:only` (`playwright test`, commit `bea64ad`); no change.
1. `.github/workflows/build-and-test.yml`, reusable (`on: workflow_call`), job `buildAndTest`: checkout, Node 26,
   `npm ci`, `npm run lint`, `npm test`, `npm run build`, install Playwright Chromium with deps,
   `npm run test:e2e:only`, then upload `reports/` as `test-reports` (`if: ${{ !cancelled() }}`,
   `if-no-files-found: ignore`), as `ci.yml` does today. Boolean input `upload-pages-artifact` (default `false`); when
   true, upload `dist` with `actions/upload-pages-artifact`.
1. `.github/workflows/ci.yml` exists today with these steps inline, on `pull_request`, with `permissions: contents: read`
   and concurrency group `ci-${{ github.ref }}`, `cancel-in-progress: true`. Rename it to
   `.github/workflows/pull-request.yml` (`git mv`) with `name: Pull request` and concurrency group
   `pull-request-${{ github.ref }}`. Move the steps into `build-and-test.yml`; `pull-request.yml` keeps its trigger,
   permissions, and cancel-in-progress and calls the reusable workflow. No deploy.
1. `.github/workflows/main-pipeline.yml`, on push to `main` and `workflow_dispatch`:
   - job `buildAndTest`: calls `build-and-test.yml` with `upload-pages-artifact: true`.
   - job `deploy`: `needs: buildAndTest`, environment `github-pages`, `actions/deploy-pages`.
   - permissions `contents: read`, `pages: write`, `id-token: write`; concurrency group `pages`, no cancel-in-progress
     so a running deploy finishes.
1. `talks/example/talk.md`: a Deploy section covering the workflows, base path, and talk URL shape. `README.md`: the one-time Pages
   setting (Settings -> Pages -> Source: GitHub Actions) and the public-repo requirement.

## Calls made by Claude

- CI calls `npm run lint` and gets typecheck through it; no separate typecheck step.
- Node set up with `jdx/mise-action`, so `mise.toml` stays the single source of the Node version.
- The reusable workflow takes an `upload-pages-artifact` input so pull request runs do not upload a Pages artifact.
- Reserved-slug guard covers only `assets`, the one output folder Vite writes today.
- Workflow files are named by trigger: `pull-request.yml` for pull requests, `main-pipeline.yml` for push to `main`.
- `pull-request.yml` runs on `pull_request` only; push to `main` is covered by `main-pipeline.yml`, so checks do not
  run twice.
- Concurrency lives in the calling workflows, not in `build-and-test.yml`: pull requests cancel superseded runs, deploys
  do not.
- No visibility guard on the deploy job; the repo is already public.
- Asset URLs need no change: `page-shell.ts` emits root-absolute `/src/...` paths that Vite rewrites under `base`, and
  the PixelCode `@font-face` uses a relative `url()`. e2e confirms the font loads under `/talks/`.

## Left to the builder

- Whether the dev middleware in `src/build/talks-plugin.ts` (`TALK_URL`, `INDEX_URLS`, the slash redirect) needs base
  awareness; verify by loading `http://localhost:5173/talks/` and `http://localhost:5173/talks/dotfiles-blocks/` under
  `npm run dev`. The no-slash redirect must not treat the bare base (`/talks`) as a talk slug.
- Exact pinned action versions.
