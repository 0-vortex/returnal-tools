import { type ReactNode, useEffect } from 'react'
import { HeadContent, Scripts, createRootRoute } from '@tanstack/react-router'
import favicon from '../press/favicon.png'

const FONT = 'https://fonts.googleapis.com/css2?family=Saira:wdth,wght@50..125,100..900&display=swap'

// The stylesheets are the routes' own: _site for the index and the save editor, one for each visualiser.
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
      { name: 'theme-color', content: '#0b141b' },
    ],
    links: [
      { rel: 'icon', type: 'image/png', href: favicon },
      { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossOrigin: 'anonymous' },
      { rel: 'preload', as: 'style', href: FONT },
    ],
  }),
  shellComponent: RootDocument,
})

function RootDocument({ children }: { children: ReactNode }) {
  // The font's stylesheet is fetched early and put to use once the page runs: in the prerendered head it would block the
  // first paint until Google answers. Until then the system font shows.
  useEffect(() => {
    if (document.querySelector(`link[rel="stylesheet"][href="${FONT}"]`)) return
    const link = document.createElement('link')
    link.rel = 'stylesheet'
    link.href = FONT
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
