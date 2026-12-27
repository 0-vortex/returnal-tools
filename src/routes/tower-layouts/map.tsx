import { createFileRoute } from '@tanstack/react-router'
import { Loading } from '~/layout-viewer/Frame'
import { TowerMapPage } from '~/tower-layouts/TowerMapPage'

export const Route = createFileRoute('/tower-layouts/map')({
  // the address names the layout, so the page is drawn in the browser
  ssr: false,
  component: TowerMapPage,
  pendingComponent: () => <Loading here="tower" />,
  head: () => ({ meta: [{ title: 'Returnal Tower of Sisyphus layout' }] }),
})
