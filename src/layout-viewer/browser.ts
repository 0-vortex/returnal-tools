import { useCallback, useState, useSyncExternalStore } from 'react'

// The visualisers' side of the browser: what they remember, their address and their data files.

/** localStorage that never throws: with site data blocked the pages work for the visit and just don't remember. */
export const storage = {
  get(key: string) {
    try {
      return localStorage.getItem(key)
    } catch {
      return null
    }
  },
  set(key: string, value: string) {
    try {
      localStorage.setItem(key, value)
    } catch {
      // not remembered
    }
  },
}

export function storedJson<T extends object>(key: string): Partial<T> {
  try {
    return (JSON.parse(storage.get(key) || '{}') as Partial<T> | null) ?? {}
  } catch {
    return {}
  }
}

// Older visits stored their settings under this key on the same origin: keep it.
const PREFS = 'srv-prefs'
export type Prefs = {
  layers: string[]
  rot: number
  labels: boolean
  legend: boolean
  side: boolean
  cards: boolean
}

/** The settings both visualisers keep: the story map's, and the Cards / Names switch every page shares. */
export function usePrefs() {
  const [prefs, setPrefs] = useState(() => storedJson<Prefs>(PREFS))
  const save = useCallback((patch: Partial<Prefs>) => {
    storage.set(PREFS, JSON.stringify({ ...storedJson<Prefs>(PREFS), ...patch }))
    setPrefs((p) => ({ ...p, ...patch }))
  }, [])
  return [prefs, save] as const
}

const onHash = (changed: () => void) => {
  window.addEventListener('hashchange', changed)
  return () => window.removeEventListener('hashchange', changed)
}
/** The address's part after #, followed as the visitor edits it. */
export const useHash = () => useSyncExternalStore(onHash, () => window.location.hash.slice(1), () => '')

/** Puts a list's filters in the address. The router wraps history.replaceState and would load the route again on each
 * change, so this calls the browser's own. */
export function setHash(hash: string) {
  const url = hash ? `#${hash}` : window.location.pathname + window.location.search
  History.prototype.replaceState.call(window.history, window.history.state, '', url)
}

/** A data file. Its address carries a hash of its content, so a page never reads a file of another version. */
export async function loadJson<T>(url: string): Promise<T> {
  const answer = await fetch(url).catch(() => null)
  if (!answer?.ok) throw new Error("The layout data didn't load. Reload the page to try again.")
  return (await answer.json()) as T
}

/** The same, kept for the visit: a second request gets the first one's answer. A failed one can be tried again. */
const kept = new Map<string, Promise<unknown>>()
export function loadOnce<T>(url: string): Promise<T> {
  let asked = kept.get(url) as Promise<T> | undefined
  if (!asked) {
    asked = loadJson<T>(url)
    kept.set(url, asked)
    asked.catch(() => kept.delete(url))
  }
  return asked
}
