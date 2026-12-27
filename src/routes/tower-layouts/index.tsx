import { createFileRoute } from '@tanstack/react-router'
import { Loading } from '~/layout-viewer/Frame'
import { TowerListPage } from '~/tower-layouts/TowerListPage'
import { loadTowerList } from '~/tower-layouts/list'

export const Route = createFileRoute('/tower-layouts/')({
  // the filters are in the address and this browser, so the page is drawn there
  ssr: false,
  loader: () => loadTowerList(),
  staleTime: Infinity,
  component: () => <TowerListPage list={Route.useLoaderData()} />,
  pendingComponent: () => <Loading here="tower" />,
  head: () => ({ meta: [{ title: 'Returnal Tower of Sisyphus layouts' }, { name: 'description', content: 'Find Tower of Sisyphus climbs by the rooms you like, and rate them.' }] }),
})
