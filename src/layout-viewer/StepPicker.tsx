import { type ReactNode, useLayoutEffect, useRef, useState } from 'react'
import { Toggle } from './ListControls'

export type StepOption = { name: string; label: string; title: string; n: number; card: ReactNode }
export type Step = { i: number; picked?: string; options: StepOption[] }

type Props = {
  steps: Step[]
  hint: string
  cards: boolean
  onCards: (on: boolean) => void
  onPick: (i: number, name: string) => void
}

const fixed = (s: Step) => s.options.length === 1 && s.picked === undefined

/** For each step of a route or a climb, the rooms that can come there: as cards, or as columns of names. A step with
 * one room left is only named. */
export function StepPicker({ steps, hint, cards, onCards, onPick }: Props) {
  // neighbouring steps with one room each share a line
  const lines: Step[][] = []
  for (const s of steps) {
    const before = lines.at(-1)
    if (fixed(s) && before && fixed(before[0])) before.push(s)
    else lines.push([s])
  }
  // how many cards fit side by side, so the rooms shown at first fill their rows
  const list = useRef<HTMLDivElement>(null)
  const [across, setAcross] = useState(3)
  useLayoutEffect(() => {
    const el = list.current
    if (!el) return
    const count = () => {
      const row = el.querySelector('.stepcards')
      if (row) setAcross(getComputedStyle(row).gridTemplateColumns.split(' ').length)
    }
    count()
    const watch = new ResizeObserver(count)
    watch.observe(el)
    return () => watch.disconnect()
  }, [cards])
  return (
    <>
      <p className="hint">{hint}</p>
      <Toggle<'cards' | 'names'>
        label="Rooms as"
        value={cards ? 'cards' : 'names'}
        options={[
          ['cards', 'cards'],
          ['names', 'names'],
        ]}
        onPick={(v) => onCards(v === 'cards')}
      />
      {cards ? (
        <div className="steprows" ref={list}>
          {lines.map((line) =>
            fixed(line[0]) ? (
              <div key={line[0].i} className="sharedrow">
                {line.map((s) => (
                  <span key={s.i} className="sharedstep" title={s.options[0].title}>
                    <b>{s.i + 1}</b> {s.options[0].label}
                  </span>
                ))}
              </div>
            ) : (
              <CardStep key={line[0].i} step={line[0]} first={Math.max(4, across * 2)} />
            ),
          )}
        </div>
      ) : (
        <div className="stepgrid">
          {steps.map((s) => (
            <div key={s.i} className={`stepcol${fixed(s) ? ' shared' : ''}`}>
              <div className="stephead">{s.i + 1}</div>
              {s.options.map((o) => (
                <button key={o.name} type="button" className={`opt${s.picked === o.name ? ' on' : ''}`} aria-pressed={s.picked === o.name} title={o.title} onClick={() => onPick(s.i, o.name)}>
                  <span className="nm">{o.label}</span>
                  <span className="n">{o.n}</span>
                </button>
              ))}
            </div>
          ))}
        </div>
      )}
    </>
  )
}

/** One step's rooms, most common first: two full rows of them, and the rest on request. */
function CardStep({ step, first }: { step: Step; first: number }) {
  const [all, setAll] = useState(false)
  // one room over the limit is shown rather than hidden behind a button of its size
  const short = !all && step.options.length > first + 1
  const shown = short ? step.options.filter((o, k) => k < first || o.name === step.picked) : step.options
  return (
    <div className="steprow" role="group" aria-label={`Step ${step.i + 1}`}>
      <div className="stephead">{step.i + 1}</div>
      <div className="stepcards">
        {shown.map((o) => o.card)}
        {(short || all) && (
          <button type="button" className="ghost morerooms" aria-expanded={all} onClick={() => setAll(!all)}>
            {all ? 'Show fewer rooms' : `Show ${step.options.length - shown.length} more rooms`}
          </button>
        )}
      </div>
    </div>
  )
}
