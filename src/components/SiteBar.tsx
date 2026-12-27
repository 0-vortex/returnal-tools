import type { ReactNode } from 'react'
import logo from '~/press/returnal-logo-bar-480.webp'

const BASE = import.meta.env.BASE_URL
export const TOOLS = [
  { key: 'save', name: 'Save editor', href: `${BASE}save-editor/` },
  { key: 'story', name: 'Story layouts', href: `${BASE}story-layouts/` },
  { key: 'tower', name: 'Tower layouts', href: `${BASE}tower-layouts/` },
] as const
export type Tool = (typeof TOOLS)[number]['key']

/** The top of every tool's page: the way back to the index, and across to the other tools. */
export function SiteBar({ here, children }: { here: Tool; children?: ReactNode }) {
  return (
    <header className="bar">
      <a className="to-index" href={BASE}>
        <img src={logo} alt="Returnal" width={480} height={52} />
        tools
      </a>
      <nav aria-label="Tools">
        {TOOLS.map((t) => (
          <a key={t.key} href={t.href} aria-current={t.key === here ? 'page' : undefined}>
            {t.name}
          </a>
        ))}
      </nav>
      {children}
    </header>
  )
}
