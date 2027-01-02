import { defineConfig } from 'vite'
import tsconfigPaths from 'vite-tsconfig-paths'
import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import viteReact from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { finishSite } from './vite.finish'

// GitHub Pages without a custom domain serves this repo under /returnal-tools/.
// deploy.yml sets BASE_PATH for that; remove it there once a cname is added.
const base = process.env.BASE_PATH || '/'

export default defineConfig({
  base,
  plugins: [
    tsconfigPaths({ projects: ['./tsconfig.json'] }),
    tailwindcss(),
    tanstackStart({
      prerender: {
        enabled: true,
        crawlLinks: true,
      },
      pages: ['/', '/save-editor/', '/story-layouts/', '/story-layouts/map/', '/tower-layouts/', '/tower-layouts/map/', '/session-cost/', '/404/'].map((path) => ({ path })),
    }),
    viteReact(),
    finishSite(base),
  ],
})
