import { createFileRoute } from '@tanstack/react-router'
import { Loading } from '~/layout-viewer/Frame'
import { StoryMapPage } from '~/story-layouts/StoryMapPage'

export const Route = createFileRoute('/story-layouts/map')({
  // the address names the layout, so the page is drawn in the browser
  ssr: false,
  component: StoryMapPage,
  pendingComponent: () => <Loading here="story" />,
  head: () => ({ meta: [{ title: 'Returnal story layouts' }] }),
})
