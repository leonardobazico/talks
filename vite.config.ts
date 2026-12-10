import { defineConfig } from 'vitest/config'

import { talksPlugin } from './src/build/talks-plugin.ts'

export default defineConfig({
  base: '/talks/',
  plugins: [talksPlugin()],
  test: {
    reporters: [
      'default',
      ['junit', { outputFile: 'reports/unit.xml' }],
      ...(process.env.GITHUB_ACTIONS ? ['github-actions'] : []),
    ],
  },
})
