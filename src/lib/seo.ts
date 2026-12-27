import { SITE_NAME, SITE_ORIGIN } from './site'

type Page = {
  /** The page's address below the site's, with its closing slash. */
  path: string
  title: string
  description: string
  /** The 1200x630 picture a shared link shows, and what is on it. */
  card: string
  cardAlt: string
  /** The page search engines should list instead of this one. */
  canonical?: string
}

/** A page's title, description and what Discord and others show when its link is shared. */
export function seo({ path, title, description, card, cardAlt, canonical = path }: Page) {
  const at = (p: string) => `${SITE_ORIGIN}${import.meta.env.BASE_URL}${p}`
  return {
    meta: [
      { title },
      { name: 'description', content: description },
      { property: 'og:type', content: 'website' },
      { property: 'og:site_name', content: SITE_NAME },
      { property: 'og:title', content: title },
      { property: 'og:description', content: description },
      { property: 'og:url', content: at(path) },
      // the picture's address already starts at the site's root
      { property: 'og:image', content: `${SITE_ORIGIN}${card}` },
      { property: 'og:image:type', content: 'image/jpeg' },
      { property: 'og:image:width', content: '1200' },
      { property: 'og:image:height', content: '630' },
      { property: 'og:image:alt', content: cardAlt },
      { name: 'twitter:card', content: 'summary_large_image' },
    ],
    links: [{ rel: 'canonical', href: at(canonical) }],
  }
}
