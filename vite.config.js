import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Сайт публикуется на GitHub Pages как проектная страница:
// https://vape58.github.io/geoquiz/
export default defineConfig({
  plugins: [react()],
  base: '/geoquiz/',
  server: { port: 5173 },
})
