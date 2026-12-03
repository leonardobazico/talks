# Dotfiles Terminal Versions Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or
> superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Render `dotfiles/dotfiles-talk.md` as three accessible, terminal-styled talk pages (classic, shell, blocks)
that share one source, one palette, and one set of terminal primitives.

**Architecture:** Three talk folders (`talks/dotfiles-{classic,shell,blocks}`) whose `talk.md` is a symlink to the one
source. The build core gains section slugs, a skip link, fence titles, and symlink-aware reloads. Shared terminal
primitives (palette, prompt headings, list styling, `bat` code blocks, section navigation, living-shell effects) live
in `src/shared/terminal/` and are opted into by each version's `theme.css` and `main.ts`. A Playwright and axe browser
suite gates every commit.

**Tech Stack:** Vite 8, unified/remark/rehype, Shiki (`@shikijs/rehype`), plain CSS with cascade layers, TypeScript,
inline SVG, Web Animations, Vitest 5, `@playwright/test` with `@axe-core/playwright`, pre-commit, mise (Node 26).

**Spec:** `docs/specs/2026-12-03-dotfiles-terminal-versions-design.md`

**Visual reference:** `docs/mockups/prompt-v{1,2,3}.md` and the renders beside them. The mockups number sections 5, 8,
15; the talk now numbers them 4, 7, 14. Every test below uses the talk's current ids.

## Global Constraints

- Node 26 (`mise.toml`). Before any task, `node -v` prints `v26.*`; if not, fix the shell first.
- No UI framework or site framework. Plain CSS preferred; SCSS only where it makes styles DRY; a style library only with
  a written justification in this plan. (Ruling below: this plan uses plain CSS only.)
- Talk text stays plain Markdown; HTML only as `<!-- motion: ... -->` directives.
- Motion respects `prefers-reduced-motion` and degrades to static content.
- WCAG 2.2 AA on every page. Tab order is DOM order; no positive `tabindex`; no focus traps; visible focus everywhere;
  decorative output hidden from assistive technology; section jumps move focus to the section heading.
- Modern Web Guidance is mandatory: before writing navigation, motion, layout, illustration, or accessibility code, run the
  `modern-web-guidance` skill (`search`, then `retrieve`) for the guides each task lists, follow them, and record in
  the commit body which guides were retrieved. The final summary mentions Modern Web Guidance.
- Approved new dependencies only: `@playwright/test`, `@axe-core/playwright` (dev). `three` is no longer needed. Ask
  before any other.
- Tests: sociable, through the real pipeline, real Vite builds, and a real browser. No mocking libraries.
- `talks/example/talk.md` changes in the same commit as any build, tooling, or convention change it describes.
- Every commit passes the pre-commit hooks (lint, test, build, and after Task 3, e2e). Commit messages are conventional
  commits; no `Co-Authored-By` trailer; never `git add -f`.
- No emojis, no em dashes in code, docs, or commits. The prompt glyph `➜` is content, not decoration of prose, and is
  allowed.
- Prompt lines never animate. Living-shell motion uses CSS and Web Animations, transform and opacity only (plus the
  demo command's typing width).

## Plan-level rulings

- **Plain CSS, no SCSS.** The DRY needs the spec names (palette and variants, per-version code blocks) are met by custom
  properties and cascade layers; the accessible variants are fixed values computed once (table in Task 4). SCSS would
  add `sass-embedded`, a dependency the user has not approved. Cost if wrong: later talks that want mixins add SCSS
  then.
- **Section keys are ArrowUp/ArrowDown and Space/Shift+Space only** (user decision after review): bare `j`/`k` are
  dropped because WCAG 2.2 SC 2.1.4 requires single-character shortcuts to be remappable or switchable off.
- **Looping motion stops after 5 s** (user decision after review, WCAG 2.2 SC 2.2.2): the block cursor blinks for 5 s
  after each active-row change, then stays steady; loose cubes in version 3 bob for 5 s after their scene builds, then
  rest.
- **Prompt headings are large text.** Prompt colors are about 3.5:1 on the cursor guide band, so every prompt line
  renders at least 18.66px bold (WCAG large text, 3:1) at every viewport.
- **Under reduced motion, final states are set as styles**, never as zero-length animations, so
  `document.getAnimations()` stays empty.
- **Code block titles render as a real caption.** The spec puts the title in a data attribute; this plan keeps that
  (`data-title` on `pre`) and also wraps titled blocks in `<figure>` with a `<figcaption>`, because CSS generated
  content is unreliable for assistive technology and the filename is content (it used to be a paragraph in the talk).
- **Prompt headings, the title row, list labels, error callouts, and voxel illustrations are added at runtime** by the
  terminal modules, not by the build, so the build core stays talk-agnostic. Without JavaScript the headings show
  their plain title text and version 3 shows no illustrations (spec deviation from the mockup, recorded there).
- **One active-row concept.** Section keys and the living-shell effects share `observeActiveRow` (Task 6): the row
  whose top most recently passed 40% of the viewport, or the last row at the page bottom. Precedence: a key jump or an
  in-page link (including a fragment in the URL on load) sets the target row active at once; observer updates are
  ignored until that scroll ends (`scrollend`); a wheel, touch, or key scroll by the user ends the override early;
  otherwise the observer rules.
- **Browser test files end in `.e2e.ts`** and live in `e2e/`, so Vitest's default include never picks them up.

## Review Focus

1. Section keys pressed with a modifier (Cmd, Ctrl, Alt), while focus is on a link or button, or inside a focused
   scrollable region: browser shortcuts, activation, and region scrolling must keep working. Test in Task 6.
1. ArrowDown pressed three times faster than the smooth scroll: focus lands three sections down, not on the same
   heading three times. Test in Task 6.
1. Scroll with the mouse, then press ArrowDown: focus goes to the section after the one in view, not after the last one
   focused. Test in Task 6.
1. A short last row (References) whose top never reaches the 40% line still becomes active at the page bottom, and
   ArrowDown from section 17 reaches it. Test in Task 6.
1. A heading whose text has no letters or digits, two headings with the same text, a heading slugging to `demo-2`
   after two `Demo` headings, or a heading named `Main`, still get valid unique ids that never collide with `main`.
   Test in Task 1.

______________________________________________________________________

### Task 1: Section slugs, skip link, and index slugs

**Files:**

- Create: `src/build/slug.ts`
- Modify: `src/build/remark-sections.ts`, `src/build/page-shell.ts`, `src/build/index-page.ts`
- Test: `tests/build/slug.test.ts`, `tests/build/render-talk.test.ts`, `tests/build/talks-plugin.test.ts`
- Docs: `talks/example/talk.md` (sections paragraph mentions ids and the skip link)

**Interfaces:**

- Produces: `createSlugger(): (text: string) => string` in `src/build/slug.ts`. Every `<section>` rendered from a `##`
  has `id="<slug>"`. `renderDocument(meta, head, body)` now emits `<a class="skip-link" href="#main">Skip to content</a>` as the first body element and wraps `body` in `<main id="main">`; callers pass inner HTML only.

- [ ] **Step 1: Write the failing slug tests** in `tests/build/slug.test.ts`

```ts
test('slugs heading text', () => {
  const slug = createSlugger()
  expect(slug('4. Startup files on macOS')).toBe('4-startup-files-on-macos')
  expect(slug('10. Linking files into $HOME: Stow')).toBe('10-linking-files-into-home-stow')
  expect(slug('16. .agents: write once, use in any harness')).toBe('16-agents-write-once-use-in-any-harness')
})
test('repeated text gets a numeric suffix', () => {
  const slug = createSlugger()
  expect([slug('Demo'), slug('Demo'), slug('Demo')]).toEqual(['demo', 'demo-2', 'demo-3'])
})
test('text without letters or digits falls back to section', () => {
  const slug = createSlugger()
  expect([slug('!!!'), slug('')]).toEqual(['section', 'section-2'])
})
test('a suffix never collides with a later literal heading', () => {
  const slug = createSlugger()
  expect([slug('Demo'), slug('Demo'), slug('Demo 2')]).toEqual(['demo', 'demo-2', 'demo-2-2'])
})
test('main is reserved for the skip link target', () => {
  const slug = createSlugger()
  expect(slug('Main')).toBe('main-2')
})
```

- [ ] **Step 2: Write the failing render tests** in `tests/build/render-talk.test.ts`: update the existing `<section>`
  regexes to expect `<section id="one">` / `<section id="two">`; add `'section id uses inline code text'`
  (`## Linking into \`$HOME\``gives`id="linking-into-home"`) and keep the directive test expecting `\<section id="one" data-reveal="fade" ...>\`.

- [ ] **Step 3: Write the failing shell tests** in `tests/build/talks-plugin.test.ts`: the talk page and the index each
  contain `<a class="skip-link" href="#main">Skip to content</a>` and exactly one `<main id="main">`; each index link's
  text includes its slug (`<code>bare</code>` inside the `<a>`), so links with the same title get distinct accessible
  names. Update the existing assertions this changes: `talks-plugin.test.ts` (`<section data-reveal="fade">` gains an
  `id`) and `tests/build/example-talk.test.ts` (plain `<section><h2` gains an `id`).

- [ ] **Step 4: Run and watch them fail**

Run: `npm test`
Expected: FAIL in `slug.test.ts` (module not found), `render-talk.test.ts` (no `id`), `talks-plugin.test.ts` (no skip
link).

- [ ] **Step 5: Implement**

  - `createSlugger` lowercases, takes text content (inline code included, without backticks), replaces runs of
    characters outside `[a-z0-9]` with `-`, trims `-`, falls back to `section`, and suffixes `-2`, `-3` on repeats.
    It tracks every id it has returned (seeded with `main`) and keeps incrementing the suffix until the id is unused.
  - `remarkSections` creates one slugger per tree and sets `id` from the h2 text in `buildSectionAttributes` (id first).
    Extract heading text with a local recursive helper over `value` fields; do not import `mdast-util-to-string` (not
    a declared dependency).
  - `renderDocument` adds the skip link and `<main id="main">`; `renderPage` and `renderIndex` stop emitting `<main>`.
    `index-page.ts` renders `<code>${slug}</code>` inside each title link.
  - `src/shared/base.css`: `.skip-link` visually hidden until focused (retrieve the `accessibility` guide first).

- [ ] **Step 6: Run and watch them pass**

Run: `npm test`
Expected: PASS, all suites.

- [ ] **Step 7: Commit**

```bash
git add src/build tests/build src/shared/base.css talks/example/talk.md
git commit -m "feat: add section ids and a skip link to every talk page"
```

______________________________________________________________________

### Task 2: Code fence titles

**Files:**

- Create: `src/build/fence-meta.ts`, `src/build/remark-fence-meta.ts`, `src/build/rehype-code-captions.ts`
- Modify: `src/build/render-talk.ts`
- Test: `tests/build/fence-meta.test.ts`, `tests/build/render-talk.test.ts`
- Docs: `talks/example/talk.md` gains a titled fence (for example ```` ```ts title="vite.config.ts" ````) and a sentence
  that `title="..."` is the only way to name a block and that GitHub does not show it.

**Interfaces:**

- Produces: `parseFenceMeta(meta: string | null | undefined, location: string): { title?: string }`. Rendered code
  blocks: `<pre ... data-language="<lang>">`, plus `data-title="<title>"` when titled. Titled blocks are wrapped:
  `<figure class="code-block"><figcaption>~/.gitconfig</figcaption><pre ...>...</pre></figure>`.

- [ ] **Step 1: Write the failing parser tests** in `tests/build/fence-meta.test.ts`

```ts
test('no meta means no title', () => expect(parseFenceMeta(null, 'a.md:3')).toEqual({}))
test('reads a quoted title', () =>
  expect(parseFenceMeta('title="~/code/<CLIENT FAKE NAME>/.gitconfig"', 'a.md:3')).toEqual({
    title: '~/code/<CLIENT FAKE NAME>/.gitconfig',
  }))
test('rejects an unquoted title', () =>
  expect(() => parseFenceMeta('title=~/.gitconfig', 'a.md:3')).toThrow(/^a\.md:3 code fence meta must be title="/))
test('rejects unknown keys', () => expect(() => parseFenceMeta('lines="1-3"', 'a.md:3')).toThrow(TalkError))
```

- [ ] **Step 2: Write the failing render tests** in `tests/build/render-talk.test.ts`

  - `'titled fence renders a caption and data attributes'`: ```` ```ini title="~/.gitconfig" ```` renders
    `<figure class="code-block"><figcaption>~/.gitconfig</figcaption><pre` with `data-title="~/.gitconfig"` and
    `data-language="ini"` on the `pre`; the caption text is HTML-escaped for `<CLIENT FAKE NAME>`.
  - `'untitled fence has a language but no caption'`: no `<figure`, `data-language="sh"`.
  - `'titled fence in an unsupported language keeps its caption'`: ```` ```nosuchlang title="notes.txt" ```` renders
    the figure, `figcaption` `notes.txt`, and `data-language="nosuchlang"` on the `pre`.
  - `'malformed fence meta fails with file and line'`: rejects with `/^a\.md:6 /` (frontmatter offset applied).

- [ ] **Step 3: Run and watch them fail**

Run: `npm test -- tests/build/fence-meta.test.ts tests/build/render-talk.test.ts`
Expected: FAIL (module not found; no `data-language`).

- [ ] **Step 4: Implement**

  - `parseFenceMeta` accepts only empty meta or exactly `title="<non-empty, no double quote>"`; anything else throws
    `TalkError(location, 'code fence meta must be title="<path>"')`.
  - `remarkFenceMeta({ file, lineOffset })` visits `code` nodes and calls `parseFenceMeta(node.meta, file:line)`, so
    errors carry the location. Register it after `remarkSections`.
  - `@shikijs/rehype` options: `parseMetaString: (meta) => parseFenceMeta(meta, 'fence')` and a transformer whose
    `pre(node)` sets `data-language` from `this.options.lang` and `data-title` from `this.options.meta?.title`.
  - Fences Shiki skips (unsupported language) never reach its transformer: `remarkFenceMeta` also stores
    `data-language` and `data-title` in the `code` node's `data.hProperties`, and the rendered `pre` carries them either
    way.
  - `rehypeCodeCaptions` (after Shiki) wraps each `pre[data-title]` in the figure with a text `figcaption`. It walks
    the whole tree, including the nested `root` nodes `@shikijs/rehype` leaves in place of each `pre`.

- [ ] **Step 5: Run and watch them pass**

Run: `npm test`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/build tests/build talks/example/talk.md
git commit -m "feat: name code blocks with a fence title"
```

______________________________________________________________________

### Task 3: Browser test suite on every commit

**Files:**

- Create: `playwright.config.ts`, `e2e/pages.ts`, `e2e/accessibility.e2e.ts`, `e2e/layout.e2e.ts`
- Modify: `package.json`, `.pre-commit-config.yaml`, `tsconfig.json`, `knip.json`, `.gitignore`, `README.md`,
  `AGENTS.md`, `talks/example/talk.md`, and whatever in `src/shared/` or the example talk axe flags

**Interfaces:**

- Produces: `e2e/pages.ts` exports `PAGES: readonly { name: string; path: string; wrapsCode: boolean }[]`, initially
  `index` (`/`) and `example` (`/talks/example/`); later tasks append the three versions with `wrapsCode: true`, and
  export `TERMINAL_PAGES` (the subset under `/talks/dotfiles-`). `npm run test:e2e` runs Playwright.

- [ ] **Step 1: Install the approved dev dependencies**

Run: `npm install -D @playwright/test @axe-core/playwright && npx playwright install chromium`
Expected: both in `devDependencies`; Chromium downloaded.

- [ ] **Step 2: Configure Playwright**

  - `playwright.config.ts`: `testDir: 'e2e'`, `testMatch: '**/*.e2e.ts'`, Chromium project only,
    `webServer: { command: 'npx vite preview --port 4173 --strictPort', url: 'http://localhost:4173' }` (serves the
    existing `dist`), `use.baseURL` the same, `reporter: 'line'`.
  - `package.json` scripts: `"test:e2e": "npm run build && playwright test"` (standalone: builds, then tests);
    `setup-dev` appends `&& npx playwright install chromium`.
  - `.gitignore`: `test-results/`, `playwright-report/`; the same two in the ESLint ignores (`eslint.config.mjs`) and
    `.prettierignore`. `tsconfig.json` include adds `e2e` and `playwright.config.ts`. `knip.json`: entry adds
    `e2e/**/*.e2e.ts` and `playwright.config.ts`, project adds `e2e/**/*.ts`.

- [ ] **Step 3: Write the failing browser tests**

  - `accessibility.e2e.ts`, per page in `PAGES`: `new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()` has no violations (print `id` and targets on failure); first Tab focuses the
    skip link; Enter on it moves focus into `main#main`.
  - `accessibility.e2e.ts` also has `'axe catches a missing alt'`: `page.setContent('<main><img src="x.png"></main>')`
    and assert the violations include `image-alt`, proving the harness reports failures.
  - `layout.e2e.ts`, per page and per viewport `{ 320x640, 1280x720, 1920x1080 }`: the document's
    `scrollWidth <= clientWidth`; no `console` error and no `pageerror` during load. `PAGES` entries carry
    `wrapsCode: boolean` (false for `index` and `example`, whose code scrolls horizontally by design and is pinned by
    `example-talk.test.ts`); for pages with `wrapsCode`, every `pre` also has `scrollWidth <= clientWidth`.

- [ ] **Step 4: Run and read the result**

Run: `npm run test:e2e`
Expected: the skip link tests pass (Task 1); `'axe catches a missing alt'` (below) passes. Fix every axe or overflow
failure on the index and example pages in `src/shared/` (retrieve `accessibility` and `css-layout` first) until green.

- [ ] **Step 5: Add the pre-commit hook** after `build`, testing the `dist` the build hook just produced (no second
  build). Measure the hook's time on one commit and record it in the commit body:

```yaml
      - id: e2e
        name: e2e (playwright, axe)
        entry: mise exec -- npx playwright test
        language: system
        pass_filenames: false
        always_run: true
```

- [ ] **Step 6: Document it**: README commands table gains `npm run test:e2e`; README setup notes the Chromium download;
  `AGENTS.md` "Before Considering Work Complete" adds `npm run test:e2e`; the example talk's lint-gate section lists
  the e2e hook.

- [ ] **Step 7: Run everything**

Run: `npm run lint && npm test && npm run test:e2e`
Expected: PASS.

- [ ] **Step 8: Commit** (the hook now runs e2e too)

```bash
git add -A playwright.config.ts e2e package.json package-lock.json .pre-commit-config.yaml tsconfig.json knip.json .gitignore README.md AGENTS.md talks/example/talk.md src/shared
git commit -m "test: run playwright and axe on every commit"
```

______________________________________________________________________

### Task 4: Symlinked source, palette, and the classic version skeleton

**Files:**

- Create: `talks/dotfiles-classic/talk.md` (symlink to `../../dotfiles/dotfiles-talk.md`),
  `talks/dotfiles-classic/theme.css`, `src/shared/terminal/palette.css`, `src/shared/terminal/terminal.css`,
  `tests/build/palette.test.ts`, `tests/fixtures/linked-source.md`, `tests/fixtures/talks/linked/talk.md` (symlink to
  `../../linked-source.md`)
- Modify: `dotfiles/dotfiles-talk.md` (frontmatter only), `src/build/talk-reload.ts`, `src/build/talks-plugin.ts`,
  `tests/build/talk-reload.test.ts`, `tests/build/talks-plugin.test.ts`, `e2e/pages.ts`, `AGENTS.md`,
  `talks/example/talk.md`

**Interfaces:**

- Consumes: Task 1 ids and skip link, Task 3 `PAGES`.
- Produces: `isTalkPageChange(event, file, talksRoot, sourceFiles: ReadonlySet<string>): boolean`, where
  `sourceFiles` holds the real paths of every talk's `talk.md`. Palette custom properties, named `--term-<token>` for
  the exact values (`--term-background`, `--term-foreground`, `--term-ansi-0` to `--term-ansi-15`, `--term-link`,
  `--term-cursor`, `--term-cursor-text`, `--term-cursor-guide`, `--term-selection`, `--term-selected-text`,
  `--term-bold`) and `--term-text-<token>` for accessible variants. `terminal.css` is the one
  file a version imports: `@import url('../../src/shared/terminal/terminal.css') layer(talk.terminal);` at the top of
  its `theme.css`, version rules in `@layer talk { }` after it.

Accessible variants (OKLCH lightness only, smallest passing step, against `#ffffff`):

| Variable             | Exact     | Variant   | Contrast |
| -------------------- | --------- | --------- | -------- |
| `--term-text-ansi-2` | `#2aa298` | `#00857c` | 4.52     |
| `--term-text-ansi-3` | `#daaa01` | `#9d6e00` | 4.50     |
| `--term-text-ansi-4` | `#4876d6` | `#4573d3` | 4.52     |
| `--term-text-ansi-6` | `#08916a` | `#008761` | 4.53     |
| `--term-text-ansi-7` | `#7a8181` | `#717878` | 4.51     |
| `--term-text-link`   | `#328eee` | `#1277d5` | 4.54     |

`ansi-1` (4.55), `foreground` (10.2), `ansi-0`, and `ansi-13` (4.80) need no variant. The heading-size yellow variant
from the first draft is dropped (spec revision: no `✗`).

- [ ] **Step 1: Add frontmatter** to `dotfiles/dotfiles-talk.md`, nothing else:

```yaml
---
title: "Dotfiles: your setup as code"
description: Why and how to keep your macOS setup as code, from zsh startup files to coding-agent skills.
---
```

Run: `pre-commit run mdformat --files dotfiles/dotfiles-talk.md`
Expected: Passed (rerun once if it reformats).

- [ ] **Step 2: Write the failing reload tests** in `tests/build/talk-reload.test.ts`: existing cases pass an empty set;
  new `'editing a symlinked talk source reloads'`:
  `isTalkPageChange('change', '/repo/dotfiles/dotfiles-talk.md', talksRoot, new Set(['/repo/dotfiles/dotfiles-talk.md']))`
  is `true`.

- [ ] **Step 3: Write the failing build tests** in `tests/build/talks-plugin.test.ts`: the `linked` fixture page builds
  and contains the heading from `tests/fixtures/linked-source.md`. Update the existing discovery assertion
  (`['bare', 'full']` becomes `['bare', 'full', 'linked']`). The fixture stays as coverage: discovery already follows
  symlinks, so it is expected to pass early.

- [ ] **Step 3b: Write the failing dev-server reload test** in `tests/build/talks-symlink-reload.test.ts`, using the
  `createServer` pattern from `tests/build/talks-dev-server.test.ts`: in a `fs.mkdtemp` directory, create
  `source.md` and two talks whose `talk.md` symlink to it; start the server on that talks folder; open Node's global
  `WebSocket` to the server origin with protocol `vite-hmr`.

  - `'editing a shared source reloads and serves fresh content'`: write a new heading to `source.md`; a
    `{"type":"full-reload"}` message arrives within 5 s; both talk URLs return the new heading.
  - `'replacing a shared source (unlink then add) reloads'`: remove `source.md` and write it again with another heading;
    same expectations.
  - The existing `talks-dev-server.test.ts` cases (a broken talk still lets the server start and the index list it)
    keep passing.

- [ ] **Step 4: Write the failing palette test** in `tests/build/palette.test.ts`: parse `palette.css` with a split on
  `;` (no backtracking regex) into a map and assert every exact value from the spec table (all 25 rows) and every
  variant above; then compute WCAG contrast for each `--term-text-*` (>= 4.5) against `--term-background`, using a
  small luminance helper in the test.

- [ ] **Step 5: Run and watch them fail**

Run: `npm test`
Expected: FAIL (reload returns false; `linked` page missing until the symlink exists; `palette.css` missing).

- [ ] **Step 6: Implement**

  - Create the fixture symlinks with `ln -s` (relative targets). Discovery and `readFile` already follow symlinks;
    confirm the build test passes before changing discovery.
  - `talks-plugin.ts`: in `configureServer`, resolve `realpath` of each discovered `talk.md`, `server.watcher.add` each
    real path outside the talks folder, and pass the set to `isTalkPageChange`. Rebuild the set on `add`/`unlink`.
    Compare watcher paths after `realpath` too (macOS reports `/private/var/...` for `/var/...`; a deleted file falls
    back to the path as given). Collecting the set must never throw: a talk whose `talk.md` cannot be resolved is
    skipped, so the server still starts and the broken talk still answers 500 on request.
  - `palette.css`: `:root` custom properties per the tables, plus `--term-font: Monaco, ui-monospace, Menlo, monospace`.
  - `terminal.css`: imports `palette.css`; sets `color-scheme: light`, page background, `--term-foreground` text, the
    font on `body`, links in `--term-text-link`, focus outlines in `--term-text-ansi-4`, and `::selection` from the
    selection tokens. Maps the shared tokens (`--color-background`, `--color-text`, `--color-accent`, ...) to palette
    values so base and layout rules follow. Retrieve `css-layout` and `accessibility` first.
  - `talks/dotfiles-classic/talk.md` symlink and a `theme.css` importing `terminal.css`.
  - `AGENTS.md`: replace the "no style library" rule with the user's rule (plain CSS preferred, SCSS where it makes
    styles DRY, a style library only with a written justification). Example talk: same rule, and a paragraph on
    symlinked talk sources.
  - `e2e/pages.ts`: append `{ name: 'classic', path: '/talks/dotfiles-classic/', wrapsCode: true }`.

- [ ] **Step 7: Run and watch them pass**

Run: `npm test && npm run test:e2e`
Expected: PASS, including axe on the classic page.

- [ ] **Step 8: Commit**

```bash
git add dotfiles/dotfiles-talk.md talks src/build src/shared/terminal tests e2e AGENTS.md
git commit -m "feat: add terminal palette and the classic dotfiles version"
```

______________________________________________________________________

### Task 5: Title row, prompt headings, terminal lists, and `bat` code blocks

**Files:**

- Create: `src/build/shiki-console.ts`, `src/build/shiki-ini.ts`, `src/shared/terminal/rows.ts`,
  `src/shared/terminal/prompt.ts`, `src/shared/terminal/lists.ts`, `src/shared/terminal/prompt.css`,
  `src/shared/terminal/lists.css`, `src/shared/terminal/bat.css`, `talks/dotfiles-classic/main.ts`,
  `e2e/terminal.e2e.ts`
- Modify: `src/build/render-talk.ts`, `tests/build/render-talk.test.ts`, `src/shared/terminal/terminal.css` (imports
  the new CSS files, 90ch reading column), `talks/example/talk.md` (one sentence on console and INI line classes)

**Interfaces:**

- Consumes: section ids (Task 1), `pre[data-language]`, `pre[data-title]`, `figure.code-block` (Task 2), palette
  variables (Task 4), `TERMINAL_PAGES` (Task 3).

- Produces:

  - `transformerConsoleLines(): ShikiTransformer` in `src/build/shiki-console.ts`: in `console` blocks, a line starting
    with `$ ` gets class `console-command-line` and the children `span.console-prompt` (`$`), a text node with one
    space, and `span.console-command` (the rest, as plain text); every other line gets class `console-output` and its
    token spans lose their inline `style`, so the CSS color applies. Other languages are untouched.
  - `transformerIniTokens(): ShikiTransformer` in `src/build/shiki-ini.ts`: in `ini` blocks, each line is re-split by
    pattern (the stock CSS-variables theme gives keys and `=` the same variable and leaves bare values unscoped):
    `[section]` lines become one `span.ini-section`; `key = value` lines become leading whitespace, `span.ini-key`,
    `span.ini-equals` (with its surrounding spaces), and `span.ini-value`; other lines keep Shiki's tokens. Inline
    styles are dropped on re-split lines.
  - `wrapTitleRow(): HTMLElement` in `rows.ts`: moves the `h1` and every node before the first `section[id]` into
    `<header class="title-row">` at the top of `main`, and returns it. `rows(): HTMLElement[]` returns the title row
    and every `section[id]` in DOM order.
  - `renderPrompts(directory: string): void` in `prompt.ts`. The `h1` gets a first child
    `<span class="prompt" aria-hidden="true">` with `span.prompt-arrow` (`➜`), `span.prompt-dir` (`directory`),
    `span.prompt-git` (`git:(`), `span.prompt-branch` (`main`), `span.prompt-git` (`)`); its title text stays visible.
    Each `section[id] > h2` gets the same prompt with the section id as branch, and its original text moves into
    `span.visually-hidden`. No `✗` anywhere.
  - `decorateListItems(): void` in `lists.ts`: an `li` (or its first `p`) or a `p` whose first text matches
    `^[A-Z][A-Za-z ]*(?:\([A-Za-z0-9 ]+\))?:` gets that label wrapped in `span.label` (so
    `Portable Operating System Interface (POSIX):` is a label); when the label is `Gotcha:` or `Caveat:` the `li` (or
    `p`) gets class `callout-error`.

- [ ] **Step 1: Write the failing transformer tests** in `tests/build/render-talk.test.ts`:

  - `'console command lines and output lines get classes'`: a ```` ```console ```` fence with `$ zsh -l` and `.zshenv`
    renders `class="line console-command-line"` containing `<span class="console-prompt">$</span> <span class="console-command">zsh -l</span>` (one space between), and `class="line console-output"` for `.zshenv` with
    no `style=` inside that line.
  - `'ini lines get section, key, equals, and value spans'`: ```` ```ini ```` with `[user]` and `  name = Your Name`
    renders `<span class="ini-section">[user]</span>`, and `ini-key` `name`, `ini-equals` `=`, `ini-value`
    `Your Name`.
  - `'other languages get no console or ini classes'`: a `ts` fence contains neither `console-` nor `ini-`.

- [ ] **Step 2: Write the failing browser tests** in `e2e/terminal.e2e.ts`, parameterized over `TERMINAL_PAGES`
  (classic now; Tasks 7 and 8 append shell and blocks) and the viewports 1280x720 and 1920x1080 where a check is
  size-dependent:

  - The `h1` has accessible name `Dotfiles: your setup as code`; its `.prompt` text is `➜  dotfiles git:(main)` and
    the `h1` is one line high. The intro questions are inside `header.title-row`.
  - Section `4-startup-files-on-macos`'s h2 has accessible name `4. Startup files on macOS`; its `.prompt` text is
    exactly `➜  dotfiles git:(4-startup-files-on-macos)`; its `.visually-hidden` span holds the title and renders 1px
    by 1px, clipped. No element contains `✗`.
  - Computed colors: arrow `rgb(0, 133, 124)` and bold, dir `rgb(0, 135, 97)`, `git:(` `rgb(69, 115, 211)`, branch
    `rgb(211, 66, 62)`.
  - Every `.prompt` computes `font-weight` 700 and `font-size` >= 18.66px at 320x640, 1280x720, and 1920x1080 (large
    text, so the about 3.5:1 contrast on the cursor guide band passes).
  - At 1280x720 and 1920x1080 every h2 is one line high (the longest, `14-the-same-idea-for-coding-agents-opencode`,
    included). At 320x640 prompts may wrap but never overflow (covered by `layout.e2e.ts`).
  - In section `7-one-git-identity-per-client`: the `Problem:` label is bold; the `Gotcha:` item has class
    `callout-error`, its `::before` `content` contains `➜`, its marker and label color are `rgb(211, 66, 62)`. A plain
    `ul > li` has a `::before` with `background-color` `rgb(152, 159, 177)` and equal width and height. An `ol > li` in
    the same section still shows its number (computed `list-style-type` `decimal`, no square `::before`).
  - In section `3-command-line-tools-zsh-vs-bash-vs-fish`: `Portable Operating System Interface (POSIX):` is a bold
    `span.label`.
  - Inline code: color `rgb(1, 22, 39)` on `rgb(242, 242, 242)`. The `hr` after the intro is dashed, centered, and
    narrower than the column.
  - `figure.code-block figcaption` with text `~/.gitconfig` exists and the visible header reads `File: ~/.gitconfig`;
    the `console` block's header reads `console`.
  - Console colors: `.console-prompt` `rgb(0, 133, 124)`, `.console-command` `rgb(64, 63, 83)` bold, `.console-output`
    `rgb(113, 120, 120)`. INI in `~/.gitconfig`: `.ini-section` `[user]` `rgb(157, 110, 0)` bold, `.ini-key` `name`
    `rgb(69, 115, 211)`, `.ini-equals` `rgb(113, 120, 120)`, `.ini-value` `Your Name` `rgb(0, 133, 124)`.
  - Copying a code block yields no line numbers: select the `pre` text via `page.evaluate(() => getSelection())` after
    `selectNodeContents`, and the string equals the source lines (starts with `$ zsh -l`).
  - At 1280x720 the longest line in section 7 wraps inside its block and the gutter of continuation rows stays empty.

- [ ] **Step 3: Run and watch them fail**

Run: `npm test -- tests/build/render-talk.test.ts && npm run test:e2e -- e2e/terminal.e2e.ts`
Expected: FAIL (no console or INI classes, no prompt spans, no `bat` frame).

- [ ] **Step 4: Implement** (retrieve `accessibility` and `css-layout` first)

  - Register `transformerConsoleLines()` and `transformerIniTokens()` in the `@shikijs/rehype` `transformers` option
    in `render-talk.ts`.
  - DOM code builds spans with `document.createElement`, never `innerHTML`. Classic `main.ts` calls `wrapTitleRow()`,
    `renderPrompts('dotfiles')`, `decorateListItems()`.
  - `prompt.css`: prompt colors from `--term-text-ansi-2`, `--term-text-ansi-6`, `--term-text-ansi-4`,
    `--term-ansi-1`, all bold; `white-space: pre-wrap` and `overflow-wrap: anywhere` on the prompt; heading size never
    below 18.66px and chosen so the longest slug fits on one line at 1280x720. `.visually-hidden` utility (retrieve
    its pattern from `accessibility`).
  - `lists.css`: `ul > li` square `::before` markers in `--term-ansi-15` (`content: '' / ''`), outlined for nested
    `ul`; `ol` keeps native numbering; `.label` bold; `.callout-error::before { content: '➜' / ''; }` in
    `--term-ansi-1`, label in `--term-ansi-1`; `hr` as a short dashed rule in `--term-ansi-15`; inline code colors.
  - `bat.css`: top and bottom rules in `--term-ansi-7` (decorative); header row from `figcaption` with a decorative
    `File: ` prefix (`content: 'File: ' / ''`) or, for untitled blocks, `pre::before` showing `attr(data-language)`,
    each over an empty gutter cell. Line numbers via a CSS counter on `.line` with `content: counter(line) / ''`, in a
    gutter separated by a vertical rule. `white-space: pre-wrap` with a hanging indent so wrapped rows keep the gutter.
    Syntax colors: map Shiki's `--shiki-*` variables to `--term-text-*` variants and `--term-foreground` (no bright
    colors, no exact values below 4.5:1); console and INI classes as tested.
  - Shiki keeps `tabindex="0"` on `pre`. Terminal pages wrap code, so their `pre` never scrolls: `bat.css` cannot
    remove the attribute, so `main.ts` removes `tabindex` from `pre` elements whose `scrollWidth <= clientWidth` and
    `scrollHeight <= clientHeight` (a `pre` that does scroll keeps it and gets `aria-label` from its title or
    language, so it stays named and reachable). The example talk keeps Shiki's default. Record the outcome in the
    commit body.
  - Example talk: one sentence that `console` fences mark command and output lines and `ini` fences mark sections,
    keys, and values.

- [ ] **Step 5: Run and watch them pass**

Run: `npm run test:e2e && npm test`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/build tests/build src/shared/terminal talks/dotfiles-classic talks/example/talk.md e2e
git commit -m "feat: render robbyrussell prompts, terminal lists, and bat code blocks"
```

______________________________________________________________________

### Task 6: Accessible section navigation and the active row

**Files:**

- Create: `src/shared/terminal/section-navigation.ts`, `e2e/navigation.e2e.ts`
- Modify: `talks/dotfiles-classic/main.ts`, `talks/example/talk.md` (keyboard section)

**Interfaces:**

- Consumes: `rows()` and `wrapTitleRow()` (Task 5), `TERMINAL_PAGES` (Task 3).

- Produces: `startSectionNavigation(): void` (keys) and
  `observeActiveRow(onChange: (row: HTMLElement) => void): void` in `section-navigation.ts`. The active row follows
  the plan-level ruling (40% line, page-bottom rule, precedence for jumps and links); it carries `data-active`
  (exactly one row at a time) and `onChange` fires when it changes. The `h1` and each `section[id] > h2` get
  `tabindex="-1"` so they take focus without entering the Tab order. Sections get `scroll-margin-top` so in-page
  links land with the heading fully visible.

- [ ] **Step 1: Retrieve guides**: `spatial-navigation`, `accessibility`, `scrollspy`, `scroll-snap-state-sync`,
  `motion`. Write down which keys they allow taking over. If a guide forbids one of ArrowUp, ArrowDown, Space,
  Shift+Space, drop that key, note it in the commit body, and adjust the tests below. `j` and `k` are not bound (user
  decision, WCAG 2.2 SC 2.1.4).

- [ ] **Step 2: Write the failing browser tests** in `e2e/navigation.e2e.ts`, parameterized over `TERMINAL_PAGES`:

  - On load the title row has `data-active`. From page top, ArrowDown focuses the h2 of `1-the-unix-philosophy`, again
    `2-what-a-dotfile-is`; ArrowUp returns to `1-the-unix-philosophy`, again to the `h1`. Space and Shift+Space do the
    same. After each jump the focused heading's row has `data-active`. `j` and `k` do nothing.
  - Three ArrowDown presses sent without waiting (smooth scroll still running) focus the h2 of
    `3-command-line-tools-zsh-vs-bash-vs-fish`.
  - After two ArrowDown presses (section `2-what-a-dotfile-is`), Tab focuses the link `Origin`.
  - ArrowUp on the `h1` and ArrowDown on `references` leave focus where it is and log no page error.
  - Scroll `#9-good-practices` into view with `scrollIntoView()`, press ArrowDown: focus is the h2 of
    `10-linking-files-into-home-stow`.
  - Scroll to the page bottom: `references` has `data-active`. From the h2 of `17-our-own-skills`, ArrowDown focuses
    the h2 of `references`.
  - Loading the page with `#7-one-git-identity-per-client`, and following an in-page link to it, both leave its h2
    fully in the viewport and make its row active.
  - With focus on the `Origin` link, Space scrolls the page natively and does not move focus to a heading;
    `Alt+ArrowDown`, `Control+ArrowDown`, `Meta+ArrowDown` do not move focus.
  - Inside a focused scrollable region (inject into section 2 a
    `<div role="region" aria-label="scroll test" tabindex="0">` with `height: 100px; overflow: auto` and taller
    content), ArrowDown scrolls the region (`scrollTop > 0`) and focus stays on it.
  - With `reducedMotion: 'reduce'`, a jump scrolls instantly (heading in view right after the key press).

- [ ] **Step 3: Run and watch them fail**

Run: `npm run test:e2e -- e2e/navigation.e2e.ts`
Expected: FAIL (no handler, no `data-active`).

- [ ] **Step 4: Implement** as the guides direct: one `keydown` listener on `document`; ignore events already
  handled, with modifiers (Shift allowed only for Space), whose target is interactive or editable, or whose target (or
  an ancestor inside `main`) can scroll vertically. The next or previous row is relative to the active row; a jump sets
  the target active at once, focuses its heading with `focus({ preventScroll: true })`, then scrolls it into view
  (smooth only without reduced motion). The observer is an `IntersectionObserver` whose root margin puts its line at
  40% of the viewport (per `scrollspy`), plus the page-bottom rule; while a jump or link scroll is in flight it is
  ignored until `scrollend`, and a `wheel`, `touchstart`, or user scroll key ends the override. Classic `main.ts`
  calls `startSectionNavigation()`.

- [ ] **Step 5: Run and watch them pass**

Run: `npm run test:e2e && npm test`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/shared/terminal talks e2e
git commit -m "feat: add accessible keyboard navigation between sections"
```

______________________________________________________________________

### Task 7: Living-shell effects and version 2

**Files:**

- Create: `src/shared/terminal/living-shell.ts`, `src/shared/terminal/living-shell.css`,
  `talks/dotfiles-shell/talk.md` (symlink), `talks/dotfiles-shell/theme.css`, `talks/dotfiles-shell/main.ts`,
  `e2e/living-shell.e2e.ts`
- Modify: `e2e/pages.ts` (append shell to `PAGES`, `TERMINAL_PAGES`, and a new `LIVING_PAGES`)

**Interfaces:**

- Consumes: `wrapTitleRow`, `renderPrompts`, `decorateListItems` (Task 5), `startSectionNavigation`,
  `observeActiveRow` (Task 6), console line classes (Task 5).

- Produces, in `living-shell.ts`: `startCursorGuide(): void` (one `div.cursor-guide` with `aria-hidden="true"` behind
  the active row's prompt line, and one `span.prompt-cursor` with `aria-hidden="true"` at the end of that prompt; the
  band re-measures on resize through a `ResizeObserver` on `main`) and `startConsoleDemos(): void` (each
  `pre[data-language="console"]` plays once). Version 3 reuses both.

- [ ] **Step 1: Retrieve guides**: `motion`, `scroll-entry-exit-effects`, `accessibility`, `performance`.

- [ ] **Step 2: Write the failing browser tests** in `e2e/living-shell.e2e.ts`, parameterized over `LIVING_PAGES`
  (shell now, blocks in Task 8). Appending shell to `PAGES` and `TERMINAL_PAGES` also runs axe, layout, terminal, and
  navigation tests on it:

  - Exactly one `.cursor-guide` and one `.prompt-cursor`, both `aria-hidden="true"`; the cursor sits inside the
    `[data-active]` row's heading. Band background `rgb(179, 236, 255)`.
  - After ArrowDown four times, once animations settle (`expect.poll`), the band's vertical center is within 4px of the
    focused h2's prompt line center, and its left and right edges lie within the reading column plus 2ch. After
    resizing the viewport from 1280x720 to 1600x900, the same holds.
  - The cursor blink stops within 5 s: its animation's `effect.getComputedTiming().endTime` is at most 5000, and after
    it ends the cursor is visible (opacity 1).
  - No prompt line animates: for every `.prompt`, `getAnimations({ subtree: true })` targets nothing but
    `.prompt-cursor`.
  - Console demo in `4-startup-files-on-macos`: before it is in view, each `.console-output` line has opacity 0 and the
    block has height H; after scrolling it fully into view, within 3 s every output line has opacity 1, the block
    height is still H, and the `pre` text content always equals the full source. Scrolling away and back starts no new
    animation on it.
  - Switching to `reducedMotion: 'reduce'` with `page.emulateMedia` while the demo is running shows every output line
    at opacity 1 at once.
  - With `reducedMotion: 'reduce'` from the start: after an ArrowDown, `document.getAnimations()` is empty and every
    console output line has opacity 1 without scrolling to it.
  - With `javaScriptEnabled: false`: no `.cursor-guide`, no `.prompt-cursor`, every console line visible.
  - No `.window-chrome` or other fixed header exists.

- [ ] **Step 3: Run and watch them fail**

Run: `npm run test:e2e -- e2e/living-shell.e2e.ts`
Expected: FAIL (page missing).

- [ ] **Step 4: Implement**: the shell `theme.css` imports `terminal.css` and `living-shell.css`; `main.ts` calls the
  Task 5 and Task 6 functions, then `startCursorGuide()` and `startConsoleDemos()`. The band moves with a Web
  Animations `transform` (about 350 ms, ease-out) and is hidden until placed; under reduced motion its `transform` is
  set directly. The cursor blinks with a CSS `steps()` animation with a finite iteration count totalling at most 5 s,
  restarted on each active-row change, only inside `prefers-reduced-motion: no-preference`. The demo starts when the
  block is fully in view, or, for a block taller than the viewport, when it covers at least 90% of the viewport
  height; it plays once per page load. It hides output lines from JavaScript (never from CSS, so the page without
  JavaScript shows them), reserves the final height, reveals the command by stepping its width in `ch` at about 60 ms
  per character (`.console-command` is `inline-block` with `vertical-align: top`, so the line height never changes),
  pauses, then fades each output line in about 150 ms apart; line numbers belong to their lines, so they appear with
  them. A `change` listener on the reduced-motion media query finishes running demos at once.

- [ ] **Step 5: Run and watch them pass**

Run: `npm run test:e2e && npm test`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/shared/terminal talks/dotfiles-shell e2e
git commit -m "feat: add the living shell version of the dotfiles talk"
```

______________________________________________________________________

### Task 8: Version 3, voxel gutters

**Files:**

- Create: `talks/dotfiles-blocks/talk.md` (symlink), `talks/dotfiles-blocks/theme.css`, `talks/dotfiles-blocks/main.ts`,
  `talks/dotfiles-blocks/voxels.ts`, `talks/dotfiles-blocks/scenes.ts`, `talks/dotfiles-blocks/gutters.ts`,
  `tests/talks/voxels.test.ts`, `e2e/blocks.e2e.ts`
- Modify: `e2e/pages.ts` (append blocks to `PAGES`, `TERMINAL_PAGES`, `LIVING_PAGES`)

**Interfaces:**

- Consumes: everything Task 7 consumes, plus `startCursorGuide`, `startConsoleDemos`.

- Produces:

  - `interface Voxel { x: number; y: number; z: number; color: string }` and
    `projectVoxels(voxels: readonly Voxel[]): Face[]` in `voxels.ts`, where
    `interface Face { voxel: Voxel; side: 'top' | 'left' | 'right'; points: string; fill: string }`: isometric faces,
    hidden faces dropped, ordered back to front. `renderVoxelSvg(voxels: readonly Voxel[], scene: string): SVGSVGElement`
    builds the `aria-hidden` SVG with the grid floor and `data-scene="<scene>"`; it sets `data-built` once its build
    animation finishes (at once under reduced motion).
  - `scenes.ts`: voxel data for the arrow, digits `0` to `9`, the palette bar chart, and the right-gutter objects
    `house`, `computer`, `folders`, `crates`, `robot`, keyed by row: title row, `4-startup-files-on-macos`,
    `7-one-git-identity-per-client`, `11-software-as-dependencies`, `14-the-same-idea-for-coding-agents-opencode`.
    Left scenes are named `palette` (title row), `number-01` to `number-17`, and `arrow` (References).
  - `startVoxelGutters(): void` in `gutters.ts`: wraps each row in the three-column grid, renders the scenes, builds
    each row once on first view, bobs loose cubes.

- [ ] **Step 1: Retrieve guides**: `css-layout`, `motion`, `scroll-entry-exit-effects`,
  `efficient-background-processing`, `performance`.

- [ ] **Step 2: Write the failing unit tests** in `tests/talks/voxels.test.ts`:

  - `'a lone cube has three faces with distinct fills'`: one voxel gives sides `top`, `left`, `right`, three different
    `fill` values.
  - `'touching cubes hide their shared faces'`: voxels at `x: 0` and `x: 1` (same `y`, `z`) give 5 faces, not 6.
  - `'faces are ordered back to front'`: for voxels at `(0,0,0)` and `(1,1,0)`, every face of the first comes before
    every face of the second.

- [ ] **Step 3: Write the failing browser tests** in `e2e/blocks.e2e.ts`; append `blocks` to the page lists:

  - At 1280x720 and 1920x1080: every gutter `svg` has `aria-hidden="true"`; in each row, neither gutter's rect
    intersects the reading column's rect; at 1280x720 each gutter is at least 200px wide; the cursor guide stays
    inside the reading column plus 2ch.
  - At 1024x768: no gutter is visible and the column fills the width without overflow. Resizing from 1280x720 to
    1024x768 and back keeps the cursor guide aligned with the active prompt line (within 4px).
  - Scenes: the title row has left `svg[data-scene="palette"]` and right `svg[data-scene="house"]`; rows 4, 7, 11, 14
    have right scenes `computer`, `folders`, `crates`, `robot`; section 7's left scene is `number-07`; `5-history` has
    a left `svg` and no right `svg`; `references` has left `svg[data-scene="arrow"]`. Every scene `svg` contains at
    least one `polygon`.
  - Sticky: scroll so section 7's top is 600px above the viewport top; both of its gutters' rects are inside the
    viewport and their top is within 8px of the sticky inset.
  - With `reducedMotion: 'reduce'`: after scrolling through the page and waiting for every scene's `data-built`,
    `document.getAnimations()` is empty and every polygon is fully opaque.
  - Loose-cube bobbing stops within 5 s of its scene's build: every bob animation's `endTime` is at most build end plus
    5000\. After the title row scrolls out of view, its running bob animations report `playState` `paused`.
  - With `javaScriptEnabled: false`: no gutter `svg`, no page error, headings and code render.

- [ ] **Step 4: Run and watch them fail**

Run: `npm test -- tests/talks/voxels.test.ts && npm run test:e2e -- e2e/blocks.e2e.ts`
Expected: FAIL (module and page missing).

- [ ] **Step 5: Implement**: the blocks `theme.css` widens `main` to the full width (overriding the shared
  `--measure` in `layout.css`) and lays each row out as a grid with the column at `min(1040px, 56vw)`; gutters are
  `position: sticky` with `align-self: start` (a stretched grid item never sticks) and a `top` inset equal to the
  sections' `scroll-margin-top`, top-aligned with the prompt line, hidden below 1100px through a media query. Scenes
  use exact and bright palette values only, top lighter, front mid, side darker, no outlines, faint `--term-ansi-15`
  grid floor. Build on first view with `IntersectionObserver`: grid fades in, cubes drop back to front (about 9 ms
  stagger, slight overshoot), right object about 0.8 s after the left. Loose cubes bob about 7px, slow, alternate, for
  5 s after their build, then rest; running bobs pause when their row leaves the viewport or the tab is hidden. Under
  reduced motion scenes are rendered finished, with styles set directly. `main.ts` order: Task 5 and Task 6 functions,
  `startVoxelGutters()` (layout first), then `startCursorGuide()` and `startConsoleDemos()`.

- [ ] **Step 6: Run and watch them pass**

Run: `npm run lint && npm test && npm run build && npm run test:e2e`
Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add talks/dotfiles-blocks tests/talks e2e
git commit -m "feat: add the voxel gutters version of the dotfiles talk"
```

______________________________________________________________________

### Task 9: Manual verification

No code unless a check fails (then fix test-first in the owning file and commit as `fix:`). This task needs the
speaker's MacBook and Safari; an agent running the plan stops here and hands the list to the user.

- [ ] `npm run dev`; open `/` and each version; no console errors.
- [ ] Keyboard only, each version: Tab through the whole page, skip link, section keys, focus visible after every jump
  and every Tab.
- [ ] VoiceOver in Safari, each version: the headings rotor lists `Dotfiles: your setup as code`, then
  `1. The Unix philosophy` to `References`, without prompt text; ordered and nested lists announce as lists with their
  item counts; code captions read as `~/.gitconfig`; the cursor guide, block cursor, and illustrations are silent.
- [ ] Browser zoom at 200% and a 320px-wide window, each version: text reflows, nothing is cut off, no horizontal
  scroll.
- [ ] Visual comparison against the mockup renders in `docs/mockups/` at 1280x720 and 1920x1080.
- [ ] Performance, version 3: in Chrome at 1920x1080 on the speaker's MacBook, the Performance panel shows a steady
  60 fps while scrolling through scene builds.
- [ ] Report results, which guides were retrieved, and any key a guide ruled out.
