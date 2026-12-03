# AGENTS.md

> `CLAUDE.md` is a symlink to this file. Edit `AGENTS.md` only.

Each talk is a responsive landing page built by Vite from `talks/<slug>/talk.md`. See `README.md` for setup and
`talks/example/talk.md` for the full tour of how this repository works.

## Before Considering Work Complete

- Run `npm run lint`, `npm test`, `npm run build`, and `npm run test:e2e`. All must pass.
- `npm run lint` holds back ESLint output until habit-hooks has coached on it. Read the coaching first.

## Rules

- No UI framework (React, Vue, Svelte), no site framework (Astro, 11ty). Plain HTML, CSS, and TypeScript.
- Styling: plain CSS preferred. SCSS only where it makes styles DRY. A style library (Tailwind, shadcn/ui, Basecoat,
  component kits) only with a written justification in the plan naming what plain CSS or SCSS cannot do.
- Consult the `modern-web-guidance` skill before writing CSS, layout, or motion. Follow its guides instead of
  hand-rolling rule lists that duplicate it.
- Talk text is plain Markdown. HTML appears only as directive comments (`<!-- motion: ... -->`), and only on sections
  that need motion or layout.
- Code blocks are styled by type, read from the fence language (Shiki adds `language-<lang>`). Shell snippets (`sh`,
  `bash`, `zsh`, `console`) render as a terminal; programming languages (`java`, `ts`, ...) render as an editor.
- Motion respects `prefers-reduced-motion` and degrades to static content where scroll-driven animations are
  unsupported.
- `*.md` is formatted by mdformat through pre-commit, never by Prettier.
- Keep `talks/example/talk.md` current: any change to setup, tooling, the build pipeline, directives, or conventions
  updates the example talk in the same change.
- Do not edit `.agents/skills/modern-web-guidance/` by hand. Update it with `npx modern-web-guidance@latest update`.
