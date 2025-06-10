import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5173,
    host: true,
    open: true,
    headers: {
      'Content-Security-Policy': `
        default-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdnjs.cloudflare.com https://*.tile.openstreetmap.org https://*.basemaps.cartocdn.com https://unpkg.com https://api.openrouteservice.org;
        img-src 'self' https://via.placeholder.com data: https://*.tile.openstreetmap.org https://*.basemaps.cartocdn.com https://unpkg.com;
        font-src 'self' https://cdnjs.cloudflare.com https://fonts.gstatic.com data:;
        style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://cdnjs.cloudflare.com https://unpkg.com;
        style-src-elem 'self' 'unsafe-inline' https://fonts.googleapis.com https://cdnjs.cloudflare.com https://unpkg.com;
        script-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdnjs.cloudflare.com https://unpkg.com;
        script-src-elem 'self' 'unsafe-inline' 'unsafe-eval' https://cdnjs.cloudflare.com https://unpkg.com;
        connect-src 'self' https://*.tile.openstreetmap.org https://*.basemaps.cartocdn.com https://api.openrouteservice.org;
        worker-src 'self' blob:;
      `.replace(/\s+/g, ' ').trim()
    }
  },
  base: './',
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: true,
  },
  optimizeDeps: {
    include: ['leaflet', 'leaflet.markercluster'],
  },
})
