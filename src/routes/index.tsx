import type { ReactNode } from 'react'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/')({ component: Home })

const BASE = import.meta.env.BASE_URL

const TOOLS: { href: string; name: string; what: string; icon: ReactNode }[] = [
  {
    href: `${BASE}save-editor/`,
    name: 'Save editor',
    what: 'Open a PC save, edit it and download the result. It never leaves this browser.',
    icon: (
      <>
        <path d="M8 6h26l6 6v30H8z" />
        <path d="M15 6v11h16V6M15 42V27h18v15M20 33h8" />
      </>
    ),
  },
  {
    href: `${BASE}layouts/index.html`,
    name: 'Story layouts',
    what: 'Filter the layouts of all six biomes by route, and see each one as a map.',
    icon: (
      <>
        <path d="M5 8h13v11H5zM30 5h13v13H30zM17 30h14v13H17z" />
        <path d="M18 13h12M36 18v18h-5M11 19v17h6" />
      </>
    ),
  },
  {
    href: `${BASE}layouts/tower.html`,
    name: 'Tower layouts',
    what: 'Find Tower of Sisyphus climbs by the rooms you like, and rate them.',
    icon: (
      <>
        <path d="M15 34h18v9H15zM12 19h24v9H12zM17 5h14v8H17z" />
        <path d="M24 13v6M24 28v6" />
      </>
    ),
  },
]

function Home() {
  return (
    <main className="home">
      <h1>Returnal tools</h1>
      <nav className="tools" aria-label="Tools">
        {TOOLS.map((t) => (
          <a key={t.name} href={t.href}>
            <svg viewBox="0 0 48 48" aria-hidden="true">
              {t.icon}
            </svg>
            <b>{t.name}</b>
            <span>{t.what}</span>
          </a>
        ))}
      </nav>
      <p className="who">Fan-made. Not affiliated with Housemarque or Sony Interactive Entertainment.</p>
    </main>
  )
}
