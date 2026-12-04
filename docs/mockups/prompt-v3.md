Build a visual mockup of one page of a technical talk, as a single self-contained HTML file (inline CSS and JS, no external assets, no build step). The mockup is for agreeing on visual intent before real coding, so favor fidelity of look over completeness of behavior. Design for a 16:9 desktop size (1920x1080); it must also hold up at 1280x720.

## What the page is

A talk called "Dotfiles: your setup as code", presented live as a scrolling landing page (not a slide deck). Each `##` section of the talk is a `<section>` on one long page. The visual language comes from the speaker's own terminal: oh-my-zsh `robbyrussell` prompt and their light iTerm2 profile.

## Hard rules

- Light mode only. Page background is the terminal background `#ffffff`.
- Monospace everywhere: `font-family: Monaco, ui-monospace, Menlo, monospace`. If Monaco is not installed where you render, use the fallback and say so. The one exception is the title banner, which uses Pixel Code (see Shared components).
- Accessible: WCAG 2.2 AA contrast. Use the "text" color column below for any text; exact palette values only for decorative things (borders, chrome, shapes).
- Real semantic HTML: one `h1`, `h2` per section, decorative prompt parts in `aria-hidden="true"` spans, visible focus styles, a "Skip to content" link.
- No emojis. No frameworks, no CSS libraries, no external assets (no CDNs). Fonts other than the system stack are embedded in the HTML (base64 `@font-face`).
- No window chrome: no title bar, window buttons, tabs, card borders or shadows around the content.
- The content must not look like markdown: no visible `#` or `##` marks, no `-` bullets, no `---` drawn as text.

## Palette (from the speaker's iTerm2 profile, "Night Owlish Light")

| Role                       | Exact   | Text-safe on white                      |
| -------------------------- | ------- | --------------------------------------- |
| background                 | #ffffff |                                         |
| foreground / bold / cursor | #403f53 | #403f53                                 |
| selection                  | #f2f2f2 |                                         |
| cursor guide               | #b3ecff |                                         |
| link                       | #328eee | #1277d5                                 |
| black (ansi 0)             | #011627 | #011627                                 |
| red (ansi 1)               | #d3423e | #d3423e                                 |
| green (ansi 2)             | #2aa298 | #00857c                                 |
| yellow (ansi 3)            | #daaa01 | #9d6e00 (body), #bc8d00 (headings only) |
| blue (ansi 4)              | #4876d6 | #4573d3                                 |
| cyan (ansi 6)              | #08916a | #008761                                 |
| gray (ansi 7, 8)           | #7a8181 | #717878                                 |
| bright red                 | #f76e6e | decorative only                         |
| bright green               | #49d0c5 | decorative only                         |
| bright yellow              | #dac26b | decorative only                         |
| bright blue                | #5ca7e4 | decorative only                         |
| bright magenta             | #697098 | #697098                                 |
| bright cyan                | #00c990 | decorative only                         |
| bright white               | #989fb1 | decorative only                         |

## Shared components

1. Opening (title row), top to bottom:
   - The prompt line `➜  dotfiles git:(main)`, same style as section prompts, `aria-hidden`, not part of the `h1`. No `✗` (clean branch). It is the title row's prompt line for the cursor guide and block cursor.
   - A centered title banner, which is the `h1` itself (real text, no hidden copy needed): `dotfiles` very large in green (#00857c), and `your setup as code` on the line below, smaller, in foreground (#403f53), right-aligned to the end of `dotfiles`. Accessible name: "dotfiles: your setup as code" (a visually hidden ": " between the two lines).
   - Banner font: Pixel Code Bold (monospace pixel font by Qwerasd, SIL Open Font License 1.1, https://github.com/qwerasd205/PixelCode). The font file is attached; if it is not, ask for it. Embed it as a base64 WOFF subset containing only the banner's characters, rename the embedded family (for example "Banner Pixel"), and put the copyright and OFL notice in a CSS comment. Turn ligatures off. Fallback is the monospace stack.
   - The banner never wraps and scales with the viewport (both lines fit the reading column at 1280x720).
   - Under the banner, the two opening questions as a list with the standard square bullets, slightly larger than body text, centered as a block (about 64ch wide). No quote marks around them.
1. Section headings (`h2`) show only the prompt line. For `## 5. Startup files on macOS` render:
   `➜  dotfiles git:(5-startup-files-on-macos)`
   - `➜` bold green, `dotfiles` cyan, `git:(` and `)` blue, the slug red. All bold. No `✗`, no visible title text.
   - The prompt is `aria-hidden`. The `h2` also contains the title ("5. Startup files on macOS") in a visually hidden span, so the accessible name and document outline stay correct.
   - The prompt line never wraps at 1280x720 or wider. Size the heading so the longest slug fits.
1. Lists: bullets are small solid squares in #989fb1; nested bullets are outlined squares. Leading labels ("Problem:", "Fix:", "Demo:", "Skill:") are bold.
1. Warning callouts: a list item starting with "Gotcha:" gets a red `➜` marker instead of a bullet, and the "Gotcha:" label is bold red (#d3423e).
1. Dividers (`---`): spacing plus a short, thin dashed rule in #989fb1, centered. Never literal dashes.
1. Code blocks look like the `bat` CLI, light theme:
   - Box-drawing frame (thin gray lines, top and bottom only), a header row with `File: <path>` when the block has a title, otherwise the language (for example `console`).
   - A line-number gutter separated by a vertical rule. Line numbers are not selectable.
   - Long lines wrap with a hanging indent; the gutter stays empty on wrapped rows. Never horizontal scrolling.
   - Syntax colors from the text-safe column. Shell blocks (`console`) must look distinct from config files: prompt `$` in green, command in foreground bold, output in gray. INI: section headers yellow bold, keys blue, `=` gray, values green.
1. Inline code: #011627 text on a #f2f2f2 background, small padding.

## Content to mock (use exactly this text)

````markdown
# Dotfiles: your setup as code

- Who has pasted a line into `.zshrc` from some install instructions and never looked at it again?
- If your laptop died today, how long until you're productive again?

---

## 5. Startup files on macOS

- zsh load order: `.zshenv` → `.zprofile` → `.zshrc` → `.zlogin`, then `.zlogout` on exit
  - `.zshenv`: every zsh, including scripts. Minimal env vars only, no output
  - `.zprofile`: login shells, before `.zshrc`. PATH, `brew shellenv`
  - `.zshrc`: interactive shells. Aliases, functions, prompt, completion, options
- Every new Terminal or iTerm tab is a login shell, so `.zprofile` runs every time
- Demo: `echo` in each file, open a new tab:

    ```console
    $ zsh -l
    .zshenv
    .zprofile
    .zshrc
    .zlogin
    ```

## 8. One Git identity per client

- Problem: consultants change clients often. A wrong author email or SSH key leaks identities between clients and personal accounts.
- Fix: choose identity by folder with `includeIf`

    ```text title="~/code/"
    ~/code/
      my-personal-project/
      <CLIENT FAKE NAME>/
      tw/
    ```

    ```ini title="~/.gitconfig"
    [user]
      name = Your Name
      email = you@personal.dev

    [include]
      path = ~/.config/git/custom/config
    ```

    ```ini title="~/code/<CLIENT FAKE NAME>/.gitconfig"
    [user]
      email = you@acme.com
      signingkey = ~/.ssh/id_ed25519_acme.pub
    [core]
      sshCommand = ssh -i ~/.ssh/id_ed25519_acme -o IdentitiesOnly=yes
    ```

- `IdentitiesOnly=yes` stops ssh-agent offering the wrong key first
- Gotcha: `includeIf gitdir` does not apply during `git clone` (repo does not exist yet). For the first clone use an SSH host alias (`Host github-acme` in `~/.ssh/config`) or `GIT_SSH_COMMAND`.

---

## 15. The same idea for coding agents (opencode)

- Skill: a folder with a `SKILL.md` (plus optional scripts), loaded on demand for a task
- All text, so one more Stow package: `opencode/.config/opencode/...`
````

Section slugs for the prompt: `5-startup-files-on-macos`, `8-one-git-identity-per-client`, `15-the-same-idea-for-coding-agents-opencode`.

## Deliverables

- The HTML file (source of truth).
- PNG renders made from that HTML in a real browser: the full page at 1920 wide, plus viewport shots at 1920x1080 and 1280x720 (top of page, and section 8 reached through its in-page link).
- An MP4 at 1920x1080, 30 fps, about 20 s: open on the title, scroll top to bottom with a short hold on each section, so every build animation, the cursor guide moving between sections and the demo running are seen. Drive animation time frame by frame (Web Animations `currentTime` or a stepped clock), not real time, so the video is smooth.
- In under 150 words, list the visual decisions you made that the rules above did not dictate.

## This version: "Voxel gutters"

Same light terminal reading experience, with isometric voxel illustrations in the side gutters. Text stays in the middle; illustrations never sit behind or inside the reading column. Style reference: friendly isometric pixel blocks on a faint grid, pastel palette colors, clean edges (see attached reference image).

Layout:

- Every row (the title and each section) is a three-column grid: left gutter, reading column, right gutter.
- Reading column centered, width `min(1040px, 56vw)`. Gutters are the remaining space, at least about 200px at 1280x720.
- Gutter illustrations are `position: sticky` so they stay beside long sections (section 8). Top-aligned with the prompt line.
- Below 1100px wide, hide the gutters and let the column take the full width.

Illustrations (inline SVG generated from voxel data, `aria-hidden="true"`, no external assets):

- Isometric projection, a faint grid floor in #989fb1 at low opacity, cubes shaded with a lighter top, mid front and darker side. No per-voxel outlines; faces join seamlessly.
- Use the bright and exact palette values only (decorative).
- Left gutter, every section: a chunky green pixel arrow (`➜` shape, head at the right end) followed by the section number as extruded voxel digits (two digits, for example `05`, `08`, `15`), each digit in a different palette color.
- Right gutter, one themed object per row:
  - Title: a small house (home directory `~`), and on the left a 16-color palette as a stepped voxel bar chart instead of a number. Top-aligned with the `➜  dotfiles git:(main)` prompt line.
  - 5: a retro computer with a dark screen showing a green prompt, and a keyboard.
  - 8: three folders standing side by side (green personal, red client, blue tw) and a yellow voxel key lying on the floor.
  - 15: a small robot (agent) next to a `SKILL.md` page with colored text lines.
- Two or three loose single cubes around each scene.

Prompt lines never animate: every `➜  dotfiles git:(...)` line is fully visible from the start, never typed, never faded or slid in. The title banner, body text, lists and code blocks other than the demo never animate either. All motion lives in the gutter illustrations, the cursor guide, the block cursor and the demo.

Motion (CSS and Web Animations only; transform and opacity only, except the typing width of the demo command):

1. Illustrations build once per row, the first time the row scrolls into view (IntersectionObserver): the grid fades in, then cubes drop in back to front (about 9 ms stagger, slight overshoot). The right-hand object starts about 0.8 s after the left.
1. Loose single cubes bob gently (about 7px, slow, alternate) after landing.
1. Active row. The active row is the title or section whose top has most recently passed 40% of the viewport height. Exactly one row is active at a time.
1. iTerm cursor guide. The active row's prompt line gets a horizontal band in the cursor guide color (#b3ecff), like iTerm2's cursor guide. The band spans the reading column plus a small bleed on each side (it never reaches into the gutter illustrations), sits behind the text (text stays fully legible), and slides vertically to the next prompt line when the active row changes (transform only, about 350 ms, ease-out). When the band is not in place, it is not shown.
1. Block cursor. The active row's prompt line ends with a block cursor in the cursor color (#403f53), blinking with a slow steady rhythm. Only the active row has a cursor.
1. The demo runs. The `console` block in section 5 plays once, the first time it is fully in view: `$` is shown, then `zsh -l` types in at about 60 ms per character, then a short pause, then the output lines (`.zshenv`, `.zprofile`, `.zshrc`, `.zlogin`) print one at a time about 150 ms apart (opacity only, no sliding). Line numbers appear with their lines; the gutter rule is there from the start. The block keeps its final height from the start, so nothing below it moves.
1. Without JS: finished illustrations, no band, no cursor, the demo shows its final state.
1. Under `prefers-reduced-motion: reduce`: finished illustrations (no build, no bob), the band jumps instead of sliding, the cursor is steady (no blink), the demo shows its final state.
1. In-page links land with the heading fully visible (use `scroll-margin-top`), and the linked section becomes active.
1. Still images (PNG deliverables) show the finished state: illustrations built, cursor visible, demo complete.
