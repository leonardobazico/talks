import { expect, test } from 'vitest'

import { isTalkPageChange } from '../../src/build/talk-reload.ts'

const talksRoot = '/repo/talks'
const noSources = new Set<string>()

test('a talk.md edit reloads', () => {
  expect(isTalkPageChange('change', '/repo/talks/example/talk.md', talksRoot, noSources)).toBe(true)
})

test('a theme.css edit is left to css hot reload', () => {
  expect(isTalkPageChange('change', '/repo/talks/example/theme.css', talksRoot, noSources)).toBe(false)
})

test('adding or removing a file in a talk folder reloads', () => {
  expect(isTalkPageChange('add', '/repo/talks/example/main.ts', talksRoot, noSources)).toBe(true)
  expect(isTalkPageChange('unlink', '/repo/talks/example/theme.css', talksRoot, noSources)).toBe(true)
})

test('markdown outside the talks folder does not reload', () => {
  expect(isTalkPageChange('change', '/repo/dotfiles/dotfiles-talk.md', talksRoot, noSources)).toBe(false)
  expect(isTalkPageChange('change', '/repo/talks-old/example/talk.md', talksRoot, noSources)).toBe(false)
})

test('editing a symlinked talk source reloads', () => {
  const sourceFiles = new Set(['/repo/dotfiles/dotfiles-talk.md'])
  expect(isTalkPageChange('change', '/repo/dotfiles/dotfiles-talk.md', talksRoot, sourceFiles)).toBe(true)
})

test('a symlinked talk source going missing waits for it to come back', () => {
  const sourceFiles = new Set(['/repo/dotfiles/dotfiles-talk.md'])
  expect(isTalkPageChange('unlink', '/repo/dotfiles/dotfiles-talk.md', talksRoot, sourceFiles)).toBe(false)
  expect(isTalkPageChange('add', '/repo/dotfiles/dotfiles-talk.md', talksRoot, sourceFiles)).toBe(true)
})
