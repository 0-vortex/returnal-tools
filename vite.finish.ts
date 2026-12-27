import { createHash } from 'node:crypto'
import { readFile, readdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { Plugin } from 'vite'
import { LISTED, SITE_ORIGIN } from './src/lib/site'

// The last step of a build, once every page is prerendered: each page's Content-Security-Policy, the 404 page where
// GitHub Pages looks for it, and the sitemap. GitHub Pages can't send headers, so the policy is a <meta> tag; that rules
// out frame-ancestors, which browsers only take from a header.
const OUT = 'dist/client'

/** What a page may load: its own files, and its typeface from Google. The router's inline scripts are let through one by
 * one, by their hash; no other inline script runs. */
function policy(scripts: string[]) {
  const hashes = scripts.map((text) => `'sha256-${createHash('sha256').update(text).digest('base64')}'`)
  return [
    "default-src 'none'",
    `script-src ${["'self'", ...hashes].join(' ')}`,
    "style-src 'self' https://fonts.googleapis.com",
    'font-src https://fonts.gstatic.com',
    "img-src 'self' data:",
    "connect-src 'self'",
    "base-uri 'none'",
    "form-action 'none'",
  ].join('; ')
}

/** The inline scripts of a page, as the browser reads them: a NUL in the file becomes U+FFFD. */
const inlineScripts = (html: string) =>
  [...html.matchAll(/<script(?![^>]*\ssrc=)[^>]*>([^]*?)<\/script>/g)].map(([, text]) => text.replaceAll('\0', '\uFFFD')).filter(Boolean)

/** Puts the policy first in the head: it only covers what comes after it. */
function guard(html: string) {
  if (!html.includes('<head>')) throw new Error('A prerendered page has no <head> to put its policy in')
  const tag = `<meta http-equiv="Content-Security-Policy" content="${policy(inlineScripts(html))}"/>`
  return html.replace('<head>', () => `<head>${tag}`)
}

/** The 404 page stands at any address, where the router would look for a page and find none: it goes without scripts. */
const withoutScripts = (html: string) =>
  html
    .replace(/<script[^>]*>[^]*?<\/script>/g, '')
    .replace(/<link rel="modulepreload"[^>]*>/g, '')
    .replace(/<link rel="preload" as="style"/g, '<link rel="stylesheet"')

export function finishSite(base: string): Plugin {
  return {
    name: 'finish-site',
    apply: 'build',
    enforce: 'post',
    buildApp: {
      order: 'post',
      async handler() {
        const pages = (await readdir(OUT, { recursive: true })).filter((f) => f.endsWith('.html'))
        const missing = await readFile(join(OUT, '404/index.html'), 'utf8')
        await writeFile(join(OUT, '404.html'), guard(withoutScripts(missing)))
        await Promise.all(
          pages.map(async (f) => {
            const file = join(OUT, f)
            await writeFile(file, guard(await readFile(file, 'utf8')))
          }),
        )
        const urls = LISTED.map((path) => `  <url><loc>${SITE_ORIGIN}${base}${path}</loc></url>`).join('\n')
        await writeFile(join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`)
        await writeFile(join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE_ORIGIN}${base}sitemap.xml\n`)
      },
    },
  }
}
