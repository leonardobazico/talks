# Dependabot Pull Request Checks Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or
> superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dependabot opens weekly update pull requests, and every pull request runs lint, unit tests, build, and e2e in
GitHub Actions before the owner merges by hand.

**Architecture:** Two config files under `.github/`: `dependabot.yml` (npm and github-actions, weekly, grouped) and a
single `workflows/ci.yml` with inline steps. No reusable workflow yet; the Pages deploy work extracts one later.

**Tech Stack:** GitHub Actions, Dependabot v2, mise, npm, Vitest, Playwright.

**Spec:** `docs/specs/2026-12-06-dependabot-pr-checks-design.md`

## Global Constraints

- Every pull request runs, in order: `npm run lint` (includes typecheck), `npm test`, `npm run build`, e2e.
- Dependabot: `npm` and `github-actions` at `/`, weekly. Group `npm-minor-and-patch` covers `minor` and `patch`; majors
  stay one pull request per dependency. github-actions: one group for all updates.
- Workflow permissions `contents: read`. No auto-merge, auto-approve, or writes to the pull request.
- Node from `mise.toml` via `jdx/mise-action`; no `node-version` anywhere in the workflow.
- Action versions pinned consistently: all by major tag (pick the current major of each from
  `git ls-remote --tags https://github.com/<owner>/<repo>`).
- Prettier formats the new YAML (`npm run lint` checks everything except Markdown); mdformat owns Markdown.
- `talks/example/talk.md` documents the tooling change in the same commit as the workflow (`AGENTS.md`).
- `npm run lint`, `npm test`, `npm run build`, `npm run test:e2e` pass before each commit (pre-commit runs them).
- No `Co-Authored-By` trailer. Do not commit `docs/specs/2026-12-04-github-pages-deploy-design.md` or this plan.

## Review Focus

- `scripts/lint.sh` calls `npm run habits:changed` on ESLint failure; `habit-hooks` is not installed on the runner.
  Expected: the step still fails with ESLint's own report (the call is `|| true`). Covered by reading the script; no
  change needed.
- Grouped npm pull request bumps `@playwright/test`. Expected: `npx playwright install --with-deps chromium` installs
  the browser matching the bumped package, because it runs after `npm ci`. Order pinned in Task 2.
- A Dependabot pull request rebased while its run is in progress. Expected: the older run cancels (concurrency group per
  ref). Pinned in Task 2.
- Prettier rewriting the YAML differently from how it was typed. Expected: `npm run lint` passes on the committed
  files. Verified in each task's lint step.
- Dependabot config typo (wrong ecosystem key, bad group field). Expected: caught locally by schema validation, not
  first discovered in the repo's Dependabot tab. Pinned in Task 1.

______________________________________________________________________

### Task 1: Dependabot configuration

**Files:**

- Create: `.github/dependabot.yml`

**Interfaces:**

- Produces: nothing other tasks consume.

- [ ] **Step 1: Run the schema check to see it fail**

Run: `uvx check-jsonschema --builtin-schema vendor.dependabot .github/dependabot.yml`
Expected: FAIL, file not found.

- [ ] **Step 2: Create `.github/dependabot.yml`**

`version: 2`, two `updates` entries:

- `package-ecosystem: npm`, `directory: /`, `schedule.interval: weekly`, `groups.npm-minor-and-patch.update-types: [minor, patch]`.

- `package-ecosystem: github-actions`, `directory: /`, `schedule.interval: weekly`,
  `groups.github-actions.patterns: ['*']`.

- [ ] **Step 3: Run the schema check to see it pass**

Run: `uvx check-jsonschema --builtin-schema vendor.dependabot .github/dependabot.yml`
Expected: `ok -- validation done`.

- [ ] **Step 4: Run lint**

Run: `npm run lint`
Expected: passes; if Prettier flags the file, run `npm run lint:fix` and re-run.

- [ ] **Step 5: Commit**

```bash
git add .github/dependabot.yml
git commit -m "ci: add weekly Dependabot updates for npm and actions"
```

### Task 2: Pull request CI workflow and docs

**Files:**

- Create: `.github/workflows/ci.yml`
- Modify: `README.md` (paragraph after the Commands table, line 39)
- Modify: `talks/example/talk.md` (end of `## The lint gate`, after line 150)

**Interfaces:**

- Produces: workflow `ci.yml`, job id `buildAndTest`. The Pages deploy plan extracts this job's steps into
  `build-and-test.yml`.

- [ ] **Step 1: Run the workflow checks to see them fail**

Run: `uvx check-jsonschema --builtin-schema vendor.github-workflows .github/workflows/ci.yml && uvx --from actionlint-py actionlint .github/workflows/ci.yml`
Expected: FAIL, file not found.

- [ ] **Step 2: Create `.github/workflows/ci.yml`**

- `name: CI`, `on: pull_request`, `permissions: contents: read`.

- `concurrency: { group: ci-${{ github.ref }}, cancel-in-progress: true }`.

- Job `buildAndTest`, `runs-on: ubuntu-latest`, steps in this order: `actions/checkout`, `jdx/mise-action`, `npm ci`,
  `npm run lint`, `npm test`, `npm run build`, `npx playwright install --with-deps chromium`,
  `npm run test:e2e:only`. One named step per command.

- [ ] **Step 3: Run the workflow checks to see them pass**

Run: same command as Step 1.
Expected: schema `ok -- validation done`; actionlint prints nothing and exits 0.

- [ ] **Step 4: Document it**

- `README.md`: after the pre-commit paragraph, one sentence: every pull request runs lint, test, build, and e2e in
  GitHub Actions (`.github/workflows/ci.yml`); Dependabot opens weekly grouped update pull requests, merged by hand.

- `talks/example/talk.md`: at the end of `## The lint gate`, one paragraph saying the same gate runs in GitHub Actions
  on every pull request, Node comes from `mise.toml` there too, and Dependabot's weekly pull requests (npm minor and
  patch grouped, majors one each, actions grouped) are the one exception to trunk-based work, merged by hand once
  green.

- [ ] **Step 5: Run the full suite locally**

Run: `npm run lint && npm test && npm run build && npm run test:e2e`
Expected: all pass (the example talk change must not break `tests/build/example-talk.test.ts` or the e2e checks).

- [ ] **Step 6: Commit**

```bash
git add .github/workflows/ci.yml README.md talks/example/talk.md
git commit -m "ci: run lint, test, build, and e2e on pull requests"
```

### Task 3: First real run (needs the owner's go-ahead)

Pushing and opening a pull request is outward-facing; ask before each. `gh` must be logged in (`gh auth login`).

- [ ] **Step 1:** Push Tasks 1 and 2 to `main`.
- [ ] **Step 2:** Confirm Dependabot picked up the config: Insights -> Dependency graph -> Dependabot shows both
  ecosystems with "Last checked" and no errors.
- [ ] **Step 3:** When the first Dependabot pull request opens, `gh pr checks <number> --watch`.
  Expected: `buildAndTest` passes. If it fails, debug before merging.
