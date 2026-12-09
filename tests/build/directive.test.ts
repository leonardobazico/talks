import { expect, test } from 'vitest'

import { parseDirective, TalkError } from '../../src/build/directive.ts'

test('parses reveal and parallax', () => {
  expect(parseDirective('<!-- motion: reveal=fade parallax=0.2 -->', 'a.md:3')).toEqual({
    reveal: 'fade',
    parallax: 0.2,
  })
})

test('returns undefined for a non-directive comment', () => {
  expect(parseDirective('<!-- note -->', 'a.md:3')).toBeUndefined()
})

test('rejects unknown keys with location', () => {
  expect(() => parseDirective('<!-- motion: spin=1 -->', 'a.md:3')).toThrow(/^a\.md:3 .*spin/)
})

test('rejects an unknown reveal value', () => {
  expect(() => parseDirective('<!-- motion: reveal=bounce -->', 'a.md:3')).toThrow(/^a\.md:3 .*bounce/)
})

test('rejects non-numeric parallax', () => {
  expect(() => parseDirective('<!-- motion: parallax=fast -->', 'a.md:3')).toThrow(TalkError)
})

test('rejects a value with an extra equals sign', () => {
  expect(() => parseDirective('<!-- motion: reveal=fade=extra -->', 'a.md:3')).toThrow(/^a\.md:3 .*fade=extra/)
})

test('rejects an empty directive', () => {
  expect(() => parseDirective('<!-- motion: -->', 'a.md:3')).toThrow(/^a\.md:3 .*empty/)
})

test('accepts parallax of zero', () => {
  expect(parseDirective('<!-- motion: parallax=0 -->', 'a.md:3')).toEqual({ parallax: 0 })
})

test('rejects parallax outside 0 to 1', () => {
  expect(() => parseDirective('<!-- motion: parallax=1.5 -->', 'a.md:3')).toThrow(/^a\.md:3 .*between 0 and 1/)
  expect(() => parseDirective('<!-- motion: parallax=-0.2 -->', 'a.md:3')).toThrow(/^a\.md:3 .*between 0 and 1/)
})
