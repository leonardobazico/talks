import { defineConfig } from 'vite'

import { talksPlugin } from './src/build/talks-plugin'

export default defineConfig({
  plugins: [talksPlugin()],
})
