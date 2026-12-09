import eslint from '@eslint/js'
import eslintConfigPrettier from 'eslint-config-prettier/flat'
import { flatConfigs as importFlatConfigs } from 'eslint-plugin-import-x'
import { configs as sonarjsConfigs } from 'eslint-plugin-sonarjs'
import { defineConfig } from 'eslint/config'
import { configs as tseslintConfigs } from 'typescript-eslint'

export default defineConfig(
  {
    ignores: [
      'node_modules/**',
      'dist/**',
      'test-results/**',
      'playwright-report/**',
      '.superpowers/**',
      '.agents/**',
      '.claude/**',
    ],
  },
  eslint.configs.recommended,
  sonarjsConfigs.recommended,
  ...tseslintConfigs.recommended,
  ...tseslintConfigs.stylistic,
  {
    files: ['**/*.{ts,mts,cts}'],
    languageOptions: {
      parserOptions: {
        projectService: true,
      },
    },
    rules: {
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      '@typescript-eslint/prefer-nullish-coalescing': 'error',
      '@typescript-eslint/prefer-optional-chain': 'error',
    },
  },
  {
    files: ['**/*.{js,mjs}'],
    ...tseslintConfigs.disableTypeChecked,
  },
  {
    extends: [importFlatConfigs.recommended, importFlatConfigs.typescript],
    rules: {
      'import-x/no-unresolved': 0,
      'import-x/extensions': ['error', 'ignorePackages', { checkTypeImports: true }],
      'import-x/order': [
        'error',
        {
          groups: ['type', 'external', 'builtin', 'parent', 'sibling', 'index'],
          'newlines-between': 'always',
        },
      ],
    },
  },
  eslintConfigPrettier,
)
