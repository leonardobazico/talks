# Dotfiles talk: three terminal-styled versions

Status: approved 2026-12-03, revised the same day after the mockups (`docs/mockups/`) and after a peer review by Codex
and Antigravity.

## Intent

Present the dotfiles talk (`dotfiles/dotfiles-talk.md`) live, in a visual language taken from the speaker's own
terminal: the oh-my-zsh `robbyrussell` prompt and the speaker's iTerm2 color profile. Build three versions that differ
meaningfully in motion and illustration, so the speaker can compare them and pick one. All three render from the one
Markdown file, so editing the talk updates every version.

## Goals

- Three talk pages built by the existing Vite talks plugin, all reading `dotfiles/dotfiles-talk.md`.
- One shared color token file holding the iTerm2 palette below, used by all three versions.
- Shared terminal primitives: `robbyrussell` prompt headings, `bat`-style code blocks, terminal list styling, keyboard
  navigation, and the living-shell effects versions 2 and 3 share.
- Per-version styling, layout, transitions, and effects isolated in that version's own files.
- Keyboard navigation between sections with ArrowUp/ArrowDown and Space (Shift+Space back), in all three. `j`/`k` were
  dropped after review (user decision): WCAG 2.2 SC 2.1.4 requires single-character shortcuts to be remappable or
  switchable off.
- Code blocks never overflow awkwardly on 16:9 screens (1280x720 and 1920x1080).

## Non-goals

- A slide deck. Each version stays a scrolling landing page (repository rule in `AGENTS.md`). Keyboard keys jump
  between sections of the scrolling page; sections are not forced to fit one screen.
- Dark mode. All three versions are light only.
- Window chrome (title bar, window buttons, tabs). The mockups dropped it from every version.
- Changing the example talk's look or the shared default theme other talks use.

## Anti-goals (failure even if it technically works)

- Content edits to `dotfiles/dotfiles-talk.md` that do not show up in all three versions.
- Text or code that is hard to read live: pale palette colors used for body text or code tokens on white.
- Illustration motion that competes with the text, sits behind or inside the reading column, or drops frames during a
  live talk.
- Prompt lines that animate. Every prompt line is fully visible from the start.
- Keyboard handling that breaks native behavior: typing in inputs, modifier shortcuts, scrolling inside a focused code
  block or table, browser find, or screen reader navigation.
- Hand-rolled navigation, motion, or layout patterns that contradict Modern Web Guidance.

## Constraints

- Styling (user decision, 2026-12-03): prefer plain CSS. SCSS is allowed where it makes styles DRY (for example
  generating the palette tokens and their accessible variants, or the per-version code-block variants). A style library
  is allowed only with a written justification in the plan that names what plain CSS or SCSS cannot do. This change
  updates the repository `AGENTS.md` rule ("no style library") and the example talk to say the same.
- Repository `AGENTS.md` applies otherwise: no UI framework or site framework; plain HTML, CSS (or SCSS as above),
  TypeScript; talk text stays plain Markdown with HTML only as `<!-- motion: ... -->` directives; motion respects
  `prefers-reduced-motion` and degrades to static content; `talks/example/talk.md` is updated in the same change as any
  build, tooling, or convention change; `npm run lint`, `npm test`, `npm run build` pass.
- **Modern Web Guidance is mandatory.** Before writing any navigation, motion, layout, illustration, or accessibility
  code, invoke the `modern-web-guidance` skill: run its `search` and `retrieve` steps and follow the retrieved guides.
  Guides known to apply (retrieve at least these): `spatial-navigation`, `accessibility`, `scrollspy`,
  `scroll-snap-state-sync`, `motion`, `scroll-entry-exit-effects`, `efficient-background-processing`, `performance`,
  `css-layout`. The plan names, per task, which guides it retrieved, and the final summary mentions Modern Web Guidance.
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
  - Decorative output (prompt segments, line numbers, list markers, the cursor guide, the block cursor, gutter
    illustrations) is hidden from assistive technology; content is never only in a decorative layer.
  - Any scrollable region is keyboard-focusable and named; keys inside it scroll it, not the page.
  - Verified manually with keyboard only and with VoiceOver (Safari) on each version, and automatically by the browser
    test suite below.
- New dependencies (approved): dev only, `@playwright/test` and `@axe-core/playwright`. `three` was approved earlier
  and is no longer needed: the version 3 mockup uses inline SVG. No other new dependency without asking the user. Not
  added (user decision): ESLint accessibility plugins (no JSX or HTML files to lint; pages are generated) and
  Lighthouse (duplicates axe; noisy performance score).
- **Browser test suite** (user decision): Playwright against the built site served by `vite preview`, in Chromium.
  Runs as `npm run test:e2e` and as its own local pre-commit hook on every commit, through `mise exec` like the other
  hooks (about 20 to 40 seconds added per commit is accepted). `npm run setup-dev` also installs the Playwright
  Chromium. README, `AGENTS.md` ("before considering work complete"), and the example talk list the new command and
  hook.
- Tests follow the repository's existing style: sociable tests through the real pipeline and real Vite builds; no
  mocking libraries.

## Visual reference

`docs/mockups/prompt-v1.md`, `prompt-v2.md`, `prompt-v3.md` are the user-refined mockup prompts; each folder beside
them holds the generated HTML, PNG renders at both sizes, and (versions 2 and 3) an MP4 of the motion. They are the
visual reference for the builder. The mockups used an older section numbering (5, 8, 15); the talk now numbers the
same sections 4, 7, 14. Where a mockup and this spec disagree, this spec wins; it records every deliberate deviation.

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
  used on text or meaningful glyphs that misses WCAG 2.2 AA (4.5:1) on the background. Variants darken the original in
  OKLCH lightness only, keeping hue and chroma as close as possible, to the smallest step that passes. A test pins each
  variant's contrast.
- Computed variants (used in the mockups): `ansi-2` green `#00857c`, `ansi-3` yellow `#9d6e00`, `ansi-4` blue
  `#4573d3`, `ansi-6` cyan `#008761`, `ansi-7` gray `#717878`, `link` `#1277d5`. `ansi-1` red, `ansi-0`, `foreground`,
  and `ansi-13` pass unchanged. The prompt glyphs and segments use these text variants too (the mockups do). The
  heading-size yellow variant is dropped: its only use was the `✗`, which the mockups removed.
- Exact, unadjusted values stay for purely decorative uses: borders, list markers, dividers, the cursor guide, the
  block cursor, illustrations.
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
- Already done outside this spec (user decisions): snippet paths moved into fence info strings
  (```` ```ini title="~/.gitconfig" ````) and the folder tree fenced as ```` ```text title="~/code/" ````; the hook
  questions became the intro under the title and sections are numbered from 1; the audience line was removed (it was an
  HTML comment, which the build rejects, and the speaker wants it hidden).
- Thematic breaks (mdformat writes them as a line of underscores) sit after the intro, before section 14 (the
  coding-agents part), and before References.
- No other content edits; it must keep passing mdformat via pre-commit.

### Build pipeline changes (shared core)

1. **Symlinked `talk.md`.** Discovery, build, and dev server work when `talk.md` is a symlink. Editing or replacing the
   symlink target triggers a full reload of every talk page that links to it, and both pages serve the new content.
   Tested with a fixture talk whose `talk.md` is a symlink and with a real dev server. A broken talk still lets the
   dev server start.
1. **Section slugs.** Each `##` section gets an `id` slug from its heading text (for example
   `## 4. Startup files on macOS` -> `4-startup-files-on-macos`), unique within the page and never `main` (the skip-link target).
   A suffixed slug never collides with a later literal heading (`Demo`, `Demo`, `Demo 2` -> `demo`, `demo-2`,
   `demo-2-2`). The slug feeds the prompt
   heading and is the anchor keyboard navigation and links can target. Applies to all talks.
1. **Code block titles.** A `title="<path>"` in the fence info string after the language (mdast `meta`) is the only
   way to name a code block, for every talk. The rendered block carries the title as a data attribute; blocks without
   one carry only their language. Malformed meta (unquoted or unknown keys) fails the build with file and line, like
   directives do. A titled fence in a language Shiki does not support keeps its caption and language. Note: GitHub's Markdown view
   ignores the meta, so titles show only in built pages.
1. **Example talk** documents and demonstrates the three changes above (slugs, fence titles, symlinked talk sources),
   per the repository rule.

### Shared terminal primitives (`src/shared/terminal/`)

Opt-in: only talks that import them get them. The example talk and default theme stay as they are. All rules below
come from the mockup prompts and apply to every version.

- **Palette tokens** (`palette.css`): the table above as custom properties, plus the font stack
  `Monaco, ui-monospace, Menlo, monospace` for all text. Each version's `theme.css` sets `color-scheme: light`.
- **Rows.** The page is a column of rows: the title row (the `h1` plus the intro before the first `##`) and one row
  per section. Versions 1 and 2 use a centered reading column of about 90ch; version 3 sets its own grid.
- **Title row.** Superseded by the title banner revision below (2026-12-04): the prompt line sits above the `h1`, and
  the `h1` is a Pixel Code banner.
- **Section prompt headings.** Each `h2` shows only the prompt line, never visible title text:
  `➜  dotfiles git:(<section-slug>)`, all bold, `➜` green, `dotfiles` cyan, `git:(` and `)` blue, the slug red, no
  `✗`. The prompt is hidden from assistive technology; the `h2` keeps its title text in a visually hidden span, so the
  accessible name and the document outline stay `4. Startup files on macOS`. The prompt line never wraps at 1280x720 or
  wider; heading size is set so the longest slug fits, and is never below 18.66px bold (WCAG large text), because the
  prompt colors measure about 3.5:1 on the cursor guide band. Below 1280px wide the prompt may wrap but never
  overflows (reflow at 320 CSS px).
- **Lists.** Unordered-list markers are small solid squares in `ansi-15`; nested markers are outlined squares; ordered
  lists keep their numbers. A leading label (a capitalized word or phrase, optionally ending in a parenthesized
  abbreviation, followed by `:` at the start of an item, such as `Problem:`, `Fix:`,
  `Portable Operating System Interface (POSIX):`) is bold.
- **Error callouts.** A list item or paragraph that starts with `Gotcha:` or `Caveat:` gets a red `➜` marker instead
  of a square, and its label is bold red (builder's call kept from the first draft: plain-Markdown convention the talk
  already uses, no new directive).
- **Dividers.** A thematic break renders as spacing plus a short, thin dashed rule in `ansi-15`, centered.
- **Inline code.** `ansi-0` text on the `selection` background, small padding.
- **`bat` code blocks.** Every fence renders in the `bat` frame, shell (`console`, `sh`, `bash`, `zsh`) included (user
  decision: the talk emulates a console). Light theme only. Thin box-drawing lines at top and bottom; a header row with
  `File: <title>` when the fence has a title or the language otherwise, over an empty gutter cell; a line-number gutter
  separated by a vertical rule; line numbers are not copied with the code. Long lines wrap with a hanging indent and
  an empty gutter on continuation rows (as `bat --wrap=auto` does); no code block scrolls horizontally on 1280x720 or
  1920x1080. Syntax colors use the text variants: shell blocks show the `$` prompt green, the command in foreground
  bold, and output gray, so they read differently from file contents (the user considers this consistent with the
  `AGENTS.md` code-block rule, so `AGENTS.md` is not changed); INI shows section headers yellow bold, keys blue, `=`
  gray, values green. The stock Shiki CSS-variables theme cannot tell these INI roles (or shell prompt, command, and
  output) apart, so the build marks them with its own classes. Copying a shell line keeps `$ ` and the command intact.
- **Keyboard navigation and the active row.** ArrowDown/Space to the next section, ArrowUp/Shift+Space to the
  previous one (keys inside a focused scrollable region scroll that region), implemented as the retrieved Modern Web Guidance guides direct (see Constraints). The active row is the
  title row or the section whose top most recently passed 40% of the viewport height; exactly one row is active at a
  time, and at the bottom of the page the last row is active. Section keys move from the active row. A key jump or an in-page link (including a fragment on page load) makes its
  target active at once, and scroll updates wait until that scroll ends, so repeated key presses during a smooth scroll
  advance one section each. Versions hook
  into the "active row changed" moment for their effects. User decision: keep it simple. Build the simplest behavior
  the guides call accessible; no extra logic for sections taller than the screen unless a guide requires it. Where a
  guide says a listed key must not be taken over, the guide wins and the final report names the key. In-page links
  land with the heading fully visible (`scroll-margin-top`), and the linked section becomes active.
- **Living-shell effects** (versions 2 and 3 only; CSS and Web Animations, transform and opacity only, except the
  typing width of the demo command):
  - Cursor guide: the active row's prompt line gets a band in `cursor-guide` color, like iTerm2's cursor guide. It
    spans the reading column plus a small bleed, sits behind the text, and slides vertically to the next prompt line
    when the active row changes (transform only, about 350 ms, ease-out). When it is not in place, it is not shown.
  - Block cursor: the active row's prompt line ends with a block cursor in `cursor` color, blinking with a slow steady
    rhythm for 5 s after each active-row change, then steady (user decision, WCAG 2.2 SC 2.2.2). Only the active row
    has one.
  - Console demo: each `console` block plays once per page load, the first time it is fully in view (or, if taller
    than the viewport, covers at least 90% of it): `$` shown, the command types in
    at about 60 ms per character, a short pause, then the output lines print one at a time about 150 ms apart
    (opacity only). Line numbers appear with their lines; the gutter rule is there from the start. The block keeps its
    final height from the start, so nothing below it moves. The full text stays in the DOM throughout. Switching to reduced motion mid-demo shows the final state at once.
  - Without JavaScript: no band, no cursor, demos in their final state. Under `prefers-reduced-motion: reduce`: the
    band jumps instead of sliding, the cursor is steady, demos in their final state.

### Version 1: Authentic light iTerm2 and `bat` classic (`talks/dotfiles-classic`)

Clean, focused, high legibility, minimal distraction. White page, generous spacing, the 90ch reading column. Prompt
headings and `bat` blocks carry the whole identity. No animation beyond what the navigation guides call for, no
illustration, no ornament beyond the prompt, the square markers, and the `bat` frames. It should feel like reading a
well-typeset terminal session. Mockup: `docs/mockups/prompt-v1/`.

### Version 2: Living shell scroll (`talks/dotfiles-shell`)

The version 1 layout plus the living-shell effects: the cursor guide, the block cursor, and the console demo. Nothing
else moves: no window chrome, no entry effects on sections, no typing of headings. Mockup: `docs/mockups/prompt-v2/`.

### Version 3: Voxel gutters (`talks/dotfiles-blocks`)

The version 2 page (all living-shell effects) with isometric voxel illustrations in the side gutters. Text stays in
the middle; illustrations never sit behind or inside the reading column. Mockup: `docs/mockups/prompt-v3/`.

- Layout: every row is a three-column grid: left gutter, reading column (`min(1040px, 56vw)`, centered), right gutter.
  Gutters take the remaining space, at least about 200px at 1280x720. Gutter illustrations are `position: sticky`,
  top-aligned with the prompt line, so they stay beside long sections. Below 1100px wide the gutters are hidden and the
  column takes the full width. The cursor guide never reaches into the gutters.
- Illustrations: inline SVG generated from voxel data, decorative (`aria-hidden="true"`), no external assets.
  Isometric projection, a faint grid floor in `ansi-15` at low opacity, cubes shaded with a lighter top, mid front, and
  darker side, no per-voxel outlines. Exact and bright palette values only.
- Left gutter, every section: a chunky green voxel `➜` followed by the section number as two extruded voxel digits
  (`01` to `17`), each digit in a different palette color. References shows the arrow only. The title row shows the
  16-color palette as a stepped voxel bar chart instead.
- Right gutter (user decision: key sections only, so the art budget stays small): a themed object on the title row and
  four sections, chosen by the builder from the mockups:
  - Title: a small house (the home directory `~`).
  - 4 Startup files on macOS: a retro computer with a dark screen showing a green prompt, and a keyboard.
  - 7 One Git identity per client: three folders side by side (green personal, red client, blue tw) and a yellow key.
  - 11 Software as dependencies: a stack of package crates (builder's call; not in the mockups).
  - 14 The same idea for coding agents: a small robot beside a `SKILL.md` page with colored text lines.
  - Every other row: empty right gutter. Two or three loose single cubes around each scene.
- Motion: illustrations build once per row, the first time it scrolls into view: the grid fades in, then cubes drop in
  back to front (about 9 ms stagger, slight overshoot); the right object starts about 0.8 s after the left. Loose cubes
  bob gently (about 7px, slow, alternate) for 5 s after landing, then rest (user decision, WCAG 2.2 SC 2.2.2); a bob
  in progress pauses while off-screen or with the tab hidden (`efficient-background-processing`).
- Under `prefers-reduced-motion: reduce`: finished illustrations, no build, no bob. Without JavaScript: no
  illustrations (deviation from the mockup: illustrations are generated at runtime like the prompt headings, and the
  page without JavaScript is the plain text page).
- Frame-rate target: steady 60 fps on the speaker's MacBook at 1920x1080 while scrolling and while scenes build.

### Revision 2026-12-04: title banner (all versions)

Approved by the user after the mockups were updated (`78c1b18`; `docs/mockups/prompt-v1/p1-top-1920x1080.png`).

- **Source.** The heading line stays `# Dotfiles: your setup as code` (user decision: split the existing line, no
  frontmatter field). The opening questions are plain list items without quote marks (`ab3b513`).
- **Split rule.** At runtime the terminal module splits the `h1` text at the first `: `: the part before is the banner
  line, the rest the subtitle line, with the `: ` kept in a visually hidden span. The accessible name stays
  `Dotfiles: your setup as code`. A heading without `: ` gets a banner and no subtitle.
- **Title row, top to bottom.**
  1. The prompt line `➜  dotfiles git:(main)`, styled like section prompts, decorative and hidden from assistive
     technology, outside the `h1`. In versions 2 and 3 it is the title row's prompt line for the cursor guide and the
     block cursor.
  1. The banner `h1`: the banner line very large in `ansi-2` text green (`#00857c`), lowercased by CSS only; the
     subtitle line below it, smaller, in foreground, right-aligned to the end of the banner line. Neither line wraps;
     the banner scales with the viewport and both lines fit the reading column at 1280x720. It never animates.
  1. The intro list (the two questions) centered as a block about 64ch wide, slightly larger than body text, with the
     standard square markers.
- **Font.** Pixel Code Bold (Qwerasd, SIL Open Font License 1.1), the official `woff2` from the v2.2 release
  (`https://github.com/qwerasd205/PixelCode/releases/download/v2.2/woff2.zip`), self-hosted in
  `src/shared/terminal/fonts/` with the license file beside it. Full font, not subset, so other talk titles keep every
  glyph. Ligatures off; fallback is the monospace stack. A font file, not an npm dependency (user approved).
- **Verification.** The `h1` accessible name is unchanged; banner and subtitle text split as above and use the Pixel
  Code family; neither line wraps and the row does not overflow at 320, 1280, and 1920 widths; in versions 2 and 3 the
  guide and cursor sit on the title row's prompt line; axe passes.
- **Left to the builder.** Exact sizes and spacing, matched against the mockup render.

## Verification

- `npm run lint`, `npm test`, `npm run build`, `npm run test:e2e` pass; `npm run dev` serves all three pages with no
  console errors.
- Tests: palette token file matches the table; symlinked talk builds and reloads; section slugs; fence titles;
  every version's page builds and contains prompt headings and `bat` blocks.
- Browser tests, per version (and the example talk and index, so the shared core stays covered):
  - axe (`@axe-core/playwright`, WCAG 2.2 AA tags) reports no violations.
  - Each section key moves focus to the expected section heading; Tab after a jump reaches the next focusable element
    in that section; the skip link moves focus to `main`.
  - At 1280x720 and 1920x1080, no code block and no page overflows horizontally, and no prompt line wraps; at 320px
    wide nothing overflows.
  - No console errors on load; under reduced motion nothing animates and demos show their final state.
  - Versions 2 and 3: one band and one cursor, on the active row; prompt lines never animate. Version 3: gutters never
    overlap the reading column and are hidden below 1100px.
- Manual checks per version: VoiceOver in Safari, keyboard only, and a visual comparison against the mockup renders at
  both 16:9 sizes.

## Left to the builder

- File layout inside `src/shared/terminal/` and each talk folder.
- Whether prompt segments are produced at build time or by CSS/TypeScript at runtime, as long as the accessibility
  rule above holds.
- Exact slug algorithm details (punctuation), within the collision rules above.
- Voxel models, scene composition, and the number of cubes within the frame-rate target.
- Index page wording; the three entries share a title, so the index shows each slug to tell them apart.
