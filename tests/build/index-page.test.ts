import { expect, test } from 'vitest'

import { renderIndex } from '../../src/build/index-page.ts'

test('links each talk under the base path', () => {
  const html = renderIndex([{ slug: 'demo', title: 'Demo', description: 'D' }], '/slides/')
  expect(html).toContain('<a href="/slides/demo/">')
})
