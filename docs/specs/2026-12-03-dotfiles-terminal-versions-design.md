# Dotfiles talk: three terminal-styled versions

Status: draft for approval. Date: 2026-12-03.

## Intent

Present the dotfiles talk (`dotfiles/dotfiles-talk.md`) live, in a visual language taken from the speaker's own
terminal: the oh-my-zsh `robbyrussell` prompt and the speaker's iTerm2 color profile. Build three versions that differ
meaningfully in chrome and motion, so the speaker can compare them and pick one. All three render from the one
Markdown file, so editing the talk updates every version.

## Goals

- Three talk pages built by the existing Vite talks plugin, all reading `dotfiles/dotfiles-talk.md`.
- One shared color token file holding the iTerm2 palette below, used by all three versions.
- Shared terminal primitives: `robbyrussell` prompt section headings, `bat`-style code blocks, keyboard navigation.
- Per-version styling, layout, transitions, and effects isolated in that version's own files.
- Keyboard navigation between sections with ArrowUp/ArrowDown, Space (Shift+Space back), `j`/`k`, in all three.
- Code blocks never overflow awkwardly on 16:9 screens (1280x720 and 1920x1080).

## Non-goals

- A slide deck. Each version stays a scrolling landing page (repository rule in `AGENTS.md`). Keyboard keys jump
  between sections of the scrolling page; sections are not forced to fit one screen.
- Dark mode. All three versions are light only.
- Bundle-size optimization. Loading `three` in versions that do not use it is acceptable for now.
- Changing the example talk's look or the shared default theme other talks use.

## Anti-goals (failure even if it technically works)

- Content edits to `dotfiles/dotfiles-talk.md` that do not show up in all three versions.
- Text or code that is hard to read live: pale palette colors used for body text or code tokens on white.
- Pixel-block animation that competes with the text or drops frames during a live talk.
- Keyboard handling that breaks native behavior: typing in inputs, modifier shortcuts, scrolling inside a focused code
  block or table, browser find, or screen reader navigation.
- Hand-rolled navigation, motion, or canvas patterns that contradict Modern Web Guidance.

## Constraints

- Styling (user decision, 2026-12-03): prefer plain CSS. SCSS is allowed where it makes styles DRY (for example
  generating the palette tokens and their accessible variants, or the per-version code-block variants). A style library
  is allowed only with a written justification in the plan that names what plain CSS or SCSS cannot do. This change
  updates the repository `AGENTS.md` rule ("no style library") and the example talk to say the same.
- Repository `AGENTS.md` applies otherwise: no UI framework or site framework; plain HTML, CSS (or SCSS as above),
  TypeScript; talk text stays plain Markdown with HTML only as `<!-- motion: ... -->` directives; motion respects
  `prefers-reduced-motion` and degrades to static content; `talks/example/talk.md` is updated in the same change as any
  build, tooling, or convention change; `npm run lint`, `npm test`, `npm run build` pass.
- **Modern Web Guidance is mandatory.** Before writing any navigation, motion, layout, canvas, or accessibility code,
  invoke the `modern-web-guidance` skill: run its `search` and `retrieve` steps and follow the retrieved guides.
  Guides known to apply (retrieve at least these): `spatial-navigation`, `accessibility`, `scrollspy`,
  `scroll-snap-state-sync`, `motion`, `scroll-entry-exit-effects`, `efficient-background-processing`,
  `expose-canvas-content-to-browser-features`, `performance`, `css-layout`. The plan names, per task, which guides it
  retrieved, and the final summary mentions Modern Web Guidance.
- Keyboard navigation in particular follows the retrieved guides, not a hand-rolled key map: the guides decide focus
  handling, which elements are exempt, scroll behavior, and reduced-motion behavior.
- **Accessibility is an acceptance criterion, not a polish item** (user decision). All three pages conform to WCAG 2.2
  AA. Section keys are an addition on top of full native keyboard and screen reader use, never a replacement:
  - Tab order follows reading order, which is DOM order; no positive `tabindex`, no focus traps, no element reachable
    by Tab that a screen reader would skip or the reverse. Every focusable element shows a visible focus indicator.
  - Jumping to a section with the section keys moves focus (not just scroll) to that section's heading, so the next
    Tab, the screen reader's reading position, and the visible position agree.
  - Page structure a screen reader can navigate: one `main` landmark, a skip link to it, one `h1`, `##` sections as
    `h2` in order, section ids usable as anchors.
  - Decorative output (prompt segments, line numbers, window chrome, the pixel-block canvas) is hidden from assistive
    technology; content is never only in a decorative layer.
  - Any scrollable region is keyboard-focusable and named; keys inside it scroll it, not the page.
  - Verified manually with keyboard only and with VoiceOver (Safari) on each version, and automatically by the browser
    test suite below.
- New dependencies (approved): `three` (plus `@types/three` if needed); dev: `@playwright/test` and
  `@axe-core/playwright`. No other new dependency without asking the user. Not added (user decision): ESLint
  accessibility plugins (no JSX or HTML files to lint; pages are generated) and Lighthouse (duplicates axe; noisy
  performance score).
- **Browser test suite** (user decision): Playwright against the built site served by `vite preview`, in Chromium.
  Runs as `npm run test:e2e` and as its own local pre-commit hook on every commit, through `mise exec` like the other
  hooks (about 20 to 40 seconds added per commit is accepted). `npm run setup-dev` also installs the Playwright
  Chromium. README, `AGENTS.md` ("before considering work complete"), and the example talk list the new command and
  hook.
- Tests follow the repository's existing style: sociable tests through the real pipeline and real Vite builds; no
  mocking libraries.

## Extracted palette

Source: iTerm2 loads prefs from the custom folder `~/dotfiles/iterm` (`LoadPrefsFromCustomFolder = 1`). Default
profile "Default" (`BAA6D94D-636A-4F21-8B76-97C963A414B2`), theme "Night Owlish Light", color space sRGB, no separate
light/dark colors, font Monaco 12. Hex values are the 0..1 floats times 255, rounded. Contrast is against the
background `#ffffff`.

| Token                  | iTerm2 key          | Hex       | Contrast |
| ---------------------- | ------------------- | --------- | -------- |
| background             | Background Color    | `#ffffff` |          |
| foreground             | Foreground Color    | `#403f53` | 10.2     |
| bold                   | Bold Color          | `#403f53` | 10.2     |
| cursor                 | Cursor Color        | `#403f53` |          |
| cursor-text            | Cursor Text Color   | `#fbfbfb` |          |
| cursor-guide           | Cursor Guide Color  | `#b3ecff` |          |
| selection              | Selection Color     | `#f2f2f2` |          |
| selected-text          | Selected Text Color | `#403f53` |          |
| link                   | Link Color          | `#328eee` |          |
| ansi-0 black           | Ansi 0              | `#011627` | 18.3     |
| ansi-1 red             | Ansi 1              | `#d3423e` | 4.55     |
| ansi-2 green           | Ansi 2              | `#2aa298` | 3.13     |
| ansi-3 yellow          | Ansi 3              | `#daaa01` | 2.16     |
| ansi-4 blue            | Ansi 4              | `#4876d6` | 4.34     |
| ansi-5 magenta         | Ansi 5              | `#403f53` | 10.2     |
| ansi-6 cyan            | Ansi 6              | `#08916a` | 3.99     |
| ansi-7 white           | Ansi 7              | `#7a8181` | 3.97     |
| ansi-8 bright black    | Ansi 8              | `#7a8181` | 3.97     |
| ansi-9 bright red      | Ansi 9              | `#f76e6e` | 2.83     |
| ansi-10 bright green   | Ansi 10             | `#49d0c5` | 1.89     |
| ansi-11 bright yellow  | Ansi 11             | `#dac26b` | 1.76     |
| ansi-12 bright blue    | Ansi 12             | `#5ca7e4` | 2.59     |
| ansi-13 bright magenta | Ansi 13             | `#697098` | 4.80     |
| ansi-14 bright cyan    | Ansi 14             | `#00c990` | 2.15     |
| ansi-15 bright white   | Ansi 15             | `#989fb1` | 2.65     |

The token file stores these exact values. A test reads the token file and compares it against this table, so a
palette drift fails the suite. Re-extracting from the plist at build time is out of scope (the plist lives outside the
repository).

### Color use rules (user decision: accessibility first, adjust the theme where needed)

- The token file keeps the exact palette above, and adds accessible text variants next to it for any palette color
  used on text or meaningful glyphs that misses WCAG 2.2 AA on the background: 4.5:1 for normal text (code, body),
  3:1 for large text (headings) and meaningful non-text glyphs. Variants darken the original in OKLCH lightness only,
  keeping hue and chroma as close as possible, to the smallest step that passes. The spec table and a test pin each
  variant's contrast.
- Expected adjustments, at code size (4.5:1): `ansi-2` green, `ansi-3` yellow, `ansi-4` blue, `ansi-6` cyan,
  `ansi-7` gray. At heading size (3:1): `ansi-3` yellow (the `✗`). The builder confirms the exact list by computing it.
- Exact, unadjusted values stay for purely decorative uses: window chrome, borders, the cursor guide, pixel blocks.
- Bright colors (9 to 15) are decorative only, never text.

## Approaches considered

1. **Three talk folders sharing one source (chosen by the user).** `talks/dotfiles-classic`, `talks/dotfiles-shell`,
   `talks/dotfiles-blocks`, each with `talk.md` as a symlink to `../../dotfiles/dotfiles-talk.md`, plus its own
   `theme.css` and `main.ts`. Shared primitives in `src/shared/terminal/`. Reuses the plugin's per-talk folders.
   Cost: the dev server must notice edits made through symlinks.
1. **One talk folder with variants.** A new plugin concept emitting three pages from `talks/dotfiles/variants/*`.
   Rejected: a new build concept only this talk uses.
1. **One page with a runtime style switcher.** Rejected: styles and effects of the three versions would bleed into
   each other.

## Design

### Source file

- `dotfiles/dotfiles-talk.md` stays where it is and stays the single source.
- Add YAML frontmatter (builder's call on wording): `title: "Dotfiles: your setup as code"`,
  `description` summarizing the talk in one sentence.
- Already done outside this spec (user decision): snippet paths moved into fence info strings
  (```` ```ini title="~/.gitconfig" ````), the standalone path lines removed, and the folder tree fenced as
  ```` ```text title="~/code/" ````.
- No other content edits; it must keep passing mdformat via pre-commit.

### Build pipeline changes (shared core)

1. **Symlinked `talk.md`.** Discovery, build, and dev server work when `talk.md` is a symlink. Editing the symlink
   target triggers a full reload of every talk page that links to it. Tested with a fixture talk whose `talk.md` is a
   symlink.
1. **Section slugs.** Each `##` section gets an `id` slug from its heading text (for example
   `## 5. Startup files on macOS` -> `5-startup-files-on-macos`), unique within the page. The slug feeds the prompt
   heading and is the anchor keyboard navigation and links can target. Applies to all talks.
1. **Code block titles.** A `title="<path>"` in the fence info string after the language (mdast `meta`) is the only
   way to name a code block, for every talk. The rendered block carries the title as a data attribute; blocks without
   one carry only their language. Malformed meta (unquoted or unknown keys) fails the build with file and line, like
   directives do. Note: GitHub's Markdown view ignores the meta, so titles show only in built pages.
1. **Example talk** documents and demonstrates the three changes above (slugs, fence titles, symlinked talk sources)
   and the `three` dependency, per the repository rule.

### Shared terminal primitives (`src/shared/terminal/`)

Opt-in: only talks that import them get them. The example talk and default theme stay as they are.

- **Palette tokens** (`palette.css`): the table above as custom properties, plus the font stack
  `Monaco, ui-monospace, Menlo, monospace` for all text. Each version's `theme.css` sets `color-scheme: light`.
- **Prompt headings.** Each `##` heading renders as a `robbyrussell` prompt line:
  `➜  dotfiles git:(<section-slug>) ✗  <heading text>`, with `➜` bold `ansi-2` green, `dotfiles` `ansi-6` cyan,
  `git:(` and `)` `ansi-4` blue, the slug `ansi-1` red, `✗` `ansi-3` yellow. The prompt segments are decorative and
  hidden from assistive technology; the accessible heading name stays the heading text. Red `➜` (`ansi-1`) is the error
  variant, used for list items or paragraphs that start with `Gotcha:` or `Caveat:` (builder's call: plain-Markdown
  convention the talk already uses, no new directive).
- **`bat` code blocks.** Every fence renders in the `bat` frame, shell (`console`, `sh`, `bash`, `zsh`) included (user
  decision: the talk emulates a console). Shell snippets stay distinguishable from file contents through their syntax
  highlighting (prompt, command, and output colored differently) and the language in the header; the user considers
  this consistent with the `AGENTS.md` code-block rule, so `AGENTS.md` is not changed. Light theme only. Box-drawing
  frame, header row with `File: <title>` when the fence has a title or the language otherwise, a line-number gutter separated by
  a vertical rule, syntax colors from the palette (accessible variants) via Shiki's CSS variables. Long lines wrap with a hanging indent that keeps the gutter intact (as `bat --wrap=auto` does), so no code
  block scrolls horizontally on 1280x720 or 1920x1080. Line numbers must not be copied with the code.
- **Keyboard navigation module.** ArrowDown/Space/`j` to the next section, ArrowUp/Shift+Space/`k` to the previous one,
  implemented as the retrieved Modern Web Guidance guides direct (see Constraints). Shared by all three versions;
  versions may hook into the "section changed" moment for their effects. User decision: keep it simple. Build the
  simplest behavior the guides call accessible; no extra logic for sections taller than the screen (such as stepping
  a screen at a time before jumping) unless a guide requires it. Where a guide says a listed key must not be taken
  over, the guide wins and the final report names the key.

### Version 1: Authentic light iTerm2 and `bat` classic (`talks/dotfiles-classic`)

Clean, high legibility, minimal distraction. White background, prompt headings, `bat` blocks, generous spacing. No
window chrome and no motion beyond what the navigation guides call for.

### Version 2: Living shell scroll (`talks/dotfiles-shell`)

- The page is framed as a light iTerm2 window: title bar with the three window buttons and a tab reading
  `~/dotfiles (zsh)`, fixed while the document scrolls beneath it (the document stays the scroller).
- Sections arrive like shell output scrolling upward: scroll-driven entry effects, compositor-only, per the `motion`
  and `scroll-entry-exit-effects` guides.
- The active section's prompt shows a blinking block cursor in `cursor` color; its heading text types in once when the
  section becomes active. Under `prefers-reduced-motion`, no typing and a steady cursor.

### Version 3: Neo-terminal with 3D pixel blocks (`talks/dotfiles-blocks`)

- A `three` scene of voxel/pixel blocks in palette colors renders on a canvas behind the text. Text stays crisp DOM
  text, never rendered into the canvas.
- Blocks stay out of the reading column (margins, title area, section dividers), and transition when the active
  section changes. The title area and the talk's three thematic breaks are the expressive moments. mdformat writes
  thematic breaks as a line of underscores; the source has them after the audience line, before section 15 (the
  coding-agents part), and before References. In the current pipeline they render as `<hr>` inside the preceding
  section.
- Pauses when the tab is hidden or the canvas is off-screen (`efficient-background-processing`); a single static frame
  under `prefers-reduced-motion`; plain white background without WebGL.
- Frame-rate target: steady 60 fps on the speaker's MacBook at 1920x1080; the builder keeps geometry instanced and
  draw calls low.

## Verification

- `npm run lint`, `npm test`, `npm run build`, `npm run test:e2e` pass; `npm run dev` serves all three pages with no
  console errors.
- Tests: palette token file matches the table; symlinked talk builds and reloads; section slugs; fence titles;
  every version's page builds and contains prompt headings and `bat` blocks.
- Browser tests, per version (and the example talk and index, so the shared core stays covered):
  - axe (`@axe-core/playwright`, WCAG 2.2 AA tags) reports no violations.
  - Each section key moves focus to the expected section heading; Tab after a jump reaches the next focusable element
    in that section; the skip link moves focus to `main`.
  - At 1280x720 and 1920x1080, no code block and no page overflows horizontally.
  - No console errors on load; version 3 loads with WebGL unavailable and under reduced motion.
- Manual checks per version: VoiceOver in Safari, keyboard only, and a visual look at both 16:9 sizes.

## Left to the builder

- File layout inside `src/shared/terminal/` and each talk folder.
- Whether prompt segments are produced at build time or by CSS/TypeScript at runtime, as long as the accessibility
  rule above holds.
- Exact slug algorithm details (punctuation, collisions).
- Block counts, shapes, and camera for version 3 within the frame-rate target.
- Index page wording; the three entries share a title, so the index shows each slug to tell them apart.
