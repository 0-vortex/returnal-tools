import { createFileRoute } from '@tanstack/react-router'
import appCss from '../styles.css?url'

// The index, the save editor and the 404 page: their stylesheet.
export const Route = createFileRoute('/_site')({
  head: () => ({ links: [{ rel: 'stylesheet', href: appCss }] }),
})
