import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config'

// Genera el set de íconos de la PWA (Android, iOS/apple-touch, maskable) desde un solo SVG.
// Correr `npm run icons` cuando cambie el ícono fuente; la salida va a public/ y se commitea.
export default defineConfig({
  preset: minimal2023Preset,
  images: ['public/pwa-icon.svg'],
})
