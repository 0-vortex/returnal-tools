import { createFileRoute } from '@tanstack/react-router'
import { Loading } from '~/layout-viewer/Frame'
import { seo } from '~/lib/seo'
import card from '~/press/card-tower.jpg'
import { TowerListPage } from '~/tower-layouts/TowerListPage'
import { loadTowerList } from '~/tower-layouts/list'

export const Route = createFileRoute('/tower-layouts/')({
  // the filters are in the address and this browser, so the page is drawn there
  ssr: false,
  loader: () => loadTowerList(),
  staleTime: Infinity,
  component: () => <TowerListPage list={Route.useLoaderData()} />,
  pendingComponent: () => <Loading here="tower" />,
  head: () =>
    seo({
      path: 'tower-layouts/',
      title: 'Returnal Tower of Sisyphus layouts',
      description: '24,600 climbs of the Tower of Sisyphus. Find yours by its rooms, rate rooms fast or slow, and share your ratings.',
      card,
      cardAlt: 'Selene firing at a creature under a burning sky, under the Returnal logo and the words Tower layouts',
    }),
})
