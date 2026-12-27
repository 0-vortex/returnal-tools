import { type ButtonHTMLAttributes, type ReactNode, type Ref, useEffect, useId, useRef, useState } from 'react'
import { SiteBar, type Tool } from '~/components/SiteBar'
import { SymbolDefs } from './symbols'

/** A visualiser page: the site's bar, the page, and its About text. */
export function Frame({ here, className, about, children }: { here: Tool; className: string; about: AboutText; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null)
  return (
    <div className={`viewer ${className}`}>
      <SymbolDefs />
      <SiteBar here={here}>
        <button type="button" onClick={() => dialog.current?.showModal()}>
          About
        </button>
      </SiteBar>
      <main tabIndex={-1}>{children}</main>
      <About ref={dialog} {...about} />
    </div>
  )
}

export type AboutText = { title: string; items: [string, ReactNode][] }

export function About({ ref, title, items }: AboutText & { ref: Ref<HTMLDialogElement> }) {
  const heading = useId()
  return (
    <dialog ref={ref} className="about" aria-labelledby={heading}>
      <h2 id={heading}>{title}</h2>
      <dl>
        {items.map(([term, text]) => (
          <div key={term}>
            <dt>{term}</dt>
            <dd>{text}</dd>
          </div>
        ))}
      </dl>
      <form method="dialog">
        <button>Close</button>
      </form>
    </dialog>
  )
}

/** A button that opens the page's About dialog from elsewhere on the page. */
export function OpenAbout({ children }: { children: ReactNode }) {
  return (
    <button
      type="button"
      className="link"
      onClick={(e) => e.currentTarget.closest('.viewer')?.querySelector<HTMLDialogElement>('dialog.about')?.showModal()}
    >
      {children}
    </button>
  )
}

export function Loading({ here }: { here: Tool }) {
  return (
    <div className="viewer">
      <SiteBar here={here} />
      <main tabIndex={-1}>
        <p className="hint loading" role="status">
          Loading the layouts…
        </p>
        <noscript>
          <p className="hint loading">The layouts are drawn in your browser: this page needs JavaScript.</p>
        </noscript>
      </main>
    </div>
  )
}

type CopyProps = { text: () => string; children: ReactNode } & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onClick'>
export function CopyButton({ text, children, ...rest }: CopyProps) {
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(false), 1200)
    return () => clearTimeout(timer)
  }, [copied])
  const copy = () => {
    const value = text()
    const byHand = () => void window.prompt('Copy:', value)
    if (navigator.clipboard) navigator.clipboard.writeText(value).then(() => setCopied(true), byHand)
    else byHand()
  }
  return (
    <>
      <button type="button" {...rest} onClick={copy}>
        {/* both texts share the button's width, so it doesn't change size */}
        <span className={`swap${copied ? ' swapped' : ''}`}>
          <span>{children}</span>
          <span aria-hidden="true">Copied</span>
        </span>
      </button>
      <span className="unseen" role="status">
        {copied && 'Copied'}
      </span>
    </>
  )
}

/** A label and a value, in the maps' side panels. */
export function Row({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <div className="row">
      <span>{label}</span>
      <span>{children}</span>
    </div>
  )
}
