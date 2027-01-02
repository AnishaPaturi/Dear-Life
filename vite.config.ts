import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

export default defineConfig(() => {
  const enableDevSW = process.env.VITE_ENABLE_SW_DEV === 'true';

  return {
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'prompt',
        injectRegister: 'auto',
        includeAssets: [
          'icon.svg',
          'apple-touch-icon.png',
          'pwa-192x192.png',
          'pwa-512x512.png',
          'pwa-maskable-512x512.png',
        ],
        manifest: {
          id: '/',
          name: 'Dear, Life — My Little Life Journal',
          short_name: 'Dear, Life',
          description:
            'Your warm, interactive digital life planner and personal journal with a living landscape, habit garden, wellness trackers, bookshelf, focus tree, and cloud sync.',
          theme_color: '#F9DFE9',
          background_color: '#FFF4F8',
          display: 'standalone',
          orientation: 'portrait-primary',
          start_url: '/',
          scope: '/',
          categories: ['productivity', 'lifestyle', 'health'],
          icons: [
            {
              src: '/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
          shortcuts: [
            {
              name: 'Today Dashboard',
              short_name: 'Today',
              url: '/?view=today',
              icons: [{src: '/pwa-192x192.png', sizes: '192x192'}],
            },
            {
              name: 'Write Journal',
              short_name: 'Journal',
              url: '/?view=journal',
              icons: [{src: '/pwa-192x192.png', sizes: '192x192'}],
            },
            {
              name: 'Focus Timer',
              short_name: 'Focus',
              url: '/?view=focus',
              icons: [{src: '/pwa-192x192.png', sizes: '192x192'}],
            },
            {
              name: 'Habit Garden',
              short_name: 'Habits',
              url: '/?view=habits',
              icons: [{src: '/pwa-192x192.png', sizes: '192x192'}],
            },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,png,svg,webp,woff,woff2}'],
          globIgnores: ['**/node_modules/**/*', 'sw.js', 'workbox-*.js'],
          navigateFallback: '/index.html',
          navigateFallbackDenylist: [/^\/api\//, /^\/rest\//, /^\/auth\//, /^\/storage\//],
          cleanupOutdatedCaches: true,
          clientsClaim: true,
          skipWaiting: false,
          runtimeCaching: [
            // Never cache Supabase auth, REST, storage, or RPC responses
            {
              urlPattern: ({url}) =>
                url.hostname.endsWith('.supabase.co') ||
                url.pathname.startsWith('/api/') ||
                url.pathname.startsWith('/auth/'),
              handler: 'NetworkOnly',
            },
            // Cache Google Fonts stylesheets & font files
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'StaleWhileRevalidate',
              options: {
                cacheName: 'google-fonts-styles',
                expiration: {maxEntries: 10, maxAgeSeconds: 60 * 60 * 24 * 30},
                cacheableResponse: {statuses: [0, 200]},
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-files',
                expiration: {maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 365},
                cacheableResponse: {statuses: [0, 200]},
              },
            },
          ],
        },
        // Disabled in dev by default so Vite dev modules are never cached or stale.
        // Opt in explicitly via VITE_ENABLE_SW_DEV=true when testing SW behavior locally.
        devOptions: {
          enabled: enableDevSW,
          type: 'module',
        },
      }),
      // Copies src/assets into dist/ so root-relative URLs still resolve in production builds.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) return;
          const distDir = path.resolve(import.meta.dirname, 'dist');
          const srcAssets = path.resolve(import.meta.dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react', '@supabase/supabase-js'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
