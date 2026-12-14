import { defineConfig } from 'vite'

// В dev и preview направляем запросы к API на один сервер Node.js.
const proxy = { '/api': 'http://127.0.0.1:3000' }
export default defineConfig({
  server: { proxy },
  preview: { proxy },

  // При сборке оставляем картинки и шрифт отдельными файлами.
  build: { assetsInlineLimit: 0 },
})
