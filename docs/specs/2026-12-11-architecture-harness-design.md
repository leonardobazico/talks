# Node/browser-split layout with deterministic architecture checks

- Date: 2026-12-11
- Status: design, awaiting approval. Nothing in the repository has changed yet.

## Intent

Two goals, both the user's:

1. **Enforced architecture.** The architecture should be held by deterministic checks (eslint zones, path aliases, size
   limits, a directory-size test, coverage). Today it relies on written rules.
2. **Navigability.** `src/build/` is 16 flat modules covering three unrelated jobs. A reader or agent cannot see the
   subsystems from the tree.

Direction, not exclusion: deterministic checks are preferred wherever a rule can be expressed as one, because they fail
the same way every run. Agentic and LLM-judgment reviews stay welcome for what a check cannot express (intent, naming,
design fit); this work adds no new one and removes none.

### Goals

- A layout whose directories name the subsystems.
- Boundary rules that make the layout hold: a wrong-direction import fails `npm run lint`.
- Checks: aliases with `../` banned, size limits, directory-size cap, coverage, Playwright lint.
- Two written `AGENTS.md` rules become checks: "no UI framework" (section 3) and "no raw HTML in talk text" (section 8).
  Others are deferred.

### Non-goals

- No behaviour change to any talk page. Equivalence means behavioural, verified by the existing Vitest and e2e suites
  passing on every move commit; asset paths and hashes in `dist/` may change (for example `SHARED_STYLESHEET` in
  `page-shell.ts` becomes `/src/browser/styles/index.css`). No `dist/` diff tooling. (My call.)
- No new test style. Tests keep their current shape; only their imports and locations change.
- No coverage threshold. Coverage is reported, not gated.

### Anti-goals

- Imposed structure that does not fit this code (hexagonal layers). See Approaches.
- A rule that is written but not enforced. Every boundary in this document maps to a failing check.
- Raising a limit to make existing code pass. Code that breaks a limit is split.

## Current state (measured 2026-12-11)

- `src/build/` 16 modules, Node at build time. Clusters by import edges:
  - markdown: `directive`, `fence-meta`, `remark-fence-meta`, `remark-sections`, `rehype-scrollable-tables`, `slug`,
    `render-talk`
  - highlight: `shiki-console`, `shiki-ini`, `shiki-line`, `rehype-code-lines`, `rehype-code-captions`
  - site: `talks-plugin`, `discover-talks`, `index-page`, `page-shell`, `talk-reload`
- `src/shared/` browser code: 6 CSS files at the root, `terminal/` with 8 `.ts`, CSS, and `fonts/`.
- `talks/*/main.ts` and `talks/*/theme.css` reach `src/shared/terminal/` via `../../`.
- `tests/` and `e2e/` reach `src/` and `talks/` via `../../`.
- Against the size limits in section 4 (complexity 10, max-depth 4, max-lines-per-function 20, max-params 4): zero
  complexity, depth or params violations. `max-lines-per-function`: 5 in `src/build/`, 1 in `src/shared/`, plus many in
  `tests/` and `e2e/`.
- Path strings that name the old layout: `tests/talks/scene-palette.test.ts`, `tests/build/palette.test.ts`,
  `tests/build/talks-dev-server.test.ts` (`/talks/src/shared/index.css`), `talks/example/talk.md` (lines 19, 20, 117,
  129), the three `talks/*/theme.css` `@import`s.

## Approaches

|  | Approach | Trade-off |
| -- | -- | -- |
| **A (chosen)** | Split by runtime (`build` = Node, `browser` = browser), then build by pipeline stage | Follows edges already in the code; the Node/browser split is the boundary that matters and becomes one rule per zone |
| B | Hexagonal (domain / adapters / application) | Familiar ports-and-adapters model, but only 3 modules touch fs or Vite; `domain/` would be one undivided group and the Node/browser split would be hidden |
| C | Vertical slices by feature (e.g. `code-blocks/` = fence parsing + shiki + browser script) | Every slice mixes Node and browser code, so the most valuable zone rule would need per-file rules |

The user picked A.

## Design

### 1. Layout

```
src/
  build/
    markdown/    directive fence-meta remark-fence-meta remark-sections rehype-scrollable-tables slug render-talk
    highlight/   shiki-console shiki-ini shiki-line rehype-code-lines rehype-code-captions
    site/        talks-plugin discover-talks index-page page-shell talk-reload
  browser/
    styles/      base.css index.css layout.css motion.css reset.css tokens.css
    terminal/    the 8 .ts modules, their CSS, fonts/
```

`src/shared/` is renamed `src/browser/`: "shared" says who uses it, "browser" says where it runs, which is the
distinction the zones enforce.

### 2. Path aliases, `../` banned

- Aliases are Node subpath imports in `package.json` `imports`: `#build/*` -> `./src/build/*`, `#browser/*` ->
  `./src/browser/*`, `#talks/*` -> `./talks/*`. Not tsconfig `paths`: `npm run dev/build/preview` use
  `--configLoader native`, so Node itself executes `vite.config.ts` and the plugin graph in `src/build/`, and Node
  ignores tsconfig `paths`. Subpath imports resolve in Node, `tsc` (`moduleResolution: bundler`), Vite, Vitest and
  Playwright with no per-tool wiring. (Builder-check finding; my call.)
- Cross-directory TypeScript imports use an alias. Same-directory imports stay `./sibling.ts`. `../` in a TS import is a
  lint error everywhere, including `tests/` and `e2e/`.
- `#` imports carry the `.ts` extension (`#build/markdown/render-talk.ts`): Node substitutes the wildcard literally and
  the native config loader does no extension guessing. `import-x/extensions` must keep enforcing it on `#` imports;
  verify it does not classify them as packages and skip them.
- Acceptance check, before the first move: a `#` import resolves in each of `tsc`, `vite dev`, `vite build`,
  `vite preview`, Vitest, Playwright (an e2e file importing a `#browser/*` or `#talks/*` module; none does today), and
  knip (no unresolved-import or unused-file reports).
- Root-level config files (`vite.config.ts`, `playwright.config.ts`) keep `./src/...`; they have no parent to escape to.
- CSS `@import` in `talks/*/theme.css` uses the `#browser` alias only if it passes this check in dev and build: the
  `@import url(...) layer(...)` form still lands in its layer, and the font under `terminal/fonts/` still loads. Inside
  `url()`, a leading `#` can read as a fragment, so try the string form too. If neither passes, `../../` stays for CSS
  only and the reason is recorded where the ban is configured.

### 3. Zones (eslint `@typescript-eslint/no-restricted-imports`, one block per file set)

Flat config replaces a rule's options rather than merging them. So the zones are **disjoint blocks**: each file matches
exactly one zone block, and that block holds its full pattern list, composed from shared arrays by a small helper (for
example `restrictImports(...groups)`). Nothing can be overwritten by a later block.

Shared pattern groups (all through the rule's `patterns` option, so subpaths such as `react/jsx-runtime` and
`vite/client` match):

- `PARENT`: `..`, `../*`, `../**`, and any specifier containing `/../` (closes `./nested/../../build/...`), plus
  root-relative `/src/*` and `/talks/*` (Vite resolves those from the project root).
- `FRAMEWORKS`: `react`, `react-dom`, `vue`, `svelte`, `preact`, `solid-js`, `lit`, `astro`, `@11ty/*`, each with its
  subpaths. Enforces the `AGENTS.md` "no UI framework" rule for these named package families.
- `BUILD_PACKAGES`: `vite`, `unified`, `shiki`, `@shikijs/*`, `remark-*`, `rehype-*`, `gray-matter`, `hast`, `mdast`.
- `TEST_PACKAGES`: `vitest`, `@playwright/test`, `@axe-core/playwright`.

| Zone (disjoint) | Patterns | Why |
| -- | -- | -- |
| `src/browser/**` | `PARENT`, `FRAMEWORKS`, `BUILD_PACKAGES`, `TEST_PACKAGES`, `#build/*`, `#talks/*`, `node:*` | Ships to the browser |
| `talks/**` | same as `src/browser/**` | Talk scripts ship to the browser; they consume `#browser/*` only |
| `src/build/site/**` | `PARENT`, `FRAMEWORKS`, `TEST_PACKAGES`, `#browser/*`, `#talks/*` | Build reads talk files from disk; it never imports browser code |
| `src/build/markdown/**` | as site, plus `#build/site/*` | Direction is site -> markdown -> highlight |
| `src/build/highlight/**` | as site, plus `#build/site/*`, `#build/markdown/*` | same |
| `tests/**`, `e2e/**` | `PARENT` | One spelling per import |

Outside `no-restricted-imports`, in the same browser and talks blocks:

- `import-x/no-nodejs-modules`: bare builtins (`fs`) that a `node:*` pattern cannot see.
- `no-restricted-globals`: `process`, `Buffer`, `global`, `__dirname`, `__filename`. `tsconfig.json` loads Node types
  project-wide and typescript-eslint turns `no-undef` off, so neither `tsc` nor the import rule catches these.
- `no-restricted-syntax` on `ImportExpression` whose source is a string literal matching the zone's banned specifiers:
  `no-restricted-imports` does not inspect dynamic `import()`. The builder may instead ban literal dynamic imports in
  these zones outright if none exist (none do today).

### 4. Size limits

`complexity` 10, `max-depth` 4, `max-lines-per-function` 20 (skip blanks, comments; IIFEs counted), `max-params` 4.
`max-lines-per-function` is off for `tests/**` and `e2e/**` (a test body is one scenario). The 6 production violations
are split with the `refactoring` skill, not exempted.

### 5. Directory-size cap

`tests/architecture/directory-size.test.ts` (Vitest): no directory under `src/` or `talks/` holds more than 8 production
`.ts` modules, counted non-recursively, tests excluded. Includes its own tests for the counter and an assertion that
both roots were actually seen. Largest after the move: `terminal/` and `markdown/` at 8 and 7. `terminal/` at the cap is
accepted; the next addition there forces a subdirectory.

### 6. Coverage

Vitest coverage (V8 provider) reported on every `npm test`, over `src/**` and `talks/**/*.ts`. No threshold. Output to
`reports/coverage/`, already the reports location. `npm run lint` scans `.`, so `reports/` is added to the ESLint
`ignores` and to `.prettierignore` in the same change; verified by `npm test` followed by `npm run lint`.

### 7. Playwright lint

`eslint-plugin-playwright` flat recommended on `e2e/**`. Confirm first that its peer range accepts ESLint 10. The helper
modules (`e2e/banner.ts`, `e2e/living-shell.ts`, and the others without `.e2e.`) wrap `expect`, so either scope the test
rules to `e2e/**/*.e2e.ts` or register the helpers through `assertFunctionNames`.

### 8. Talk Markdown carries no raw HTML (AGENTS.md rule, now tested)

The rule "HTML appears only as directive comments (`<!-- motion: ... -->`)" is already enforced at build time:
`remarkSections` (`src/build/remark-sections.ts`) throws `TalkError` "raw HTML is not allowed in talk text" for any
`html` node that is nested, or top-level and not a motion directive. No test pins it, so a refactor during the move
could drop it silently.

Add Vitest cases against `renderTalk` (sociable, real pipeline) that each expect a `TalkError` naming `file:line`:

- a top-level HTML block (`<div>x</div>`)
- inline HTML inside a paragraph (`text <span>x</span>`)
- a non-motion HTML comment (`<!-- note -->`)
- HTML inside a list item and inside a GFM table cell

And one case that a valid `<!-- motion: reveal=fade -->` before a `##` heading renders. Write these before the move, so
they guard it. Of the other `AGENTS.md` rules, only "no UI framework" (section 3) is in scope; style-library ban,
Prettier-on-Markdown and the skill-directory rule are deferred by the user.

### 9. Documentation

- `AGENTS.md`: a short "Architecture" section naming the zones and stating that the rules live in `eslint.config.mjs`
  and `tests/architecture/`. It also states the preference: when a rule can be expressed as a deterministic check (lint
  rule, test, build failure), encode it as one instead of relying on written guidance or review; agentic and LLM reviews
  cover what a check cannot.
- `talks/example/talk.md` (required by `AGENTS.md`):
  - the layout description and paths (lines 19, 20, 117, 129)
  - the imports paragraph (lines 157-161): cross-directory imports use the `#build/*`, `#browser/*`, `#talks/*` subpath
    imports, still with `.ts`, and `../` is a lint error
  - the reports paragraph (lines 174-175): `reports/` also holds the coverage report
- `README.md`: only if it names old paths.

## Review decisions

Peer review by Codex and Antigravity, 2026-12-11.

| Improvement | Source | Decision |
| -- | -- | -- |
| Zone lint fixtures: one fixture per zone that must fail lint and one allowed import that must pass, run by a Vitest test through the ESLint API, so a later flat-config block silently replacing an earlier one's options cannot leave lint green while enforcing nothing | Codex, Antigravity | Deferred by the user |
| Migration checklist of every old-path string (stylesheet URL in `page-shell.ts`, dev-server URL assertion, palette-test CSS reads, the five theme `@import`s, example-talk lines) | Codex | Belongs in the implementation plan, not the spec |
| Update the example talk's imports paragraph (lines 157-161) and reports paragraph (lines 174-175) too | Antigravity | Accepted; section 9 |
| Disjoint zone blocks, each with its full pattern list from shared arrays | Antigravity | Accepted; section 3 |

Issues both reviewers raised, folded into the design: `reports/` ignored by lint (section 6); Node globals through
`no-restricted-globals` (section 3); complete package lists through `patterns` (section 3); overlapping zone globs
(section 3); per-tool alias acceptance check (section 2). Single-reviewer issues folded in: zone bypasses through
`/../`, root-relative paths and dynamic `import()` (Codex, section 3); `import-x/order` `internal` group (Antigravity,
left to the builder); Playwright plugin ESLint 10 support and helper scoping (Antigravity, section 7); knip resolution
(Antigravity, section 2).

Open questions from the review, answered by the user:

- **Talks are isolated.** A talk never imports from another talk; shared code moves to `src/browser/`. Enforced by
  `#talks/*` and `PARENT` in the `talks/**` zone.
- **Talks stay flat.** No subdirectories inside `talks/<slug>/`; a talk that outgrows the 8-module cap moves code into
  `src/browser/`.
- **Build layering is acyclic, not strict.** Any downward import is allowed: `site` may import `highlight` directly.
  Only upward imports are banned, as in the section 3 table.

## Left to the builder

- Order of moves and commits (vertical: one zone at a time, each leaving lint, tests, build and e2e green).
- How to split the 6 long functions.
- Whether `tests/` mirrors the new layout (`tests/build/markdown/...`) or stays grouped as today. Default: mirror.
- `import-x/order` `pathGroups` for the new aliases so they sort as internal. The current `groups` list has no
  `internal` entry; add it, or the path groups have nowhere to sort to.
- Exact Vitest coverage config.
