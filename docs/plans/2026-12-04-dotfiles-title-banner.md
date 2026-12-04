# Dotfiles Title Banner Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or
> superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the one-line title prompt with the mockups' opening: a prompt line above a Pixel Code banner `h1`
(title, then subtitle), and a centered intro list, in all three dotfiles versions.

**Architecture:** Runtime only, in the shared terminal modules (no build change). `renderPrompts` puts the title
prompt in its own `div.prompt-line` before the `h1`; a new `renderTitleBanner` splits the `h1` text at the first `: `.
The cursor and cursor guide attach to the row's prompt line (`promptLineOf`) instead of its heading. The font is a
self-hosted `woff2` declared in a new `banner.css`.

**Tech Stack:** TypeScript, plain CSS (cascade layers), Vitest, Playwright with axe.

**Spec:** `docs/specs/2026-12-03-dotfiles-terminal-versions-design.md`, section "Revision 2026-12-04: title banner
(all versions)". Visual reference: `docs/mockups/prompt-v1/p1-top-1920x1080.png` and `p1-top-1280x720.png` (V3:
`docs/mockups/prompt-v3/p3v2-top-*.png`).

## Global Constraints

- Node 26 via mise; `npm run lint`, `npm test`, `npm run build`, `npm run test:e2e` pass on every commit.
- The `h1` accessible name stays `Dotfiles: your setup as code`; the prompt line is `aria-hidden`; one `h1`.
- Banner color `--term-text-ansi-2` (`#00857c`), subtitle `--term-foreground`; lowercase via CSS only.
- Font: Pixel Code Bold `woff2` from `https://github.com/qwerasd205/PixelCode/releases/download/v2.2/woff2.zip`, full
  file (no subset), with the upstream license file beside it; ligatures off; fallback `var(--term-font)`. No npm
  dependency.
- The banner never animates; section keys are Space and Shift+Space only (user decision); reduced-motion rules
  unchanged.
- Modern Web Guidance before CSS or layout code (`css-layout`, `accessibility`; search "web font loading" for
  `@font-face`); list retrieved guides in the commit body.
- Tests sociable, no mocks; e2e files under 200 lines; conventional commits, no `Co-Authored-By`, end with the
  `Claude-Session:` line; never `git add -f` or `--no-verify`.

## Review Focus

1. A title without `: ` renders a banner with no subtitle and no hidden separator; accessible name unchanged. Test in
   Task 2 (unit).
1. A title with several `: ` splits at the first only (`A: b: c` gives banner `A`, subtitle `b: c`). Test in Task 2
   (unit).
1. The font fails to load: the fallback stack still fits both lines without wrapping or overflow. Test in Task 2 (e2e
   with the font request aborted).
1. At 320x640 the banner scales down: no line wraps and the page does not overflow. Test in Task 2 (e2e).
1. Shift+Space back to the title still focuses the `h1`, while the band and cursor sit on the prompt line above it.
   Test in Task 1 (e2e).

______________________________________________________________________

### Task 1: Title prompt line above the h1, guide and cursor follow prompt lines

**Files:**

- Modify: `src/shared/terminal/prompt.ts`, `src/shared/terminal/rows.ts`, `src/shared/terminal/living-shell.ts`,
  `src/shared/terminal/prompt.css`, `src/shared/terminal/terminal.css`, `talks/dotfiles-blocks/theme.css` (its `h1`
  rule if it targets the prompt)
- Test: `e2e/terminal.e2e.ts`, `e2e/living-shell.e2e.ts`, `e2e/living-shell.ts`, `e2e/linked-row.e2e.ts` or
  `e2e/navigation.e2e.ts` (whichever has room)

**Interfaces:**

- Consumes: `wrapTitleRow()`, `rows()`, `headingOf(row)` (rows.ts); `startCursorGuide()` (living-shell.ts).

- Produces: `renderPrompts(directory)` now inserts `<div class="prompt-line" aria-hidden="true">` containing the title
  prompt immediately before the `h1` (inside `header.title-row`); the `h1` contains no `.prompt`. Section `h2`s are
  unchanged. `promptLineOf(row: HTMLElement): HTMLElement | null` in rows.ts returns `:scope > .prompt-line` for the
  title row and `headingOf(row)` for sections. `startCursorGuide` places the band on and appends the cursor to
  `promptLineOf(row)`; focus and navigation keep using `headingOf`.

- [ ] **Step 1: Update the failing browser tests**

  - `terminal.e2e.ts`, replacing "the title row holds the h1 prompt and the intro": `header.title-row > .prompt-line`
    has text `➜  dotfiles git:(main)` and `aria-hidden="true"` and comes before the `h1`; the `h1` (by accessible name
    `Dotfiles: your setup as code`) has no `.prompt` descendant; the title row contains `If your laptop died today`.
  - `living-shell.e2e.ts`: the cursor locator becomes `main > [data-active] > :is(.prompt-line, h2) .prompt-cursor`
    (count 1). `e2e/living-shell.ts` `guidePlacement` measures `.prompt` inside the active row's prompt line and uses
    the prompt line's box as the column.
  - New test on `LIVING_PAGES` at 1280x720: open at `#2-what-a-dotfile-is`, press Shift+Space twice quickly; the `h1`
    is focused and in the viewport, the title row has `data-active`, and the band's vertical center is within 4px of
    the `.prompt-line` center, with the cursor inside `.prompt-line`.

- [ ] **Step 2: Run and watch them fail**

Run: `npm run build && npx playwright test e2e/terminal.e2e.ts e2e/living-shell.e2e.ts`
Expected: FAIL (prompt still inside the `h1`; cursor not in `.prompt-line`).

- [ ] **Step 3: Implement** as the Interfaces block says. `prompt.css`: `.prompt-line` gets the section prompt
  styles (size floor 18.66px bold, colors); drop rules that styled the prompt inside the `h1`. `terminal.css`: the
  title row keeps its grid; remove the one-line `h1` rule only if it conflicts.

- [ ] **Step 4: Run and watch them pass**

Run: `npm run lint && npm test && npm run build && npm run test:e2e`
Expected: PASS (blocks' gutter tests unchanged).

- [ ] **Step 5: Commit**

```bash
git add src/shared/terminal talks e2e
git commit -m "feat: move the title prompt onto its own line above the h1"
```

______________________________________________________________________

### Task 2: Pixel Code title banner

**Files:**

- Create: `src/shared/terminal/banner.ts`, `src/shared/terminal/banner.css`,
  `src/shared/terminal/fonts/PixelCode-Bold.woff2`, `src/shared/terminal/fonts/LICENSE` (upstream license text),
  `tests/terminal/banner.test.ts`, `e2e/banner.e2e.ts`
- Modify: `src/shared/terminal/terminal.css` (imports `banner.css`; intro list centered about 64ch, slightly larger
  than body), `talks/dotfiles-{classic,shell,blocks}/main.ts` (call `renderTitleBanner()` after `renderPrompts`),
  `talks/example/talk.md` (one sentence: terminal talks split the title at the first `: ` into banner and subtitle)

**Interfaces:**

- Consumes: Task 1's `.prompt-line` and title row.

- Produces: `splitTitle(text: string): { banner: string; subtitle?: string }` and `renderTitleBanner(): void` in
  `banner.ts`. `renderTitleBanner` replaces the `h1` children with `span.banner-title`, then (only when there is a
  subtitle) `span.visually-hidden` containing `: ` and `span.banner-subtitle`. `@font-face` family `"Pixel Code"`.

- [ ] **Step 1: Get the font.** Download `woff2.zip` from the URL in Global Constraints into the scratchpad, unzip in
  its own empty folder, copy the Bold `woff2` to `src/shared/terminal/fonts/PixelCode-Bold.woff2` and the license
  (from the release or the repo's `LICENSE`, `https://raw.githubusercontent.com/qwerasd205/PixelCode/main/LICENSE`)
  to `src/shared/terminal/fonts/LICENSE`. Confirm the license is the SIL OFL 1.1 before committing; stop and ask if
  not.

- [ ] **Step 2: Write the failing unit tests** in `tests/terminal/banner.test.ts`:

```ts
test('splits at the first colon and space', () =>
  expect(splitTitle('Dotfiles: your setup as code')).toEqual({ banner: 'Dotfiles', subtitle: 'your setup as code' }))
test('keeps later separators in the subtitle', () =>
  expect(splitTitle('A: b: c')).toEqual({ banner: 'A', subtitle: 'b: c' }))
test('a title without a separator has no subtitle', () => expect(splitTitle('Dotfiles')).toEqual({ banner: 'Dotfiles' }))
test('trims around the separator', () => expect(splitTitle('  A :  b ')).toEqual({ banner: 'A', subtitle: 'b' }))
```

`banner.ts` must import without touching `document` at module load, so Vitest runs in node.

- [ ] **Step 3: Write the failing browser tests** in `e2e/banner.e2e.ts`, over `TERMINAL_PAGES`:

  - The `h1` accessible name is exactly `Dotfiles: your setup as code`; `.banner-title` text `Dotfiles`,
    `.banner-subtitle` text `your setup as code`; computed `font-family` of both starts with `"Pixel Code"`;
    `document.fonts.check('bold 16px "Pixel Code"')` is true after `document.fonts.ready`.
  - Colors: `.banner-title` `rgb(0, 133, 124)` with `text-transform: lowercase`; `.banner-subtitle`
    `rgb(64, 63, 83)`; `font-variant-ligatures` `none`.
  - Layout at 320x640, 1280x720, 1920x1080: each banner line is one line high, the subtitle's right edge is within 2px
    of the banner title's right edge, both lie inside the reading column, and the document does not overflow
    horizontally.
  - Font blocked (`page.route('**/*.woff2', (route) => route.abort())` before navigation), at 1280x720: both lines
    still one line high, no overflow.
  - The banner never animates: `h1.getAnimations({ subtree: true })` is empty after load.
  - The intro list is centered: its box center is within 2px of the title row's center and its width is at most 64ch
    of its own font.

- [ ] **Step 4: Run and watch them fail**

Run: `npm test -- tests/terminal/banner.test.ts && npm run build && npx playwright test e2e/banner.e2e.ts`
Expected: FAIL (module missing; no banner spans).

- [ ] **Step 5: Implement.** `banner.css` declares `@font-face { font-family: "Pixel Code"; font-weight: 700; src: url("./fonts/PixelCode-Bold.woff2") format("woff2"); font-display: swap; }` with a comment naming the font, author
  and OFL 1.1. The banner sizes from the title row's inline size (container query units) so both lines fit; sizes and
  spacing match the mockup render. Check `dist/` contains the hashed `woff2` after `npm run build`.

- [ ] **Step 6: Run and watch them pass**

Run: `npm run lint && npm test && npm run build && npm run test:e2e`
Expected: PASS. Screenshot each version's top at 1920x1080 and 1280x720 into the scratchpad and compare with the mockup
renders; report differences.

- [ ] **Step 7: Commit**

```bash
git add src/shared/terminal tests/terminal e2e talks
git commit -m "feat: render the dotfiles title as a pixel code banner"
```
