import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon*.png', 'pwa-*.png'],
      manifest: {
        name: 'ROI Calculator — Clinica Plina',
        short_name: 'ROI Clinici',
        description: 'Calculator ROI pentru clinici stomatologice',
        theme_color: '#0f0f13',
        background_color: '#0f0f13',
        display: 'standalone',
        orientation: 'portrait',
        scope: '/',
        start_url: '/',
        icons: [
          { src: 'pwa-96.png',  sizes: '96x96',   type: 'image/png' },
          { src: 'pwa-192.png', sizes: '192x192',  type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512',  type: 'image/png', purpose: 'any maskable' }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg}']
      }
    })
  ]
})
