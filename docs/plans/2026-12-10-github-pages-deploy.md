# GitHub Pages Deploy Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or
> superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Serve every talk under the `/talks/` base path at `/talks/<slug>/`, and publish the tested `dist` to GitHub
Pages from every green push to `main`.

**Architecture:** The CI pipeline lands first. A reusable workflow runs the checks, and `pull-request.yml` and
`main-pipeline.yml` call it, so every later task ships to `main` behind green checks (trunk-based). Then
`vite.config.ts` sets `base: '/talks/'`, and the talks plugin builds pages at `/<slug>/` and works with base-relative
paths everywhere. Last, the main pipeline gains a deploy job that publishes the `dist` the checks just verified.

**Tech Stack:** Vite 8 plugin (TypeScript, Node 26), Vitest, Playwright, GitHub Actions (`actions/upload-pages-artifact`,
`actions/deploy-pages`, `jdx/mise-action`).

**Spec:** `docs/specs/2026-12-04-github-pages-deploy-design.md`

## Global Constraints

- Site URL `https://leonardobazico.github.io/talks/`; talk URL `/talks/<slug>/`, never `/talks/talks/<slug>/`.
- `base: '/talks/'` is always on: one build is linted, tested, e2e-checked, and published.
- Node from `mise.toml` via `jdx/mise-action`; no separate typecheck step (`npm run lint` includes it).
- Pre-commit runs lint, test, build, and e2e on every commit: every commit must leave all four green.
- Trunk-based: each task ends with a push to `main` and a green `Main pipeline` run before the next task starts.
- Commit messages are conventional commits with no `Co-Authored-By` trailer (user `AGENTS.md` overrides the harness).
- Any change to setup, tooling, build pipeline, or conventions updates `talks/example/talk.md` in the same commit.
- Markdown is formatted by mdformat (pre-commit), never Prettier. Re-stage after mdformat rewrites a file.
- Non-goals: branch protection, Dependabot config changes, publishing a subset of talks, custom domain, `scripts/lint.sh`.

## Review Focus

1. Dev request for the bare base `/talks` (no slash): must not be treated as a talk slug and redirected to
   `/talks/talks/`. Vite answers 404. Test in Task 2.
1. Dev request for `/`: the plugin must not serve the index outside the base. Vite redirects to `/talks/`. Test in Task 2.
1. Built HTML and CSS reference assets (stylesheets, scripts, the PixelCode `woff2`) with exactly one `/talks/` prefix.
   Test in Task 2.
1. A talk folder named `assets` would overwrite Vite's output folder: the build must fail naming the folder. Test in
   Task 3.
1. Pull request runs must never upload a Pages artifact, and the main pipeline must deploy the artifact its own e2e
   checked, without rebuilding. Checked by reading the workflow files in Task 4 and its first run.

______________________________________________________________________

### Task 1: Shared check workflow, pull request workflow, main pipeline without deploy

**Files:**

- Create: `.github/workflows/build-and-test.yml`
- Rename: `.github/workflows/ci.yml` -> `.github/workflows/pull-request.yml` (`git mv`)
- Create: `.github/workflows/main-pipeline.yml`
- Modify: `README.md` (CI paragraph), `talks/example/talk.md` (new `## CI` section)

**Interfaces:**

- Produces: reusable workflow `./.github/workflows/build-and-test.yml`, job `buildAndTest`, no inputs yet (Task 4 adds
  `upload-pages-artifact`).

- Produces: `main-pipeline.yml` with `name: Main pipeline` and job `buildAndTest`. Task 4 adds the deploy job,
  permissions, and concurrency.

- [ ] **Step 1: Write `build-and-test.yml`**

`on: workflow_call`. Job `buildAndTest` on `ubuntu-latest` carries today's `ci.yml` steps verbatim, in order: Check out,
Set up Node from mise.toml, Install dependencies, Lint, Unit tests, Build, Install Playwright Chromium, End-to-end tests,
Upload test reports (`if: ${{ !cancelled() }}`). No `permissions` or `concurrency` here: callers own them.

- [ ] **Step 2: Rename and slim the pull request workflow**

`git mv .github/workflows/ci.yml .github/workflows/pull-request.yml`, then:

```yaml
name: Pull request

on: pull_request

permissions:
  contents: read

concurrency:
  group: pull-request-${{ github.ref }}
  cancel-in-progress: true

jobs:
  buildAndTest:
    uses: ./.github/workflows/build-and-test.yml
```

- [ ] **Step 3: Write `main-pipeline.yml`**

```yaml
name: Main pipeline

on:
  push:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read

jobs:
  buildAndTest:
    uses: ./.github/workflows/build-and-test.yml
```

- [ ] **Step 4: Update docs**

- `README.md` CI paragraph: every pull request runs the checks through `.github/workflows/pull-request.yml`, every
  push to `main` runs them through `.github/workflows/main-pipeline.yml`, and both call
  `.github/workflows/build-and-test.yml`.

- `talks/example/talk.md`: new `## CI` section before `## The lint gate` naming the three workflow files and their
  triggers.

- [ ] **Step 5: Verify locally**

Run: `mise exec aqua:rhysd/actionlint@latest -- actionlint`
Expected: no findings. If mise cannot fetch it, report that and rely on the pipeline run in Step 7.

Run: `npm run lint && npm test && npm run build && npm run test:e2e`
Expected: all pass, including `example-talk.test.ts` and the navigation e2e with the extra example section.

- [ ] **Step 6: Commit**

```bash
git add .github/workflows README.md talks/example/talk.md
git commit -m "ci: run the checks on every push to main through a shared workflow"
```

- [ ] **Step 7: Push and watch the main pipeline**

Run: `git push origin main`, then
`gh run watch --exit-status $(gh run list --workflow main-pipeline.yml --commit $(git rev-parse HEAD) --limit 1 --json databaseId -q '.[0].databaseId')`
Expected: `buildAndTest / buildAndTest` succeeds.

### Task 2: Serve talks under the `/talks/` base

One commit: the base path, plugin routing, index links, and every test and doc that names a URL must change together,
or pre-commit e2e fails.

**Files:**

- Modify: `vite.config.ts`
- Modify: `src/build/index-page.ts`
- Modify: `src/build/talks-plugin.ts`
- Create: `tests/build/index-page.test.ts`
- Modify: `tests/build/talks-plugin.test.ts`, `tests/build/talks-dev-server.test.ts`,
  `tests/build/talks-symlink-reload.test.ts`, `tests/build/example-talk.test.ts`
- Modify: `e2e/pages.ts`, `playwright.config.ts`
- Modify: `README.md` (line 32), `talks/example/talk.md` (line 33)

**Interfaces:**

- Produces: `renderIndex(talks: TalkSummary[], base: string): string`. Links are `${base}${slug}/`.

- Produces: the plugin's internal URL space is base-relative: `/index.html` for the index, `/<slug>/index.html` for a
  talk, in both build `input` and dev routing. Task 3 reads the build branch of the plugin's `config` hook.

- [ ] **Step 1: Write the failing unit test for index links**

`tests/build/index-page.test.ts`:

```ts
test('links each talk under the base path', () => {
  const html = renderIndex([{ slug: 'demo', title: 'Demo', description: 'D' }], '/talks/')
  expect(html).toContain('<a href="/talks/demo/">')
})
```

- [ ] **Step 2: Update the existing build and dev tests to the new URL shape**

- `talks-plugin.test.ts`: add `base: '/talks/'` to the `build()` config. Output paths drop the `talks/` folder
  (`full/index.html`, `bare/index.html`, `linked/index.html`). Index hrefs stay `/talks/bare/` and `/talks/full/`. The
  CSS href regex becomes `href="\/talks\/(assets\/[^"]+\.css)"`, the script regex `src="\/talks\/assets\/[^"]+\.js"`.
  Add:

```ts
test('built pages and stylesheets never double the base path', () => {
  const page = readOutput('full/index.html')
  const cssHref = /href="\/talks\/(assets\/[^"]+\.css)"/.exec(page)?.[1] ?? ''
  for (const text of [page, readOutput('index.html'), readOutput(cssHref)]) expect(text).not.toContain('/talks/talks/')
})
```

- `talks-dev-server.test.ts`: add `base: '/talks/'` to both `createServer` calls. Compute
  `origin = new URL(server.resolvedUrls?.local[0] ?? '').origin`, because `resolvedUrls` now ends in `/talks/`. Index
  test: `get('/talks/')`. Asset test: `get('/talks/src/shared/index.css')`. Talk and redirect tests keep their paths.
  Add:

```ts
test('leaves the root to vite, which redirects to the base', async () => {
  const response = await get('/')
  expect(response.status).toBe(302)
  expect(response.headers.get('location')).toBe('/talks/')
})

test('does not treat the bare base path as a talk', async () => {
  const response = await get('/talks')
  expect(response.status).toBe(404)
})
```

- `talks-symlink-reload.test.ts`: add `base: '/talks/'` to `createServer` and compute `origin` as above (line 92). The
  fetch at line 70 keeps `/talks/${slug}/`.

- `example-talk.test.ts:13`: read `example/index.html`.

- [ ] **Step 3: Run the tests to verify they fail**

Run: `npm test -- tests/build`
Expected: FAIL. `renderIndex` ignores the base, builds emit `talks/<slug>/`, and dev serves the index at `/`.

- [ ] **Step 4: Implement**

- `vite.config.ts`: `base: '/talks/'`.

- `index-page.ts`: `renderIndex(talks, base)` builds hrefs from `base`.

- `talks-plugin.ts`:

  - Build `input` URLs are `/<slug>/index.html`.
  - `TALK_URL` becomes `/^\/([^/]+)\/(?:index\.html)?$/` and `TALK_URL_WITHOUT_SLASH` becomes `/^\/([a-z0-9-]+)$/`.
    Both match base-relative paths.
  - Keep the resolved `config.base` from `configResolved` and pass it to `renderIndex`.
  - `servePages`: the plugin's middleware runs before Vite's base middleware (see `configureServer` ordering in
    `node_modules/vite/dist/node/chunks/node.js`, `baseMiddleware`). It must therefore strip `server.config.base`
    itself. If the pathname does not start with the base, call `next()` and let Vite redirect or 404. Otherwise route
    the base-relative path. The slash redirect's `Location` is `${base}${slug}/`. `transformIndexHtml` keeps receiving
    the full request path.

- [ ] **Step 5: Run the unit tests to verify they pass**

Run: `npm test`
Expected: PASS.

- [ ] **Step 6: Move e2e to the base path**

- `e2e/pages.ts`: index `path` becomes `/talks/`. Talk paths are already `/talks/<slug>/`.

- `playwright.config.ts`: `webServer.url` becomes `${baseURL}/talks/`; `use.baseURL` stays `http://localhost:4173`.

- [ ] **Step 7: Verify in the dev server (spec, Left to the builder)**

Run `npm run dev` and open `http://localhost:5173/talks/` and `http://localhost:5173/talks/dotfiles-blocks/`. Expected:
the index lists talks with `/talks/<slug>/` links, and the talk renders with its theme, script, and the PixelCode
banner font. Edit `talks/dotfiles-blocks/talk.md` and confirm the page reloads.

- [ ] **Step 8: Update docs**

- `README.md:32`: "`/talks/` lists talks, `/talks/<slug>/` serves one". `README.md:6` (`/talks/example/`) stays.

- `talks/example/talk.md:33`: "The index page at `/talks/` picks it up from the frontmatter, and `/talks/my-talk/`
  serves it."

- [ ] **Step 9: Run the full gate**

Run: `npm run lint && npm test && npm run build && npm run test:e2e`
Expected: all pass. `ls dist` shows `index.html`, `assets/`, and one folder per talk, with no `dist/talks/`.

- [ ] **Step 10: Commit**

```bash
git add vite.config.ts src/build tests/build e2e/pages.ts playwright.config.ts README.md talks/example/talk.md
git commit -m "feat: serve talks under the /talks/ base path"
```

- [ ] **Step 11: Push and watch the main pipeline**

Same commands as Task 1 Step 7. Expected: green.

### Task 3: Reject a talk named `assets`

**Files:**

- Create: `tests/fixtures/reserved-talks/assets/talk.md` (copy of `tests/fixtures/talks/bare/talk.md`)
- Modify: `src/build/talks-plugin.ts` (build branch of `config`)
- Modify: `talks/example/talk.md` (one line in the "Adding a talk" section: the folder name `assets` is reserved)
- Test: `tests/build/talks-plugin.test.ts`

**Interfaces:**

- Consumes: the build branch of `config` from Task 2, and `TalkError(location: string, message: string)` from
  `src/build/directive.ts`.

- [ ] **Step 1: Write the failing test**

```ts
test('rejects a talk folder that would overwrite the built assets folder', async () => {
  const building = build({
    configFile: false,
    logLevel: 'silent',
    plugins: [talksPlugin({ talksDir: 'tests/fixtures/reserved-talks' })],
    build: { write: false },
  })
  await expect(building).rejects.toThrow(/tests\/fixtures\/reserved-talks\/assets .*reserved/)
})
```

- [ ] **Step 2: Run it to verify it fails**

Run: `npm test -- tests/build/talks-plugin.test.ts`
Expected: FAIL, because the build resolves.

- [ ] **Step 3: Implement**

In the build branch of `config`, throw `new TalkError(<talk folder>, 'is reserved for built assets; rename the talk folder')`
when a discovered slug equals `config.build?.assetsDir ?? 'assets'`. The talk folder is `dirname(talk.markdownPath)`.
Add the reserved-name line to the example talk.

- [ ] **Step 4: Run the full gate**

Run: `npm run lint && npm test && npm run build && npm run test:e2e`
Expected: all pass. `discovers talks sorted by slug` and `ignores folders without a talk.md` are unaffected.

- [ ] **Step 5: Commit**

```bash
git add tests/fixtures/reserved-talks src/build/talks-plugin.ts tests/build/talks-plugin.test.ts talks/example/talk.md
git commit -m "feat: fail the build when a talk folder is named assets"
```

- [ ] **Step 6: Push and watch the main pipeline**

Same commands as Task 1 Step 7. Expected: green.

### Task 4: Deploy to GitHub Pages

**Files:**

- Modify: `.github/workflows/build-and-test.yml`, `.github/workflows/main-pipeline.yml`
- Modify: `README.md` (new `## Deploy` section), `talks/example/talk.md` (extend `## CI` into CI and deploy)

**Interfaces:**

- Consumes: `build-and-test.yml` and `main-pipeline.yml` from Task 1.

- Produces: input `upload-pages-artifact` (boolean, default `false`) on `build-and-test.yml`.

- [ ] **Step 1: Enable Pages with GitHub Actions as the source**

Outward-facing: confirm with the user before running.
Run: `gh api -X POST repos/leonardobazico/talks/pages -f build_type=workflow`
Expected: JSON with `"build_type": "workflow"`. `gh api repos/leonardobazico/talks/pages` no longer returns 404.

- [ ] **Step 2: Resolve action versions**

For `actions/upload-pages-artifact` and `actions/deploy-pages`, run
`gh api repos/<owner>/<repo>/releases/latest -q .tag_name` and pin the major tag (`@vN`), matching the existing style
(`actions/checkout@v7`, `jdx/mise-action@v5`, `actions/upload-artifact@v7`).

- [ ] **Step 3: Add the Pages upload to `build-and-test.yml`**

Add the `upload-pages-artifact` input under `on: workflow_call: inputs:`. Add this as the last step:

```yaml
- name: Upload Pages artifact
  if: ${{ inputs.upload-pages-artifact }}
  uses: actions/upload-pages-artifact@vN
  with:
    path: dist
```

- [ ] **Step 4: Add the deploy job to `main-pipeline.yml`**

Permissions become `contents: read`, `pages: write`, `id-token: write`. Add concurrency `group: pages`,
`cancel-in-progress: false`. `buildAndTest` passes `with: upload-pages-artifact: true`. Add:

```yaml
deploy:
  needs: buildAndTest
  runs-on: ubuntu-latest
  environment:
    name: github-pages
    url: ${{ steps.deployment.outputs.page_url }}
  steps:
    - name: Deploy to GitHub Pages
      id: deployment
      uses: actions/deploy-pages@vN
```

- [ ] **Step 5: Update docs**

- `README.md`: new `## Deploy` section after Commands. Cover the push to `main` -> `main-pipeline.yml` -> checks ->
  deploy flow, the site URL, the one-time setting (Settings -> Pages -> Source: GitHub Actions), and that Pages needs the
  repo to stay public (private needs a paid plan).

- `talks/example/talk.md`: rename `## CI` to `## CI and deploy` and add the deploy job, the `base: '/talks/'`
  always-on rule (local URLs carry the prefix too), and the `/talks/<slug>/` URL shape (built at `dist/<slug>/`).

- [ ] **Step 6: Verify locally**

Run: `mise exec aqua:rhysd/actionlint@latest -- actionlint` (as in Task 1), then
`npm run lint && npm test && npm run build && npm run test:e2e`.
Expected: no findings, all pass.

Read the workflow files against Review Focus 5. `pull-request.yml` passes no input. The Pages upload is the last step
of the same job that ran e2e on that `dist`.

- [ ] **Step 7: Commit**

```bash
git add .github/workflows README.md talks/example/talk.md
git commit -m "ci: deploy main to GitHub Pages after the checks pass"
```

- [ ] **Step 8: Push and watch the main pipeline**

Same commands as Task 1 Step 7. Expected: `buildAndTest` and `deploy` both succeed.

- [ ] **Step 9: Check the live site**

Run:

```sh
curl -s -o /dev/null -w '%{http_code}\n' https://leonardobazico.github.io/talks/
curl -s -o /dev/null -w '%{http_code}\n' https://leonardobazico.github.io/talks/dotfiles-blocks/
curl -s -o /dev/null -w '%{http_code}\n' "https://leonardobazico.github.io/talks/assets/$(ls dist/assets | grep -m1 PixelCode)"
```

Expected: `200` three times. Open `https://leonardobazico.github.io/talks/dotfiles-blocks/` and confirm the banner renders
in Pixel Code.
