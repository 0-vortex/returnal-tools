import { createFileRoute } from '@tanstack/react-router'
import { Loading } from '~/layout-viewer/Frame'
import { seo } from '~/lib/seo'
import card from '~/press/card-map.jpg'
import { StoryMapPage } from '~/story-layouts/StoryMapPage'

export const Route = createFileRoute('/story-layouts/map')({
  // the address names the layout, so the page is drawn in the browser
  ssr: false,
  component: StoryMapPage,
  pendingComponent: () => <Loading here="story" />,
  head: () =>
    seo({
      path: 'story-layouts/map/',
      title: 'Returnal story layout map',
      description: 'One story layout as a map: its rooms, doors and pickups, with the route from the start to the boss.',
      card,
      cardAlt: 'A story layout drawn as a map, with its route in yellow',
      canonical: 'story-layouts/',
    }),
})
