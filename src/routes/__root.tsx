import { type ReactNode, useEffect } from 'react'
import { HeadContent, Scripts, createRootRoute } from '@tanstack/react-router'
import appCss from '../styles.css?url'

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: 'Returnal tools' },
      {
        name: 'description',
        content: 'Fan-made tools for Returnal on PC: a save editor, the story layouts and the Tower of Sisyphus layouts.',
      },
      { name: 'theme-color', content: '#0d383b' },
    ],
    links: [
      { rel: 'stylesheet', href: appCss },
      { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
      { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossOrigin: 'anonymous' },
    ],
  }),
  shellComponent: RootDocument,
})

// The web fonts' stylesheet is added once the page runs, not in the prerendered head: there it
// blocks the first paint until Google answers. Until it arrives the system fonts show.
const FONTS = 'https://fonts.googleapis.com/css2?family=Chakra+Petch:wght@500;600;700&family=Inter:wght@400;500;600;700&display=swap'

function RootDocument({ children }: { children: ReactNode }) {
  useEffect(() => {
    if (document.querySelector(`link[href="${FONTS}"]`)) return
    const link = document.createElement('link')
    link.rel = 'stylesheet'
    link.href = FONTS
    document.head.append(link)
  }, [])
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  )
}
