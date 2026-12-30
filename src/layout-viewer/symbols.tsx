import type { ReactNode } from 'react'

// Pictograms, our own drawings (12x12, centred on 0,0): doors as squares and optional doors as triangles, as the
// in-game map shows them; a mark per pickup kind. The colour is for far-out dots.
export const SYMBOLS: Record<string, { colour: string; mark: ReactNode }> = {
  healing: {
    colour: '#4be38d',
    mark: (
      <>
        <path d="M-1.7-5h3.4v3.3h3.3v3.4h-3.3V5h-3.4V1.7h-3.3v-3.4h3.3z" fill="#4be38d" stroke="#06110f" strokeWidth=".8" />
      </>
    ),
  },
  maxhealth: {
    colour: '#ff7d92',
    mark: (
      <>
        <path d="M0-5.6C2.6-2.2 4.2.1 4.2 2a4.2 4.2 0 0 1-8.4 0C-4.2.1-2.6-2.2 0-5.6z" fill="#ff7d92" stroke="#06110f" strokeWidth=".8" />
      </>
    ),
  },
  obolites: {
    colour: '#f4cc4f',
    mark: (
      <>
        <path d="M0-5.2 4.2 0 0 5.2-4.2 0z" fill="#f4cc4f" stroke="#06110f" strokeWidth=".8" />
        <path d="M-4.2 0h8.4" stroke="#06110f" strokeWidth=".5" opacity=".6" />
      </>
    ),
  },
  clarity: {
    colour: '#6fd6ff',
    mark: (
      <>
        <path d="M0-4.8 3.8 0 0 4.8-3.8 0z" fill="#082029" stroke="#6fd6ff" strokeWidth="1.6" />
      </>
    ),
  },
  calibrators: {
    colour: '#f5a05a',
    mark: (
      <>
        <path d="M-4 1.2 0-2.8 4 1.2M-4 5 0 1 4 5" fill="none" stroke="#f5a05a" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
      </>
    ),
  },
  parasites: {
    colour: '#a6e86a',
    mark: (
      <>
        <path d="M-5-2.6-2.4-1.2M5-2.6 2.4-1.2M-5 2.6-2.4 1.2M5 2.6 2.4 1.2M-1-2.6-1.6-5M1-2.6 1.6-5" stroke="#a6e86a" strokeWidth="1.1" strokeLinecap="round" />
        <circle r="2.8" fill="#a6e86a" stroke="#06110f" strokeWidth=".8" />
      </>
    ),
  },
  artifacts: {
    colour: '#e392ff',
    mark: (
      <>
        <path d="M0-5.6 1.5-1.5 5.6 0 1.5 1.5 0 5.6-1.5 1.5-5.6 0-1.5-1.5z" fill="#e392ff" stroke="#06110f" strokeWidth=".7" />
      </>
    ),
  },
  consumables: {
    colour: '#c3ced6',
    mark: (
      <>
        <rect x="-4.8" y="-2.3" width="9.6" height="4.6" rx="2.3" fill="#c3ced6" stroke="#06110f" strokeWidth=".8" />
        <path d="M0-2.3v4.6" stroke="#06110f" strokeWidth=".7" />
      </>
    ),
  },
  weapons: {
    colour: '#ff7070',
    mark: (
      <>
        <circle r="3.4" fill="#1b0d0d" stroke="#ff7070" strokeWidth="1.5" />
        <path d="M0-5.8v3M0 2.8v3M-5.8 0h3M2.8 0h3" stroke="#ff7070" strokeWidth="1.5" strokeLinecap="round" />
      </>
    ),
  },
  keys: {
    colour: '#ffe26a',
    mark: (
      <>
        <circle cx="-2.4" r="2.3" fill="#2a2405" stroke="#ffe26a" strokeWidth="1.6" />
        <path d="M-.1 0H5.4M3.4 0v2.2M5 0v1.8" stroke="#ffe26a" strokeWidth="1.6" strokeLinecap="round" />
      </>
    ),
  },
  chests: {
    colour: '#cf9a5e',
    mark: (
      <>
        <rect x="-4.8" y="-3.6" width="9.6" height="7.2" rx="1" fill="#cf9a5e" stroke="#06110f" strokeWidth=".8" />
        <path d="M-4.8-.8h9.6M0-.8v2" stroke="#06110f" strokeWidth=".9" />
      </>
    ),
  },
  malignant: {
    colour: '#c07bff',
    mark: (
      <>
        <circle r="4.4" fill="#2a1638" stroke="#c07bff" strokeWidth="1.4" />
        <circle cy="-1.6" r="1" fill="#c07bff" />
        <circle cx="-1.5" cy="1.2" r="1" fill="#c07bff" />
        <circle cx="1.5" cy="1.2" r="1" fill="#c07bff" />
      </>
    ),
  },
  elites: {
    colour: '#ff4f4f',
    mark: (
      <>
        <path d="M0-5.6 5.2 4.4H-5.2z" fill="#ff4f4f" stroke="#06110f" strokeWidth=".8" strokeLinejoin="round" />
        <path d="M0-1.8v2.8" stroke="#06110f" strokeWidth="1.3" strokeLinecap="round" />
        <circle cy="2.6" r=".75" fill="#06110f" />
      </>
    ),
  },
  door_main: {
    colour: '#c6f7f0',
    mark: (
      <>
        <rect x="-3.4" y="-3.4" width="6.8" height="6.8" fill="#c6f7f0" stroke="#06110f" strokeWidth=".9" />
      </>
    ),
  },
  door_optional: {
    colour: '#c6f7f0',
    mark: (
      <>
        <path d="M0-4.2 4 3.4H-4z" fill="#c6f7f0" stroke="#06110f" strokeWidth=".9" strokeLinejoin="round" />
      </>
    ),
  },
  door_locked: {
    colour: '#f0c674',
    mark: (
      <>
        <rect x="-3.6" y="-3.6" width="7.2" height="7.2" fill="#f0c674" stroke="#06110f" strokeWidth=".9" />
        <circle cy="-.6" r="1.1" fill="#06110f" />
        <path d="M0-.2v2.2" stroke="#06110f" strokeWidth="1.1" />
      </>
    ),
  },
  door_arena: {
    colour: '#ff6b6b',
    mark: (
      <>
        <rect x="-3.4" y="-3.4" width="6.8" height="6.8" fill="#1b0d0d" stroke="#ff6b6b" strokeWidth="1.5" />
      </>
    ),
  },
  door_exit: {
    colour: '#7fb8ff',
    mark: (
      <>
        <rect x="-4.2" y="-4.2" width="8.4" height="8.4" fill="#7fb8ff" stroke="#06110f" strokeWidth=".9" />
        <path d="M-1.4-2.4 1.4 0-1.4 2.4" fill="none" stroke="#06110f" strokeWidth="1.2" />
      </>
    ),
  },
  door_boss: {
    colour: '#ff4f4f',
    mark: (
      <>
        <rect x="-4" y="-4" width="8" height="8" fill="#1b0d0d" stroke="#ff4f4f" strokeWidth="1.8" />
        <circle r="1.4" fill="#ff4f4f" />
      </>
    ),
  },
  other: {
    colour: '#93a4ad',
    mark: (
      <>
        <circle r="2.2" fill="#93a4ad" stroke="#06110f" strokeWidth=".6" />
      </>
    ),
  },
  sunface: {
    colour: '#ffb03a',
    mark: (
      <>
        <path d="M0-6.6 1.5-3.7 4.7-4.7 3.7-1.5 6.6 0 3.7 1.5 4.7 4.7 1.5 3.7 0 6.6-1.5 3.7-4.7 4.7-3.7 1.5-6.6 0-3.7-1.5-4.7-4.7-1.5-3.7z" fill="#ffb03a" stroke="#06110f" strokeWidth=".9" strokeLinejoin="round" />
        <circle r="2" fill="#06110f" />
      </>
    ),
  },
  start: {
    colour: '#ffd23f',
    mark: (
      <>
        <path d="M0-6.5 5 5 0 2.4-5 5z" fill="#ffd23f" stroke="#06110f" strokeWidth=".9" strokeLinejoin="round" />
      </>
    ),
  },
  boss: {
    colour: '#ff5c5c',
    mark: (
      <>
        <circle r="5.2" fill="#ff5c5c" stroke="#06110f" strokeWidth=".9" />
        <circle cx="-1.9" cy="-.6" r="1.3" fill="#06110f" />
        <circle cx="1.9" cy="-.6" r="1.3" fill="#06110f" />
        <path d="M-1.6 2.6h3.2" stroke="#06110f" strokeWidth="1" />
      </>
    ),
  },
}

/** The pictograms' definitions, once per page: Mark and Pic refer to them. */
export function SymbolDefs() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
      <defs>
        {Object.entries(SYMBOLS).map(([key, { mark }]) => (
          <symbol key={key} id={`g-${key}`} viewBox="-6 -6 12 12" overflow="visible">
            {mark}
          </symbol>
        ))}
      </defs>
    </svg>
  )
}

/** A pictogram inside a drawing, centred on x, y. */
export function Mark({ of, x, y, size }: { of: string; x: number; y: number; size: number }) {
  return <use href={`#g-${of}`} x={x - size / 2} y={y - size / 2} width={size} height={size} />
}

/** A pictogram as a small inline svg, for legends and column heads. */
export function Pic({ of, size = 16 }: { of: string; size?: number }) {
  return (
    <svg className="pic" viewBox="-7 -7 14 14" width={size} height={size} aria-hidden="true">
      <use href={`#g-${of}`} x={-6} y={-6} width={12} height={12} />
    </svg>
  )
}
