import { createFileRoute } from '@tanstack/react-router'
import { seo } from '~/lib/seo'
import card from '~/press/card-cost.jpg'
import { SessionCostPage } from '~/session-cost/SessionCostPage'

export const Route = createFileRoute('/_site/session-cost')({
  component: SessionCostPage,
  head: () =>
    seo({
      path: 'session-cost/',
      title: 'Returnal session cost',
      description: 'What the AI sessions behind the Returnal tools and mods would have cost at API prices, by day, category, model and session.',
      card,
      cardAlt: 'Selene in front of an overgrown wall, under the Returnal logo and the words Session cost',
    }),
})
