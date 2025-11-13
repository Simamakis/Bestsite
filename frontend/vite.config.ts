import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

// В начало vite.config.ts
import { webcrypto } from 'crypto';
if (!globalThis.crypto) {
  globalThis.crypto = webcrypto as any;
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
      'types': path.resolve(__dirname, 'src/types'),
      three: 'three',
    }
  },
  server: {
    port: 5173,
    strictPort: true,
    host: true,
    open: true,
    hmr: {
      port: 5173,
      host: 'localhost'
    },
    headers: {
      'Content-Security-Policy': process.env.NODE_ENV === 'development' 
        ? "default-src 'self' 'unsafe-inline' 'unsafe-eval' data: blob:; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self' ws://localhost:5173 http://localhost:3002;"
        : `
          default-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdnjs.cloudflare.com https://*.tile.openstreetmap.org https://*.basemaps.cartocdn.com https://unpkg.com https://api.openrouteservice.org http://localhost:3002 https://*.yandex.ru https://*.yandex.net https://api.routing.yandex.net;
          img-src 'self' https://via.placeholder.com data: https://*.tile.openstreetmap.org https://*.basemaps.cartocdn.com https://unpkg.com https://upload.wikimedia.org https://*.wikimedia.org https://*.yandex.ru https://*.yandex.net;
          font-src 'self' https://cdnjs.cloudflare.com https://fonts.gstatic.com data:;
          style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://cdnjs.cloudflare.com https://unpkg.com;
          style-src-elem 'self' 'unsafe-inline' https://fonts.googleapis.com https://cdnjs.cloudflare.com https://unpkg.com;
          script-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdnjs.cloudflare.com https://unpkg.com https://api-maps.yandex.ru;
          script-src-elem 'self' 'unsafe-inline' 'unsafe-eval' https://cdnjs.cloudflare.com https://unpkg.com https://api-maps.yandex.ru;
          connect-src 'self' http://localhost:3002 http://127.0.0.1:3002 ws://localhost:5173 https://*.tile.openstreetmap.org https://*.basemaps.cartocdn.com https://api.openrouteservice.org https://*.yandex.ru https://*.yandex.net https://api-maps.yandex.ru https://taxi-routeinfo.taxi.yandex.net https://api-maps.yandex.ru/services/route/v2/masstransit/stations https://api.routing.yandex.net https://router.project-osrm.org;
          worker-src 'self' blob:;
        `.replace(/\s+/g, ' ').trim()
    },
    proxy: {
      '/api': {
        target: 'http://localhost:3002',
        changeOrigin: true,
        secure: false,
        rewrite: function (path) { return path.replace(/^\/api/, '/api'); },
      },
      '/ors': {
        target: 'https://api.openrouteservice.org',
        changeOrigin: true,
        secure: true,
        rewrite: function (path) { return path.replace(/^\/ors/, ''); },
        configure: (proxy, _options) => {
          proxy.on('error', (err, _req, _res) => {
            console.log('proxy error', err);
          });
          proxy.on('proxyReq', (proxyReq, req, _res) => {
            console.log('Sending Request to the Target:', req.method, req.url);
          });
          proxy.on('proxyRes', (proxyRes, req, _res) => {
            console.log('Received Response from the Target:', proxyRes.statusCode, req.url);
          });
        },
      },
    }
  },
  base: './',
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: (id) => {
          // Критически важные чанки - только самое необходимое
          if (id.includes('node_modules/react') || id.includes('node_modules/react-dom')) {
            return 'react-core';
          }
          // React Router отдельно
          if (id.includes('node_modules/react-router')) {
            return 'react-router';
          }
          // Тяжелые библиотеки карт - отдельно
          if (id.includes('node_modules/maplibre-gl')) {
            return 'maplibre-gl';
          }
          if (id.includes('node_modules/leaflet')) {
            return 'leaflet';
          }
          // UI библиотеки отдельно
          if (id.includes('node_modules/@radix-ui') || id.includes('node_modules/@mui')) {
            return 'ui-libs';
          }
          // Styled components отдельно
          if (id.includes('node_modules/styled-components')) {
            return 'styled-components';
          }
          // Date-fns отдельно
          if (id.includes('node_modules/date-fns')) {
            return 'date-fns';
          }
          // Lucide icons отдельно
          if (id.includes('node_modules/lucide-react')) {
            return 'icons';
          }
          // Все остальное в один чанк
          if (id.includes('node_modules')) {
            return 'vendor';
          }
        },
        // Оптимизация имен файлов
        chunkFileNames: 'assets/js/[name]-[hash].js',
        entryFileNames: 'assets/js/[name]-[hash].js',
        assetFileNames: 'assets/[ext]/[name]-[hash].[ext]',
      }
    },
    chunkSizeWarningLimit: 500, // Уменьшаем лимит для лучшей оптимизации
    minify: 'esbuild',
    target: 'esnext',
    cssCodeSplit: true, // Включаем разделение CSS для оптимизации
    reportCompressedSize: true, // Включаем отчёт о размере для анализа
    // Оптимизация для production
    terserOptions: {
      compress: {
        drop_console: true, // Удаляем console.log в production
        drop_debugger: true,
      },
    },
  },
  optimizeDeps: {
    include: [
      'react',
      'react-dom',
      'react-router-dom',
      'axios',
    ],
    exclude: [
      'maplibre-gl', // Исключаем тяжёлые библиотеки из pre-bundling
      'leaflet', // Загружаем по требованию
      'leaflet.markercluster',
    ],
    // Оптимизация для быстрой загрузки
    esbuildOptions: {
      target: 'esnext',
    },
  },
  esbuild: {
    // Оптимизации для dev режима
    target: 'esnext',
    format: 'esm',
    // Отключаем строгие проверки в dev режиме
    legalComments: 'none',
  },
  define: {
    // Отключаем dev режим в production
    __DEV__: JSON.stringify(process.env.NODE_ENV === 'development'),
  },
})