import { createFileRoute } from '@tanstack/react-router'
import css from '~/story-layouts/story.css?url'

export const Route = createFileRoute('/story-layouts')({
  head: () => ({ links: [{ rel: 'stylesheet', href: css }] }),
})
