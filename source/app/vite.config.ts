import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'
export default defineConfig({
  plugins: [react()], base: './',
  build: { outDir: 'dist', assetsDir: 'assets', chunkSizeWarningLimit: 2000, rollupOptions: { input: { main: resolve(__dirname, 'index.html'), edu: resolve(__dirname, 'edu.html'), journal: resolve(__dirname, 'journal.html'), news: resolve(__dirname, 'news.html') } } }
})
