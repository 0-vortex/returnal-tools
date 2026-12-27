import { SiteBar } from './SiteBar'

export function NotFound() {
  return (
    <>
      <SiteBar />
      <main className="band simple" tabIndex={-1}>
        <div className="wrap">
          <h1>There's no page here</h1>
          <p className="sub">The address may be old: the story and Tower layouts have moved. Pick a tool above, or start from the index.</p>
          <a href={import.meta.env.BASE_URL} className="btn pri">
            Back to Returnal tools
          </a>
        </div>
      </main>
    </>
  )
}
