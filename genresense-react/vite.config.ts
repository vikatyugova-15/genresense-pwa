import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({

  base: '/genresense-pwa/', 
  
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.ico', 'pwa-192x192.png', 'pwa-512x512.png'],
      manifest: {
        name: 'GenreSense',
        short_name: 'GenreSense',
        description: 'Определение жанра текста по лексическим маркерам',
        theme_color: '#1A3B6B',
        background_color: '#f8f8f8',
        display: 'standalone',
        start_url: '/genresense-pwa/', 
        icons: [
          {
            src: 'pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable'
          }
        ]
      }
    })
  ],
  server: {
    port: 3001, // Освобождаем 3000 для HTTPS прокси
    host: '0.0.0.0',
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
      '/s3': {
        target: 'http://127.0.0.1:9000',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/s3/, ''),
      }
    }
  },
  build: {
    // Гарантируем минимальное количество чанков (1 JS, 1 CSS)
    rollupOptions: {
      output: {
        manualChunks: undefined,
      },
    },
  }
});