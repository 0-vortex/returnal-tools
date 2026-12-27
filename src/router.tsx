import { createRouter as createTanStackRouter } from '@tanstack/react-router'
import { routeTree } from './routeTree.gen'
import { DefaultCatchBoundary } from './components/DefaultCatchBoundary'
import { NotFound } from './components/NotFound'

export function getRouter() {
  return createTanStackRouter({
    routeTree,
    basepath: import.meta.env.BASE_URL,
    // GitHub Pages serves each page as a folder
    trailingSlash: 'always',
    defaultPreload: 'intent',
    // the visualisers show their list as soon as it is there, not after the usual half second of "Loading"
    defaultPendingMinMs: 0,
    defaultErrorComponent: DefaultCatchBoundary,
    defaultNotFoundComponent: () => <NotFound />,
    scrollRestoration: true,
  })
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof getRouter>
  }
}
