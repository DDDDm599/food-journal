import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  base: '/food-journal/', // 要和 GitHub repo 名稱一致
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      // 店名圖示（png／svg）也放進離線快取
      workbox: { globPatterns: ['**/*.{js,css,html,png,svg,webp}'] },
      manifest: {
        name: '美食筆記',
        short_name: '美食筆記',
        display: 'standalone',
        background_color: '#F6F5F2',
        theme_color: '#C2410C',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
        ],
      },
    }),
  ],
})
