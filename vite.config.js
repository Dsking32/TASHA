import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    // Installable app: home-screen icon, full-screen launch, and tickets that
    // still open with no signal at the motor park.
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon-180x180.png'],
      manifest: {
        id: '/',
        name: 'TASHA: intercity bus tickets',
        short_name: 'TASHA',
        description: 'Book intercity bus seats across Nigeria, pay online and keep your ticket on your phone.',
        lang: 'en-NG',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        theme_color: '#0A1F3C',
        background_color: '#ffffff',
        categories: ['travel', 'navigation'],
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        shortcuts: [
          { name: 'Book a trip', url: '/#search', icons: [{ src: 'pwa-192x192.png', sizes: '192x192' }] },
          { name: 'Find my booking', url: '/manage-booking', icons: [{ src: 'pwa-192x192.png', sizes: '192x192' }] },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        // Staff load the admin bundle when they open /admin; passengers never need it.
        globIgnores: ['**/AdminApp-*.js'],
        navigateFallback: '/index.html',
        // Pre-built SEO pages, the sitemap and robots.txt are real files: let the network serve them.
        navigateFallbackDenylist: [/^\/routes(\/|$)/, /\.xml$/, /\.txt$/],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.(googleapis|gstatic)\.com\//,
            handler: 'CacheFirst',
            options: {
              cacheName: 'tasha-fonts',
              expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            urlPattern: /^https:\/\/images\.unsplash\.com\//,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'tasha-photos',
              expiration: { maxEntries: 60, maxAgeSeconds: 60 * 60 * 24 * 30 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            // A booking and its tickets: fresh when online, last copy when not.
            // Cleared on log out (see AuthContext).
            urlPattern: /\/api\/v1\/trips\/bookings\/\d+(\/tickets)?$/,
            method: 'GET',
            handler: 'NetworkFirst',
            options: {
              cacheName: 'tasha-tickets',
              networkTimeoutSeconds: 5,
              expiration: { maxEntries: 40, maxAgeSeconds: 60 * 60 * 24 * 30 },
              cacheableResponse: { statuses: [200] },
            },
          },
        ],
      },
    }),
  ],
  server: {
    host: true,
  },
})
