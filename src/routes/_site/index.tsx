import { createFileRoute } from '@tanstack/react-router'
import { AI_USAGE, Elsewhere, TOOLS, type Tool } from '~/components/SiteBar'
import { seo } from '~/lib/seo'
import burningSky from '~/press/burning-sky-1600.webp'
import burningSkySmall from '~/press/burning-sky-900.webp'
import card from '~/press/card-index.jpg'
import forest from '~/press/forest-2560.webp'
import forestSmall from '~/press/forest-1280.webp'
import hologram from '~/press/hologram-1600.webp'
import hologramSmall from '~/press/hologram-900.webp'
import logo from '~/press/returnal-logo-1400.webp'
import logoSmall from '~/press/returnal-logo-700.webp'
import ship from '~/press/ship-1600.webp'
import shipSmall from '~/press/ship-900.webp'

export const Route = createFileRoute('/_site/')({
  component: Home,
  head: () =>
    seo({
      path: '',
      title: 'Returnal tools',
      description: 'Fan-made tools for Returnal: edit a PC save, find a story layout by its route, or pick a Tower of Sisyphus climb by its rooms.',
      card,
      cardAlt: 'Selene in front of an overgrown wall, under the Returnal logo and the words Fan-made tools',
    }),
})

const DOORS: Record<Tool, { what: string; art: [small: string, large: string] }> = {
  save: { what: 'Open a PC save, change it and download the result. It never leaves your browser.', art: [shipSmall, ship] },
  story: { what: '2,262 layouts of the six biomes. Filter them by route and open any one as a map.', art: [hologramSmall, hologram] },
  tower: { what: '24,600 climbs of the Tower of Sisyphus. Find yours by its rooms, and rate them.', art: [burningSkySmall, burningSky] },
}

function Home() {
  return (
    <main className="index">
      <header className="keyart">
        <img className="art" src={forest} srcSet={`${forestSmall} 1280w, ${forest} 2560w`} sizes="100vw" alt="" fetchPriority="high" />
        <h1>
          <img src={logo} srcSet={`${logoSmall} 700w, ${logo} 1400w`} sizes="(max-width: 760px) 100vw, 780px" width={1400} height={361} alt="Returnal" />
          <span>Fan-made tools</span>
        </h1>
        <Elsewhere />
      </header>
      <nav className="doors" aria-label="Tools">
        {TOOLS.map((t) => {
          const { what, art } = DOORS[t.key]
          return (
            <a key={t.key} className={t.key} href={t.href}>
              <img className="art" src={art[1]} srcSet={`${art[0]} 900w, ${art[1]} 1600w`} sizes="(max-width: 760px) 100vw, 45vw" alt="" />
              <span className="label">
                <b>{t.name}</b>
                <span>{what}</span>
              </span>
            </a>
          )
        })}
      </nav>
      <footer className="who">
        Made by fans, not affiliated with Housemarque or Sony Interactive Entertainment. Logo and pictures (captured on PS5) are theirs, from the Returnal press kit.{' '}
        <a href={AI_USAGE.href}>AI usage and token cost of these tools</a>
      </footer>
    </main>
  )
}
