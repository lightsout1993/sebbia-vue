import { fileURLToPath } from 'node:url'
import ui from '@nuxt/ui/vite'
import vue from '@vitejs/plugin-vue'
import { configDefaults, defineConfig } from 'vitest/config'
import { theme } from './src/app/theme.ts'

export default defineConfig(({ command, isPreview }) => ({
  base: command === 'build' || isPreview ? '/sebbia-vue/' : '/',
  plugins: [vue(), ui({ ui: theme })],
  resolve: { alias: { '@': fileURLToPath(new URL('src', import.meta.url)) } },
  test: { environment: 'happy-dom', exclude: [...configDefaults.exclude, 'tests/e2e/**'] },
}))
