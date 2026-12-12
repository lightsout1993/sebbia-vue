import { defineConfig } from '@standard-config/oxlint'

export default defineConfig({
  plugins: ['vue'],
  categories: { correctness: 'error', suspicious: 'error' },
  options: { reportUnusedDisableDirectives: 'error', typeAware: true },
  rules: {
    'import/no-unassigned-import': ['error', { allow: ['**/*.css'] }],
    'no-restricted-imports': [
      'error',
      {
        patterns: [
          {
            group: [
              '@/pages/*/**',
              '@/widgets/*/**',
              '@/features/*/**',
              '@/entities/*/**',
              '!@/entities/*/@x',
              '!@/entities/*/@x/**',
            ],
            message:
              'Импортируйте через публичный API слайса. Внутри слайса используйте относительный путь.',
          },
        ],
      },
    ],
    'no-console': 'error',
    'no-debugger': 'error',
    'typescript/no-explicit-any': 'error',
    'typescript/no-floating-promises': 'error',
    'typescript/no-misused-promises': 'error',
    'typescript/no-non-null-assertion': 'error',
    'vue/no-side-effects-in-computed-properties': 'error',
    'vue/no-async-in-computed-properties': 'error',
    'vitest/no-focused-tests': 'error',
  },
  ignorePatterns: [
    'dist',
    'coverage',
    'playwright-report',
    'test-results',
    'auto-imports.d.ts',
    'components.d.ts',
  ],
})
