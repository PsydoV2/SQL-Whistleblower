import { defineConfig, type HtmlTagDescriptor, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

const TITLE = 'SQL-Whistleblower'
const DESCRIPTION = 'Solve crimes with real SQL, right in your browser.'

/**
 * Adds the link preview tags. Most platforms need an absolute image URL, so
 * set SITE_URL (e.g. https://example.com) when building for production.
 */
function socialMeta(): Plugin {
  let base = '/'
  return {
    name: 'social-meta',
    configResolved(config) {
      base = config.base
    },
    transformIndexHtml: {
      order: 'post',
      handler() {
        const siteUrl = (process.env.SITE_URL ?? '').replace(/\/+$/, '')
        const og: Record<string, string> = {
          'og:type': 'website',
          'og:title': TITLE,
          'og:description': DESCRIPTION,
          'og:image': `${siteUrl}${base}og-image.png`,
          'og:image:width': '1200',
          'og:image:height': '630',
          'og:image:alt': 'SQL-Whistleblower logo above a SQL console',
        }
        if (siteUrl) og['og:url'] = `${siteUrl}${base}`
        const tags: HtmlTagDescriptor[] = Object.entries(og).map(
          ([property, content]) => ({
            tag: 'meta',
            attrs: { property, content },
            injectTo: 'head',
          }),
        )
        tags.push({
          tag: 'meta',
          attrs: { name: 'twitter:card', content: 'summary_large_image' },
          injectTo: 'head',
        })
        return tags
      },
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), socialMeta()],
})
