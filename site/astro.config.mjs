// @ts-check
import { defineConfig } from 'astro/config'
import react from '@astrojs/react'
import sitemap from '@astrojs/sitemap'
import { AstroPWAIntegration as AstroPWA } from '@vite-pwa/astro'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  site: 'https://oriz.in',
  base: '/apps/qr/',
  trailingSlash: 'always',
  output: 'static',
  integrations: [
    react(),
    sitemap(),
    AstroPWA({
      registerType: 'autoUpdate',
      scope: '/apps/qr/',
      injectRegister: 'auto',
      includeManifestIcons: false,
      manifest: {
        name: 'oriz QR',
        short_name: 'QR',
        id: '/apps/qr/',
        start_url: '/apps/qr/',
        scope: '/apps/qr/',
        display: 'standalone',
        orientation: 'any',
        background_color: '#ffffff',
        theme_color: '#ffffff',
        description: 'Generate & scan QR codes on-device. Optional AI auto-fill sends your prompt to external AI providers.',
        categories: ['tools'],
        lang: 'en',
        dir: 'ltr',
        icons: [
          { src: '/apps/qr/icons/icon.svg', type: 'image/svg+xml', sizes: 'any', purpose: 'any' },
          { src: '/apps/qr/icons/icon-192.png', type: 'image/png', sizes: '192x192', purpose: 'any' },
          { src: '/apps/qr/icons/icon-256.png', type: 'image/png', sizes: '256x256', purpose: 'any' },
          { src: '/apps/qr/icons/icon-384.png', type: 'image/png', sizes: '384x384', purpose: 'any' },
          { src: '/apps/qr/icons/icon-512.png', type: 'image/png', sizes: '512x512', purpose: 'any' },
          { src: '/apps/qr/icons/icon-maskable-512.png', type: 'image/png', sizes: '512x512', purpose: 'maskable' },
        ],
        screenshots: [
          { src: '/apps/qr/screenshots/desktop.png', sizes: '1280x800', type: 'image/png', form_factor: 'wide', label: 'QR studio on desktop' },
          { src: '/apps/qr/screenshots/mobile.png', sizes: '390x844', type: 'image/png', form_factor: 'narrow', label: 'QR studio on mobile' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2}', 'THIRD_PARTY_NOTICES.txt'],
        navigateFallback: '/apps/qr/',
        navigateFallbackAllowlist: [/^\/apps\/qr\//],
        navigateFallbackDenylist: [/^\/apps\/qr\/(?:api|\.well-known)(?:[/?]|$)/, /^\/apps\/qr\/THIRD_PARTY_NOTICES\.txt(?:[?]|$)/],
      },
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
})
