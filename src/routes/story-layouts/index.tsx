import { createFileRoute } from '@tanstack/react-router'
import { Loading } from '~/layout-viewer/Frame'
import { StoryListPage } from '~/story-layouts/StoryListPage'
import { loadStoryList } from '~/story-layouts/list'

export const Route = createFileRoute('/story-layouts/')({
  // the filters are in the address and this browser, so the page is drawn there
  ssr: false,
  loader: () => loadStoryList(),
  staleTime: Infinity,
  component: () => <StoryListPage list={Route.useLoaderData()} />,
  pendingComponent: () => <Loading here="story" />,
  head: () => ({ meta: [{ title: 'Returnal story layouts' }, { name: 'description', content: 'Filter the story layouts of all six Returnal biomes by route, and see each one as a map.' }] }),
})
