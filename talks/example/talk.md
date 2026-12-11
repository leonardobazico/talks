---
title: How this repo builds talks
description: A tour of the talks repository, written as a talk built by the repository itself.
---

# How this repo builds talks

Every talk here is a responsive landing page. The text lives in Markdown, the look lives in CSS, and Vite turns both
into static pages. This page is itself a talk, so it doubles as the reference for how the setup works.

<!-- motion: reveal=slide -->

## Repository layout

- `talks/<slug>/` holds one talk
  - `talk.md` is the text and frontmatter
  - `theme.css` restyles the talk (optional)
  - `main.ts` adds behavior (optional, rarely needed)
- `src/build/` is the Vite plugin that renders Markdown into pages
- `src/shared/` is the shared CSS every talk starts from
- `scripts/lint.sh` is the lint gate

### Adding a talk

Create a folder whose name matches `[a-z0-9-]+`, other than `assets`, which the build reserves for its bundled files,
then write the Markdown:

```sh
mkdir talks/my-talk
printf -- '---\ntitle: My talk\ndescription: One sentence about it.\n---\n\n# My talk\n' > talks/my-talk/talk.md
npm run dev
```

The index page at `/talks/` picks it up from the frontmatter, and `/talks/my-talk/` serves it.

A `talk.md` may be a symlink, so several talks can render one source with different themes:
`ln -s ../../dotfiles/dotfiles-talk.md talks/dotfiles-classic/talk.md`. The dev server watches the link target too,
so editing or replacing the source reloads every talk that links to it.

#### Frontmatter

Both fields are required and must be non-empty YAML strings:

| Field         | Used for                                   |
| ------------- | ------------------------------------------ |
| `title`       | The page `<title>` and the index link      |
| `description` | The meta description and the index summary |

<!-- motion: reveal=fade -->

## Sections and directives

Each `##` heading starts a `<section>` whose `id` is a slug of the heading text, so this section is
`#sections-and-directives`. Slugs are unique within the page: a repeated heading gets `-2`, `-3`, `main` is
reserved for the skip link that every page opens with, and footnote ids (`footnote-label`, `user-content-*`) are never
reused. Content before the first `##` stays outside sections. A section
opts into motion with one HTML comment above its heading:

```md
<!-- motion: reveal=fade parallax=0.2 -->

## The section that moves
```

### Directive vocabulary

- `reveal=fade` or `reveal=slide` animates the section's content as it enters the viewport
- `parallax=<number>` from 0 to 1 drifts the heading upward at that speed while the section scrolls past
- Anything else fails the build with the file and line

HTML is not allowed anywhere else in talk text. Keep talks plain Markdown.

<!-- motion: parallax=0.3 -->

## Theming a talk

Shared tokens are CSS custom properties on `:root`. A talk's `theme.css` overrides them inside the `talk` cascade
layer, so it always wins without specificity fights:

```css title="theme.css"
@layer talk {
  :root {
    --color-accent: light-dark(#b3261e, #ffb4ab);
    --font-heading: Georgia, serif;
  }
}
```

The fence above names its block with `title="..."` after the language; the build renders it as the block's caption.
A fence title is the only way to name a code block. GitHub's Markdown view ignores it, so the name shows only in built
pages.

The build also marks lines inside two fence languages: `console` fences tag each `$ ` command line and each output
line, and `ini` fences tag sections, keys, `=`, and values, so a talk's CSS can color them apart.

Styling is plain CSS by preference. SCSS is allowed only where it makes styles DRY, and a style library only with a
written justification of what plain CSS or SCSS cannot do.

The layer order is reset, tokens, base, layout, motion, talk. The page shell declares it inline before any
stylesheet, so bundling order cannot change it.

## Motion that degrades

Motion is CSS scroll-driven animation only. It runs when the browser supports `animation-timeline: view()` and the
reader has not asked for reduced motion. Otherwise every section renders in its final, static state.

```ts
const renderingRule = 'motion is progressive enhancement, never required to read a talk'
```

Implementation details follow [Modern Web Guidance](https://github.com/GoogleChrome/modern-web-guidance), installed as
an agent skill by `npm run setup-dev`.

## Keyboard between sections

A talk opts into section keys from its `main.ts` by calling `startSectionNavigation()` from
`src/shared/terminal/section-navigation.ts`. Space moves to the next section and Shift+Space to the previous one. A
jump moves focus to the section heading, which takes focus with `tabindex="-1"` without entering the Tab order, so the
next Tab, the screen reader, and the visible position agree. Under reduced motion the jump scrolls instantly.

The keys stay with the browser when Alt, Control, or Meta is held, when focus is on a link, button, or form field, and
inside a focused scrollable region. Arrow keys keep scrolling the page: the Modern Web Guidance `spatial-navigation`
guide rules out taking them over in document flow. Letter keys such as `j` and `k` are not bound (WCAG 2.2 SC 2.1.4).

The row that keys move from carries `data-active`: the title row or the section whose top most recently passed 40% of
the viewport, or the last row at the page bottom. A key jump or an in-page link makes its target active at once, and
scroll updates wait until that scroll ends. An in-page link to a section also moves focus to its heading.

Terminal talks call `renderTitleBanner()` from `src/shared/terminal/banner.ts`, which splits the title at the first
`: ` into a Pixel Code banner line and a subtitle line, keeping the full title as the heading's accessible name.

## CI and deploy

GitHub Actions runs the same checks as pre-commit, defined once in `.github/workflows/build-and-test.yml`:

| Workflow            | Trigger                          | Runs                 |
| ------------------- | -------------------------------- | -------------------- |
| `pull-request.yml`  | every pull request               | `build-and-test.yml` |
| `main-pipeline.yml` | every push to `main`, or by hand | `build-and-test.yml` |

The repository is trunk-based: a push to `main` is a release candidate, and its pipeline is the gate. Once the checks
pass, the pipeline's `deploy` job publishes the very `dist/` they tested to GitHub Pages at
<https://leonardobazico.github.io/talks/>.

Vite builds with `base: '/talks/'`, always, so dev and preview URLs carry the prefix too. A talk in `talks/<slug>/` is
built to `dist/<slug>/` and served at `/talks/<slug>/`.

## The lint gate

`npm run lint` runs `scripts/lint.sh`:

1. `tsc --noEmit` over the whole project
1. Prettier on everything except Markdown, which mdformat owns
1. ESLint, with its report held back until [habit-hooks](https://github.com/habit-hooks/habit-hooks) has coached on
   the changed files

Relative imports carry their `.ts` extension, and ESLint's `import-x/extensions` rule enforces it. `dev`, `build`, and
`preview` load `vite.config.ts` with Vite's native config loader (`--configLoader native`), which runs the config and
everything it imports through Node's own resolution and type stripping: no extension guessing, so relative imports need
`.ts`, and no TypeScript syntax that needs transpiling (`erasableSyntaxOnly` in `tsconfig.json`). `npm test` keeps Vitest's bundled
loader, which has no native option.

```sh
npm run lint && npm test && npm run build && npm run test:e2e # run all four before calling a change done; pre-commit runs them for you on commit
```

Pre-commit runs lint, test, build, and e2e through `mise exec`, so hooks use the Node version pinned in `mise.toml`. The
e2e hook runs the Playwright suite in `e2e/` against the `dist` the build hook just produced: axe runs its automated
checks tagged WCAG 2.2 AA on every page with reduced motion, so half-faded reveals are not measured (automated checks
alone do not prove conformance), the skip link moves focus
into `main`, and no page overflows horizontally or logs a console error. It also runs gitleaks, mdformat, and the
conventional commit check from `committed.toml`.

The same gate runs in GitHub Actions on every pull request (`.github/workflows/pull-request.yml`), with Node again
taken from `mise.toml`. Both suites write JUnit files, and Playwright an HTML report, to `reports/` (`vite.config.ts`,
`playwright.config.ts`), locally and in CI. CI uploads that folder as the `test-reports` artifact, even when a step
fails, and Vitest adds a job summary and failure annotations there. Work lands on `main` directly; Dependabot's weekly pull requests are the one exception. npm minor and patch
updates arrive grouped, each major on its own, and action updates grouped. They are merged by hand once green.
