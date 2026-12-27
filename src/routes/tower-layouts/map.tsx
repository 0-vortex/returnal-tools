import { createFileRoute } from '@tanstack/react-router'
import { Loading } from '~/layout-viewer/Frame'
import { seo } from '~/lib/seo'
import card from '~/press/card-tower.jpg'
import { TowerMapPage } from '~/tower-layouts/TowerMapPage'

export const Route = createFileRoute('/tower-layouts/map')({
  // the address names the layout, so the page is drawn in the browser
  ssr: false,
  component: TowerMapPage,
  pendingComponent: () => <Loading here="tower" />,
  head: () =>
    seo({
      path: 'tower-layouts/map/',
      title: 'Returnal Tower of Sisyphus climb',
      description: 'One Tower of Sisyphus climb, room by room from the start up to the boss, with its pickups and your ratings.',
      card,
      cardAlt: 'Selene firing at a creature under a burning sky, under the Returnal logo and the words Tower layouts',
      canonical: 'tower-layouts/',
    }),
})
