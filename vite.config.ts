import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    // PWA: instalable y usable offline. Sin backend, todo el estado vive en localStorage, así que
    // cachear la app shell alcanza para que abra en el mostrador aunque el wifi se caiga.
    VitePWA({
      registerType: 'autoUpdate',
      // Lee pwa-assets.config.ts: inyecta los íconos generados al manifest y los <link> al <head>.
      pwaAssets: { config: true, overrideManifestIcons: true },
      manifest: {
        name: 'QUIRAT — inventario',
        short_name: 'QUIRAT',
        description: 'Stock para dietéticas y herboristerías. El stock se deriva de los movimientos, no se guarda.',
        lang: 'es-AR',
        theme_color: '#0e7c94',
        background_color: '#f7f8fa',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        scope: '/',
      },
    }),
  ],
})
