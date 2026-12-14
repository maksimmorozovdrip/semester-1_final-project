import js from '@eslint/js'
import { defineConfig } from 'eslint/config'
import globals from 'globals'
import tseslint from 'typescript-eslint'

export default defineConfig([
  // Пропускаем зависимости, сборку, кэш и рабочие данные.
  {
    ignores: ['**/node_modules/**', '**/dist/**', '**/.runtime/**', '**/.cache/**'],
  },

  // Подключаем правила для JavaScript и TypeScript.
  { files: ['**/*.{js,mjs,cjs,ts}'], extends: [js.configs.recommended] },
  { files: ['**/*.ts'], extends: [tseslint.configs.recommended] },

  // Разделяем глобальные переменные браузера и Node.js.
  { files: ['src/**/*.ts'], languageOptions: { globals: globals.browser } },
  {
    files: ['server/**/*.{js,mjs,cjs,ts}', '*.config.{js,mjs,ts}'],
    languageOptions: { globals: globals.node },
  },
])
