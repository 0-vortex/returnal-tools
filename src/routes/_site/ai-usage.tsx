import { createFileRoute } from '@tanstack/react-router'
import { AiUsagePage } from '~/ai-usage/AiUsagePage'
import { seo } from '~/lib/seo'
import card from '~/press/card-ai-usage.jpg'

export const Route = createFileRoute('/_site/ai-usage')({
  component: AiUsagePage,
  head: () =>
    seo({
      path: 'ai-usage/',
      title: 'Returnal AI usage and token cost',
      description: 'AI usage behind the Returnal tools and mods: Claude and ChatGPT (Codex) tokens, and their cost at API prices by day, model and session.',
      card,
      cardAlt: 'Selene in front of an overgrown wall, under the Returnal logo and the words AI usage',
    }),
})
