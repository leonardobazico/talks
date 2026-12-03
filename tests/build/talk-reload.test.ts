import { expect, test } from 'vitest'

import { isTalkPageChange } from '../../src/build/talk-reload'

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
