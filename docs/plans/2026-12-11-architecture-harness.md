# Node/Browser Layout and Architecture Checks Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or
> superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Regroup `src/` into `build/{markdown,highlight,site}` and `browser/{styles,terminal}`, and hold that layout
with deterministic checks: subpath imports with `../` banned, disjoint eslint zones, size limits, a directory-size cap,
coverage, Playwright lint.

**Architecture:** Node subpath imports (`#build/*`, `#browser/*`, `#talks/*`) replace every cross-directory relative
import. Each zone is one disjoint eslint block whose `no-restricted-imports` patterns are composed from shared arrays.
Moves land first, then the rules that lock them in.

**Tech Stack:** TypeScript 6, Vite 8 (`--configLoader native`), Vitest 5, Playwright, ESLint 10 flat config
(typescript-eslint, import-x, sonarjs), knip, pre-commit.

**Spec:** `docs/specs/2026-12-11-architecture-harness-design.md`

## Global Constraints

- Before every commit: `npm run lint`, `npm test`, `npm run build`, `npm run test:e2e` pass. Pre-commit runs all four;
  read habit-hooks coaching before the raw ESLint output.
- Commit messages: conventional, lowercase subject, at most 72 characters. No `Co-Authored-By` trailer.
- Subpath imports carry `.ts`: `#build/markdown/render-talk.ts`, never `#build/markdown/render-talk`.
- Same-directory imports stay `./sibling.ts`. Root config files (`vite.config.ts`, `playwright.config.ts`) keep
  `./src/...`.
- No behaviour change to any talk page; asset paths in `dist/` may change.
- Limits: `complexity` 10, `max-depth` 4, `max-lines-per-function` 20 (`skipBlankLines`, `skipComments`, `IIFEs: true`),
  `max-params` 4. Code that breaks a limit is split, never exempted.
- Directory cap: 8 production `.ts` modules per directory under `src/` and `talks/`, non-recursive, tests excluded.
- `*.md` is formatted by mdformat, never Prettier. The repository is public: name no private repository anywhere.
- Restructuring steps use the `refactoring` skill. CSS edits consult the `modern-web-guidance` skill.

## Review Focus

1. `npm run dev` with the native config loader resolving `#build/*` inside the plugin graph: no automated test runs the
   dev server through `--configLoader native` (the dev-server tests use Vitest's loader). Task 3 Step 6 checks it.
2. A talk's `theme.css` `@import` after the move: the terminal CSS must still land in `talk.terminal` and the PixelCode
   font must still load. e2e checks `font-family`, not that the file loaded. Task 2 Step 7 checks the built asset.
3. A zone rule that is configured but rejects nothing (flat config replacing options, a typo in a glob). Zone fixtures
   are deferred by the user; Task 4 Step 5 proves each zone once by hand.
4. knip after the move: `#` imports must resolve, so knip reports no unresolved imports and no unused files. Task 3 Step
   5\.
5. Coverage output in `reports/coverage/` must not be linted by the next `npm run lint`. Task 7 Step 4.

______________________________________________________________________

### Task 1: Pin raw-HTML rejection in nested Markdown

**Files:**

- Modify: `tests/build/render-talk.test.ts`

Top-level blocks, inline HTML, plain comments and a valid directive are already covered
(`fails on raw html in talk text`, `fails on inline html in talk text`, `fails on a plain html comment`,
`applies a directive separated by a blank line to the next section`). Add the two nested cases the spec names.

- [ ] **Step 1: Add the tests**

```ts
test('fails on html inside a list item', async () => {
  await expect(renderTalk(talk('- item <span>x</span>\n'), 'a.md')).rejects.toThrow(/^a\.md:6 .*HTML/)
})

test('fails on html inside a table cell', async () => {
  await expect(renderTalk(talk('| a |\n| - |\n| <span>x</span> |\n'), 'a.md')).rejects.toThrow(/^a\.md:8 .*HTML/)
})
```

- [ ] **Step 2: Run them**

Run: `npx vitest run tests/build/render-talk.test.ts` Expected: PASS (they characterise existing behaviour). If the
table-cell line differs from 8, take the reported line from the failure and fix the assertion, not the code.

- [ ] **Step 3: Prove they guard**

Temporarily remove the `rejectNestedHtml(tree, locate)` call in `src/build/remark-sections.ts`, rerun: both new tests
FAIL. Restore the call, rerun: PASS.

- [ ] **Step 4: Commit**

```bash
git add tests/build/render-talk.test.ts
git commit -m "test: pin raw html rejection in list items and table cells"
```

### Task 2: Subpath imports and `src/shared/` -> `src/browser/`

**Files:**

- Modify: `package.json` (add `imports`)
- Move: `src/shared/{base,index,layout,motion,reset,tokens}.css` -> `src/browser/styles/`; `src/shared/terminal/` ->
  `src/browser/terminal/` (with `fonts/`)
- Move: `tests/terminal/banner.test.ts` -> `tests/browser/terminal/banner.test.ts`
- Modify: `src/build/page-shell.ts:4`, `talks/*/main.ts`, `talks/dotfiles-blocks/gutters.ts`, `talks/*/theme.css`,
  `tests/build/palette.test.ts`, `tests/talks/scene-palette.test.ts`, `tests/talks/voxels.test.ts`,
  `tests/build/talks-dev-server.test.ts`

**Interfaces:**

- Produces: `package.json`
  `"imports": { "#build/*": "./src/build/*", "#browser/*": "./src/browser/*", "#talks/*": "./talks/*" }`.
  `SHARED_STYLESHEET = '/src/browser/styles/index.css'` (name kept).

Old-path checklist (all must be gone at the end of this task, `git grep -n "src/shared"` returns only
`talks/example/talk.md`, which Task 9 updates):

- [ ] `src/build/page-shell.ts:4` `SHARED_STYLESHEET`

- [ ] `tests/build/talks-dev-server.test.ts` `get('/talks/src/shared/index.css')` ->
  `/talks/src/browser/styles/index.css`

- [ ] `tests/build/palette.test.ts` and `tests/talks/scene-palette.test.ts`
  `readFileSync('src/shared/terminal/palette.css')`

- [ ] five `@import`s in `talks/dotfiles-{blocks,classic,shell}/theme.css`

- [ ] every `../../src/shared/terminal/*.ts` import in `talks/` and `tests/`

- [ ] **Step 1: Add the `imports` map to `package.json`**

- [ ] **Step 2: Move the files with `git mv`** CSS-internal `./` imports in `index.css`, `terminal.css`, `banner.css`
  stay valid because each file keeps its siblings.

- [ ] **Step 3: Rewrite TypeScript imports** in `talks/` and `tests/` to `#browser/terminal/<module>.ts`, and the tests'
  talk imports to `#talks/dotfiles-blocks/<module>.ts`. Update the path strings from the checklist.

- [ ] **Step 4: Acceptance check, per tool**

Run each; all must pass:

- `npm run typecheck`
- `npm test`
- `npm run build && npm run test:e2e:only`
- `npx knip` (no unresolved imports, no unused files)
- Playwright resolution: temporarily add `import { rows } from '#browser/terminal/rows.ts'` and
  `expect(rows).toBeDefined()` to one test in `e2e/layout.e2e.ts`, run `npx playwright test e2e/layout.e2e.ts`, expect
  PASS, then remove it.

If any tool fails to resolve `#` imports, stop and report: the spec's alias decision rests on this.

- [ ] **Step 5: Theme `@import`s**

Try `@import url('#browser/terminal/terminal.css') layer(talk.terminal);`, then the string form
`@import '#browser/terminal/terminal.css' layer(talk.terminal);`. Keep the first form that passes Step 7. If neither
passes, use `../../src/browser/terminal/...` and note the reason in a CSS comment on the first `@import` of each file.

- [ ] **Step 6: Run all four gates**

- [ ] **Step 7: Verify the font and layer survive the build**

Run: `npm run build && ls dist/assets | grep -i pixelcode && grep -l "talk.terminal" dist/assets/*.css` Expected: one
`PixelCode-Bold-*.woff2` and at least one CSS file declaring `talk.terminal`. Also `npm run dev`, open
`/talks/dotfiles-shell/`: the banner renders in PixelCode (DevTools Network shows the woff2 with 200).

- [ ] **Step 8: Commit**

```bash
git add -A package.json src talks tests
git commit -m "refactor: move browser code to src/browser behind subpath imports"
```

### Task 3: Split `src/build/` into markdown, highlight, site

**Files:**

- Move to `src/build/markdown/`: `directive`, `fence-meta`, `remark-fence-meta`, `remark-sections`,
  `rehype-scrollable-tables`, `slug`, `render-talk`
- Move to `src/build/highlight/`: `shiki-console`, `shiki-ini`, `shiki-line`, `rehype-code-lines`,
  `rehype-code-captions`
- Move to `src/build/site/`: `talks-plugin`, `discover-talks`, `index-page`, `page-shell`, `talk-reload`
- Move tests to mirror: `tests/build/markdown/{directive,fence-meta,slug,render-talk}.test.ts`,
  `tests/build/highlight/render-code.test.ts`,
  `tests/build/site/{example-talk,index-page,talk-reload,talks-dev-server, talks-plugin,talks-symlink-reload}.test.ts`,
  `tests/browser/terminal/palette.test.ts` (it reads `palette.css`)
- Modify: `vite.config.ts:3` -> `./src/build/site/talks-plugin.ts`
- Modify: `knip.json` only if knip reports something after the move

**Interfaces:**

- Produces: module paths `#build/markdown/render-talk.ts` (`renderTalk`, `readTalkFrontmatter`, `RenderedTalk`),
  `#build/markdown/directive.ts` (`parseDirective`, `TalkError`), `#build/site/talks-plugin.ts` (`talksPlugin`). Exports
  unchanged.

- [ ] **Step 1: `git mv` the modules and tests** as listed.

- [ ] **Step 2: Rewrite imports.** Same-directory stays `./`. Cross-directory uses `#build/...`. Tests use `#build/...`.
  `fixtures` paths inside tests are cwd-relative strings and do not change.

- [ ] **Step 3: Check direction.** `grep -rn "#build/site" src/build/markdown src/build/highlight` and
  `grep -rn "#build/markdown" src/build/highlight` return nothing.

- [ ] **Step 4: Run all four gates.**

- [ ] **Step 5: `npx knip`** reports nothing.

- [ ] **Step 6: Native loader in dev.** `npm run dev`, then `curl -s localhost:5173/talks/example/ | grep -c "<section"`
  returns a number above 0. Stop the server.

- [ ] **Step 7: Commit**

```bash
git add -A src tests vite.config.ts knip.json
git commit -m "refactor: group build modules into markdown, highlight and site"
```

### Task 4: ESLint zones, `../` ban, Node globals

**Files:**

- Modify: `eslint.config.mjs`

**Interfaces:**

- Produces in `eslint.config.mjs`: pattern arrays `PARENT`, `FRAMEWORKS`, `BUILD_PACKAGES`, `TEST_PACKAGES` and
  `restrictImports(...groups)` returning a `@typescript-eslint/no-restricted-imports` rule entry
  `['error', { patterns }]`.

- [ ] **Step 1: Pattern arrays**, values from spec section 3. Each group is one `{ group: [...], message }` entry;
  `FRAMEWORKS` lists each package and `<pkg>/**`. `PARENT` =
  `['..', '../*', '../**', '**/../**', '/src/*', '/src/**', '/talks/*', '/talks/**']`; confirm `**/../**` matches
  `./nested/../../x` in Step 5 and switch to a `regex` pattern if not.

- [ ] **Step 2: Disjoint zone blocks**, one per row of spec section 3, each `files` glob matching no other zone block:
  `src/browser/**/*.ts`, `talks/**/*.ts`, `src/build/site/**/*.ts`, `src/build/markdown/**/*.ts`,
  `src/build/highlight/**/*.ts`, `tests/**/*.ts`, `e2e/**/*.ts`. Browser and talks blocks also set
  `import-x/no-nodejs-modules: 'error'`,
  `no-restricted-globals: ['error', 'process', 'Buffer', 'global', '__dirname', '__filename']`, and
  `no-restricted-syntax: ['error', { selector: 'ImportExpression', message: ... }]` (no dynamic import exists there
  today, so ban it outright).

- [ ] **Step 3: `import-x/order`**: add `'internal'` to `groups` after `'builtin'`;
  `pathGroups: [{ pattern: '#{build,browser,talks}/**', group: 'internal' }]`,
  `pathGroupsExcludedImportTypes: ['type']`. Run `npm run lint:fix` and review the reorder diff.

- [ ] **Step 4: `npm run lint`** passes.

- [ ] **Step 5: Prove each zone rejects** (zone fixtures are deferred; this is a one-off check). For each line, add the
  import to a file in that zone, run `npx eslint <file>`, expect the named rule to fire, then revert:

| File | Temporary line | Expected rule |
| -- | -- | -- |
| `src/browser/terminal/rows.ts` | `import '#build/markdown/slug.ts'` | `no-restricted-imports` |
| `src/browser/terminal/rows.ts` | `import 'node:fs'` and, separately, `import 'fs'` | `no-restricted-imports`, `import-x/no-nodejs-modules` |
| `src/browser/terminal/rows.ts` | `export const x = process.env` | `no-restricted-globals` |
| `src/browser/terminal/rows.ts` | `void import('./prompt.ts')` | `no-restricted-syntax` |
| `talks/dotfiles-blocks/shapes.ts` | `import '#talks/example/x.ts'` and `import 'react/jsx-runtime'` | `no-restricted-imports` |
| `src/build/highlight/shiki-line.ts` | `import '#build/markdown/slug.ts'` and `import '#browser/terminal/rows.ts'` | `no-restricted-imports` |
| `src/build/markdown/slug.ts` | `import '#build/site/page-shell.ts'` and `import './x/../../site/page-shell.ts'` | `no-restricted-imports` |
| `src/build/site/page-shell.ts` | `import '#build/highlight/shiki-line.ts'` | none (downward is allowed) |
| `src/build/site/page-shell.ts` | `import '#build/highlight/shiki-line'` (no extension) | `import-x/extensions` (if it does not fire, configure it so `#` imports are not treated as packages) |
| `tests/build/markdown/slug.test.ts` | `import '../../../src/build/markdown/slug.ts'` | `no-restricted-imports` |

- [ ] **Step 6: Run all four gates, commit**

```bash
git add eslint.config.mjs src talks tests e2e
git commit -m "feat: enforce node and browser zones with eslint"
```

### Task 5: Size limits

**Files:**

- Modify: `eslint.config.mjs` (rules on `**/*.{ts,mts,cts}`; `max-lines-per-function: 'off'` for `tests/**`, `e2e/**`)
- Modify: `src/build/markdown/render-talk.ts` (`renderTalk`, 23 lines), `src/build/site/talks-plugin.ts` (`talksPlugin`
  63, `configureServer` 26, `servePages` 32 and its inner arrow 25), `src/browser/terminal/living-shell.ts`
  (`startConsoleDemos`, 27)

**Interfaces:**

- Consumes: Task 3 paths. Produces: exported signatures unchanged (`renderTalk`, `talksPlugin`, `startConsoleDemos`).

- [ ] **Step 1: Enable the four rules**; `npx eslint src talks` lists exactly the six functions above.

- [ ] **Step 2: Split each function** with the `refactoring` skill (extract function, intention-revealing verb-phrase
  names). The existing tests are the safety net: `tests/build/markdown/render-talk.test.ts`,
  `tests/build/site/talks-*.test.ts`, `e2e/living-shell*.e2e.ts`. One function per run of `npm test`.

- [ ] **Step 3: Run all four gates, commit**

```bash
git add eslint.config.mjs src
git commit -m "feat: cap complexity, depth, params and function length"
```

### Task 6: Directory-size cap

**Files:**

- Create: `tests/architecture/directory-size.test.ts`

**Interfaces:**

- Produces: `countModules(directory: string): Record<string, number>`, local to the test file. Counts `*.ts` files that
  do not end in `.test.ts`, non-recursively per directory, recursing into subdirectories; returns `{}` for a missing
  root.

- [ ] **Step 1: Write the tests**

```ts
const MAX_MODULES_PER_DIRECTORY = 8

test('no directory under src/ or talks/ holds more than eight production modules', () => {
  const counts = { ...countModules('src'), ...countModules('talks') }
  expect(Object.keys(counts)).toContain('src')
  expect(Object.keys(counts)).toContain('talks')
  expect(Object.entries(counts).filter(([, count]) => count > MAX_MODULES_PER_DIRECTORY)).toEqual([])
})

test('the count excludes tests, non-TypeScript files and subdirectories', () => {
  // Arrange: temp dir with module.ts, module.test.ts, notes.md, nested/deep.ts
  // Assert: toEqual({ [root]: 1, [join(root, 'nested')]: 1 })
})

test('a root that does not exist contributes nothing', () => {
  expect(countModules(join(tmpdir(), 'directory-size-absent'))).toEqual({})
})
```

- [ ] **Step 2: Run** `npx vitest run tests/architecture` Expected: FAIL, `countModules` not defined.
- [ ] **Step 3: Implement `countModules`** with `readdirSync(directory, { withFileTypes: true })`.
- [ ] **Step 4: Run** Expected: PASS. Then temporarily drop the cap to 7: the first test FAILS naming
  `src/browser/terminal` (8). Restore 8.
- [ ] **Step 5: Run all four gates, commit**

```bash
git add tests/architecture
git commit -m "test: cap production modules per directory at eight"
```

### Task 7: Coverage

**Files:**

- Modify: `package.json` (devDependency `@vitest/coverage-v8` matching the installed `vitest` major), `vite.config.ts`
  (`test.coverage`), `eslint.config.mjs` (`ignores` gains `'reports/**'`), `.prettierignore` (gains `reports/`)

- [ ] **Step 1: Install** `npm install -D @vitest/coverage-v8@<vitest version>`.

- [ ] **Step 2: Configure** `test.coverage`: `enabled: true`, `provider: 'v8'`,
  `include: ['src/**/*.ts', 'talks/**/*.ts']`, `reportsDirectory: 'reports/coverage'`,
  `reporter: ['text-summary', 'html']`. No `thresholds`.

- [ ] **Step 3: Run** `npm test` Expected: suite passes, a coverage summary prints, `reports/coverage/index.html`
  exists.

- [ ] **Step 4: Run** `npm run lint` right after Expected: PASS, no file under `reports/` mentioned.

- [ ] **Step 5: `npx knip`** reports nothing (add `@vitest/coverage-v8` to `ignoreDependencies` only if knip flags it).

- [ ] **Step 6: Run all four gates, commit**

```bash
git add package.json package-lock.json vite.config.ts eslint.config.mjs .prettierignore knip.json
git commit -m "test: report vitest coverage on every run"
```

### Task 8: Playwright lint

**Files:**

- Modify: `package.json` (devDependency `eslint-plugin-playwright`), `eslint.config.mjs`, any `e2e/*.ts` the rules flag

- [ ] **Step 1: Check the peer range** `npm view eslint-plugin-playwright peerDependencies` includes ESLint 10 (2.12.2
  declares `eslint: >=8.40.0`). Install it.

- [ ] **Step 2: Add** `{ files: ['e2e/**/*.e2e.ts'], ...playwright.configs['flat/recommended'] }`. Helpers without
  `.e2e.` (`banner.ts`, `blocks.ts`, `living-shell.ts`, `pages.ts`, `sections.ts`, `terminal-style.ts`) stay outside the
  block. If `playwright/expect-expect` then fires on tests that assert only through a helper, list those helper function
  names in `settings.playwright.assertFunctionNames` rather than disabling the rule.

- [ ] **Step 3: `npm run lint`**; fix each finding in the e2e file, not by disabling the rule.

- [ ] **Step 4: Run all four gates, commit**

```bash
git add package.json package-lock.json eslint.config.mjs e2e
git commit -m "feat: lint e2e specs with the playwright plugin"
```

### Task 9: Documentation

**Files:**

- Modify: `AGENTS.md`, `talks/example/talk.md`, `README.md` (only if `git grep -n "src/shared\|src/build/" README.md`
  finds a stale path)

- [ ] **Step 1: `AGENTS.md`**: add an `## Architecture` section, at most 10 lines: the zones
  (`src/build/{markdown, highlight,site}` Node, `src/browser/` and `talks/` browser, talks isolated and flat, build
  layering acyclic), that the rules live in `eslint.config.mjs` and `tests/architecture/`, and the preference: when a
  rule can be a lint rule, test or build failure, encode it as one; agentic and LLM reviews cover what a check cannot.

- [ ] **Step 2: `talks/example/talk.md`**: lines 19-20 (layout list: `src/build/` with its three groups,
  `src/browser/`), lines 117 and 129 (paths under `src/browser/terminal/`), lines 157-161 (cross-directory imports use
  `#build/*`, `#browser/*`, `#talks/*` subpath imports, still with `.ts`; `../` is a lint error), lines 174-175
  (`reports/` also holds the coverage report).

- [ ] **Step 3: Verify** `git grep -n "src/shared"` returns nothing;
  `npx vitest run tests/build/site/example-talk.test.ts` passes; `pre-commit run mdformat --all-files` passes.

- [ ] **Step 4: Run all four gates, commit**

```bash
git add AGENTS.md talks/example/talk.md README.md
git commit -m "docs: document the node and browser zones and their checks"
```

### Task 10: Remove the spec and this plan

Runs last, after Tasks 1-9 are committed and the whole-branch review is done. The design lives on in `AGENTS.md`,
`eslint.config.mjs` and `tests/architecture/`; the working documents go.

**Files:**

- Delete: `docs/specs/2026-12-11-architecture-harness-design.md`, `docs/plans/2026-12-11-architecture-harness.md`

- [ ] **Step 1: Check nothing points at them** `git grep -n "2026-12-11-architecture-harness"` returns only the two
  files themselves.

- [ ] **Step 2: Delete them**
  `git rm docs/specs/2026-12-11-architecture-harness-design.md docs/plans/2026-12-11-architecture-harness.md`

- [ ] **Step 3: Run all four gates, commit**

```bash
git commit -m "chore: clean completed architecture harness spec and plan"
```
