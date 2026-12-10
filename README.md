# Talks

Each talk is a responsive landing page built by Vite from a Markdown file. The talk text lives in
`talks/<slug>/talk.md`, its look in an optional `talks/<slug>/theme.css`.

For the full tour, run the dev server and open `/talks/example/`. That talk describes this repository and is kept
current with it.

## Prerequisites

- [mise](https://mise.jdx.dev/) for the pinned Node version (`mise.toml`)
- [pre-commit](https://pre-commit.com/) for git hooks
- [gitleaks](https://github.com/gitleaks/gitleaks) for secret scanning
- [uv](https://docs.astral.sh/uv/) and habit-hooks: `uv tool install "habit-hooks[typescript]"`

## Setup

```sh
mise install
npm run setup-dev
```

`setup-dev` runs `pre-commit install`, `npm ci`, `npx --yes modern-web-guidance@latest install`, and
`npx playwright install chromium`, which downloads the Chromium the browser tests run in. The Modern Web Guidance step
installs the [Modern Web Guidance](https://github.com/GoogleChrome/modern-web-guidance) agent skill into
`.agents/skills/`, which is gitignored. Update it with `npx modern-web-guidance@latest update`.

## Commands

| Command            | What it does                                                   |
| ------------------ | -------------------------------------------------------------- |
| `npm run dev`      | Dev server; `/talks/` lists talks, `/talks/<slug>/` serves one |
| `npm run build`    | Static site in `dist/`                                         |
| `npm run preview`  | Serves `dist/`                                                 |
| `npm test`         | Vitest suite                                                   |
| `npm run test:e2e` | Build, then Playwright and axe browser tests against `dist/`   |
| `npm run lint`     | Typecheck, Prettier, ESLint, habit-hooks coaching on failure   |
| `npm run lint:fix` | Same, with Prettier and ESLint fixes applied                   |

Pre-commit runs lint, test, build, and e2e on every commit, plus mdformat, gitleaks, and the conventional commit check.
`pre-commit install` also installs a pre-push hook that scans the full history with gitleaks.

Every pull request (`.github/workflows/pull-request.yml`) and every push to `main` (`.github/workflows/main-pipeline.yml`)
runs lint, test, build, and e2e in GitHub Actions; both call the shared `.github/workflows/build-and-test.yml`. Test runs write JUnit and
HTML reports to `reports/`; CI uploads it as the `test-reports` artifact and adds a Vitest job summary. Dependabot opens
weekly grouped update pull requests (`.github/dependabot.yml`), merged by hand once green.

## Deploy

Every push to `main` publishes to GitHub Pages at <https://leonardobazico.github.io/talks/> once its checks pass:
`main-pipeline.yml` runs `build-and-test.yml`, which uploads the `dist/` its e2e tests just checked, and the `deploy`
job publishes it. Each talk lives at `/talks/<slug>/`.

Vite builds with `base: '/talks/'` everywhere, so local URLs carry the prefix too: `http://localhost:5173/talks/`.

One-time setup, already done for this repository: Settings -> Pages -> Source: GitHub Actions. Pages needs the
repository to stay public; a private repository needs a paid plan.

## Adding a talk

1. Create `talks/<slug>/talk.md`, where `<slug>` matches `[a-z0-9-]+`, with YAML frontmatter:

   ```md
   ---
   title: My talk
   description: One sentence about it.
   ---

   # My talk
   ```

1. Optionally add `talks/<slug>/theme.css`, overriding tokens inside `@layer talk { ... }`.

1. Optionally add `talks/<slug>/main.ts` when the talk needs JavaScript.

Each `##` heading becomes a section. Opt a section into motion with a comment directly above its heading:

```md
<!-- motion: reveal=fade parallax=0.2 -->

## A section that moves
```

`reveal` takes `fade` or `slide`; `parallax` takes a number from 0 to 1. Talk text is otherwise plain Markdown: raw
HTML fails the build.
