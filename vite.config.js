import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// GitHub Pages serves this from a sub-path, not a domain root, so the built
// asset URLs have to carry it or the page loads and asks for /assets/… at the
// root and renders nothing. Dev keeps the root; only the build is prefixed.
// Moving to a host that serves from the root means setting this to '/'.
const BASE = '/ocean-atlas/';

export default defineConfig(({ command, isPreview }) => ({
  base: command === 'build' || isPreview ? BASE : '/',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'icon-ocean.svg'],
      manifest: {
        name: 'OceanAtlas',
        short_name: 'OceanAtlas',
        description: 'Interactive 3D globe with live ocean data — ships, cables, pipelines, marine life.',
        theme_color: '#020c1b',
        background_color: '#020c1b',
        display: 'standalone',
        orientation: 'any',
        scope: BASE,
        start_url: BASE,
        icons: [
          {
            src: 'icon-ocean.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any',
          },
          {
            src: 'icon-ocean.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'maskable',
          },
          {
            src: 'favicon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
          },
        ],
      },
      workbox: {
        // Precache all build assets
        globPatterns: ['**/*.{js,css,html,svg,png,jpg,woff2}'],
        // Don't cache large source map files
        globIgnores: ['**/*.map'],
        runtimeCaching: [
          // Globe textures — CacheFirst, long TTL (they never change)
          {
            urlPattern: /^https:\/\/unpkg\.com\/three-globe\//i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'globe-textures',
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 90, // 90 days
              },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          // Overpass API (pipelines/cables from OSM) — NetworkFirst, long fallback
          {
            urlPattern: /^https:\/\/overpass-api\.de\//i,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'overpass-cache',
              networkTimeoutSeconds: 30,
              expiration: {
                maxEntries: 20,
                maxAgeSeconds: 60 * 60 * 24 * 7, // 7 days
              },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          // Wikipedia API — NetworkFirst, 24h fallback
          {
            urlPattern: /^https:\/\/en\.wikipedia\.org\/api\//i,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'wikipedia-cache',
              networkTimeoutSeconds: 8,
              expiration: {
                maxEntries: 50,
                maxAgeSeconds: 60 * 60 * 24, // 24 hours
              },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          // GDELT news API — NetworkFirst, 1h fallback
          {
            urlPattern: /^https:\/\/api\.gdeltproject\.org\//i,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'gdelt-cache',
              // GDELT answers in 9-15s on a good day. At the old 8s the worker
              // always gave up first and fell back to an empty cache, so every
              // news request failed outright: the tab could never fill.
              networkTimeoutSeconds: 25,
              expiration: {
                maxEntries: 30,
                maxAgeSeconds: 60 * 60, // 1 hour
              },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          // OBIS marine life API — NetworkFirst, 24h fallback
          {
            urlPattern: /^https:\/\/api\.obis\.org\//i,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'obis-cache',
              networkTimeoutSeconds: 10,
              expiration: {
                maxEntries: 20,
                maxAgeSeconds: 60 * 60 * 24,
              },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          // TeleGeography submarine cable data — CacheFirst, 30 days
          {
            urlPattern: /^https:\/\/raw\.githubusercontent\.com\/JesseCallahanBryant\/undersea-cables\//i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'cables-cache',
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 30,
              },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          // Open-Meteo Marine API (weather) — NetworkFirst, 1h fallback
          {
            urlPattern: /^https:\/\/marine-api\.open-meteo\.com\//i,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'weather-cache',
              networkTimeoutSeconds: 10,
              expiration: {
                maxEntries: 20,
                maxAgeSeconds: 60 * 60, // 1 hour
              },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          // TeleGeography API endpoint — CacheFirst, 7 days
          {
            urlPattern: /^https:\/\/(?:.*\.)?telegeography\.com\//i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'telegeography-cache',
              expiration: {
                maxEntries: 50,
                maxAgeSeconds: 60 * 60 * 24 * 7,
              },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
      devOptions: {
        enabled: true,
        type: 'module',
      },
    }),
  ],
  build: {
    rollupOptions: {
      output: {
        // three.js and globe.gl are most of the bundle and change only when the
        // dependency does. Splitting them off the app code means a visitor who
        // comes back after a content change re-downloads kilobytes, not 2 MB.
        // This does not shrink the first visit: the globe is the page, so there
        // is nothing here worth deferring.
        // Rolldown, Vite 8's bundler, takes only the function form here.
        manualChunks(id) {
          if (/node_modules[\\/](three|globe\.gl|three-globe)[\\/]/.test(id)) {
            return 'globe';
          }
        },
      },
    },
    // The globe chunk is legitimately large; warning on it every build is noise.
    chunkSizeWarningLimit: 1900,
  },
  server: {
    port: 5174,
  },
}))
