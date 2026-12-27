import { createFileRoute } from '@tanstack/react-router'
import { NotFound } from '~/components/NotFound'

export const Route = createFileRoute('/_site/404')({
  component: NotFound,
  head: () => ({
    meta: [{ title: '404 · Returnal tools' }],
  }),
})
