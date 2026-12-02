#!/bin/sh
set -eu

if [ ! -f package.json ]; then
  echo 'scripts/lint.sh runs from the repository root: npm run lint, or npm run lint:fix' >&2
  exit 1
fi

fix=
if [ "${1-}" = '--fix' ]; then
  fix=1
  shift
fi

if [ "$#" -eq 0 ]; then
  set -- .
fi

npm run typecheck

# habit-hooks coaches on the same findings eslint reports, and its output is the better repair
# signal, so eslint's own report is held back and printed after it. The explicit exit 1 is what
# keeps a coached failure from passing the gate: `eslint || habits` exits 0 whenever habit-hooks
# exits 0. The raw output is printed unconditionally because habits:changed is scoped to
# git-changed files, so it can have nothing to say about the file that just failed.
if [ -n "$fix" ]; then
  npx prettier --write --list-different "$@"
  eslint_output=$(npx eslint --fix "$@" 2>&1) || eslint_failed=1
else
  npx prettier --check "$@"
  eslint_output=$(npx eslint "$@" 2>&1) || eslint_failed=1
fi

if [ -n "${eslint_failed-}" ]; then
  npm run habits:changed || true
  printf '%s\n' "$eslint_output"
  exit 1
fi

printf '%s\n' "$eslint_output"
