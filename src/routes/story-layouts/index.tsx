import { createFileRoute } from '@tanstack/react-router'
import { Loading } from '~/layout-viewer/Frame'
import { seo } from '~/lib/seo'
import card from '~/press/card-story.jpg'
import { StoryListPage } from '~/story-layouts/StoryListPage'
import { loadStoryList } from '~/story-layouts/list'

export const Route = createFileRoute('/story-layouts/')({
  // the filters are in the address and this browser, so the page is drawn there
  ssr: false,
  loader: () => loadStoryList(),
  staleTime: Infinity,
  component: () => <StoryListPage list={Route.useLoaderData()} />,
  pendingComponent: () => <Loading here="story" />,
  head: () =>
    seo({
      path: 'story-layouts/',
      title: 'Returnal story layouts',
      description: '2,262 story layouts of the six biomes, New Game+ included. Filter by route, rooms and pickups, and open any one as a map.',
      card,
      cardAlt: 'A hologram scene from Returnal, under the logo and the words Story layouts',
    }),
})
