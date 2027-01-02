import type { ReactNode } from 'react'
import logo from '~/press/returnal-logo-bar-480.webp'

const BASE = import.meta.env.BASE_URL
export const TOOLS = [
  { key: 'save', name: 'Save editor', href: `${BASE}save-editor/` },
  { key: 'story', name: 'Story layouts', href: `${BASE}story-layouts/` },
  { key: 'tower', name: 'Tower layouts', href: `${BASE}tower-layouts/` },
] as const
export type Tool = (typeof TOOLS)[number]['key']
/** Not a tool, so it has no door on the index: the bar and the index's footer lead to it. */
export const AI_USAGE = { key: 'ai-usage', name: 'AI usage', href: `${BASE}ai-usage/` } as const

/** A Returnal parasite, our own drawing: it latches onto the suit and changes how the game plays, as a mod does. */
function Parasite() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path fillRule="evenodd" d="M12 2.2c4.2 0 7 3 7 6.8 0 2.6-1.5 4.6-3.6 5.2H8.6C6.5 13.6 5 11.6 5 9c0-3.8 2.8-6.8 7-6.8zm0 3.9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z" />
      <path
        className="tendrils"
        d="M7.4 13.6c-.4 2.6-1.4 3.6-3 3.6-1.5 0-2.2-1.5-1.2-2.4M10.3 14c0 3.4-.7 6-3 7.2M13.7 14c0 3.4.7 6 3 7.2M16.6 13.6c.4 2.6 1.4 3.6 3 3.6 1.5 0 2.2-1.5 1.2-2.4"
      />
    </svg>
  )
}
/** GitHub's own mark. */
function Octocat() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d="M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z" />
    </svg>
  )
}

const ELSEWHERE = [
  { name: 'Mods', Icon: Parasite, href: 'https://www.nexusmods.com/profile/0vortex/mods', title: 'Our Returnal mods on Nexus Mods. Like parasites, they latch on and change how it plays.' },
  { name: 'GitHub', Icon: Octocat, href: 'https://github.com/0-vortex/returnal-tools', title: "This site's source on GitHub" },
]
/** The mods and the source, on every page. They open beside the site: a save being edited stays open. */
export function Elsewhere() {
  return (
    <nav className="elsewhere" aria-label="Elsewhere">
      {ELSEWHERE.map(({ name, Icon, href, title }) => (
        <a key={name} className={name.toLowerCase()} href={href} title={title} target="_blank" rel="noopener">
          <Icon />
          <span>{name}</span>
          <span className="unseen">, opens in a new tab</span>
        </a>
      ))}
    </nav>
  )
}

/** The top of every page but the index: the way back to it, across to the tools, and elsewhere. */
export function SiteBar({ here, children }: { here?: Tool | typeof AI_USAGE.key; children?: ReactNode }) {
  return (
    <header className="bar">
      {/* not a #link: the visualisers keep their filters in the address after # */}
      <button type="button" className="skip" onClick={() => document.querySelector('main')?.focus()}>
        Skip to the page
      </button>
      <a className="to-index" href={BASE}>
        <img src={logo} alt="Returnal" width={480} height={52} />
        tools
      </a>
      <nav className="across" aria-label="Pages">
        {[...TOOLS, AI_USAGE].map((t) => (
          <a key={t.key} href={t.href} aria-current={t.key === here ? 'page' : undefined}>
            {t.name}
          </a>
        ))}
      </nav>
      <Elsewhere />
      {children}
    </header>
  )
}
