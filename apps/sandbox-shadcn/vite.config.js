import { fileURLToPath } from 'node:url'
import { svelte } from '@sveltejs/vite-plugin-svelte'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

const local = (path) => fileURLToPath(new URL(path, import.meta.url))

export default defineConfig({
  plugins: [tailwindcss(), react(), vue(), svelte({ configFile: false })],
  resolve: { alias: { '@': local('./src') } },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: { input: { react: local('./index.html'), vue: local('./vue.html'), svelte: local('./svelte.html') } },
  },
})
