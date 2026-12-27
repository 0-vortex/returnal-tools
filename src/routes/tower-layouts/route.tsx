import { createFileRoute } from '@tanstack/react-router'
import css from '~/tower-layouts/tower.css?url'

export const Route = createFileRoute('/tower-layouts')({
  head: () => ({ links: [{ rel: 'stylesheet', href: css }] }),
})
