/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icone.svg'],
      manifest: {
        name: 'Poupa',
        short_name: 'Poupa',
        description: 'Quanto posso gastar hoje?',
        lang: 'pt-PT',
        start_url: '/',
        display: 'standalone',
        background_color: '#FFF8F2',
        theme_color: '#241A17',
        icons: [
          { src: 'icone.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
        ],
      },
    }),
  ],
  test: { environment: 'node' },
})
