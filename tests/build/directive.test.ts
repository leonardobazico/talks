import { expect, test } from 'vitest'

import { parseDirective, TalkError } from '../../src/build/directive'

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
