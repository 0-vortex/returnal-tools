import { type MouseEvent, type ReactNode, useEffect, useRef, useState } from 'react'
import { type Column, type NumberFilter, OPS, type Op, pickSet } from './filters'
import { fmt } from './rooms'
import { Pic } from './symbols'

/** The search box: the list follows a moment after typing stops. */
export function SearchBox({ value, placeholder, onSearch }: { value: string; placeholder: string; onSearch: (q: string) => void }) {
  const [text, setText] = useState(value)
  const box = useRef<HTMLInputElement>(null)
  const timer = useRef(0)
  // not while the box is being typed in: the search kept is trimmed, and writing it back would eat the space after a pause
  useEffect(() => {
    if (document.activeElement !== box.current) setText(value)
  }, [value])
  useEffect(() => () => clearTimeout(timer.current), [])
  return (
    <input
      ref={box}
      className="search"
      type="search"
      placeholder={placeholder}
      aria-label="Search"
      value={text}
      onChange={(e) => {
        const typed = e.target.value
        setText(typed)
        clearTimeout(timer.current)
        timer.current = window.setTimeout(() => onSearch(typed.trim()), 150)
      }}
    />
  )
}

type AddProps<R> = { cols: Column<R>[]; first?: string; ops: Op[]; onAdd: (f: NumberFilter) => void }
/** Column, comparison, value: adds a number filter. */
export function AddFilter<R>({ cols, first, ops, onAdd }: AddProps<R>) {
  const [picked, setPicked] = useState(first ?? '')
  const [op, setOp] = useState<Op>(ops[0])
  const [value, setValue] = useState('')
  const box = useRef<HTMLInputElement>(null)
  const usable = cols.filter((c) => !c.text && !c.noFilter)
  // the column stays picked while the list has it
  const key = usable.some((c) => c.key === picked) ? picked : (usable[0]?.key ?? '')
  const add = () => {
    const v = Number(value)
    if (!key || value.trim() === '' || !Number.isFinite(v)) return box.current?.focus()
    onAdd({ key, op, v })
    setValue('')
  }
  return (
    <div className="fadd">
      <span className="lab">Filter</span>
      <select aria-label="Column to filter on" value={key} onChange={(e) => setPicked(e.target.value)}>
        {usable.map((c) => (
          <option key={c.key} value={c.key}>
            {c.label}
          </option>
        ))}
      </select>
      <select aria-label="Comparison" value={op} onChange={(e) => setOp(e.target.value as Op)}>
        {ops.map((o) => (
          <option key={o} value={o}>
            {OPS[o].sign}
          </option>
        ))}
      </select>
      <input
        ref={box}
        className="fval"
        type="number"
        inputMode="numeric"
        placeholder="value"
        aria-label="Value"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && add()}
      />
      <button type="button" onClick={add}>
        Add
      </button>
    </div>
  )
}

/** A new filter replaces the one on the same column and comparison. */
export const addFilter = (filters: NumberFilter[], f: NumberFilter) => [...filters.filter((x) => !(x.key === f.key && x.op === f.op)), f]

type ToggleProps<V extends string> = { label: string; title?: string; value: V; options: [V, ReactNode, string?][]; onPick: (v: V) => void }
/** A row of joined buttons, one of them on. */
export function Toggle<V extends string>({ label, title, value, options, onPick }: ToggleProps<V>) {
  return (
    <div className="seg" role="group" aria-label={label}>
      <span className="lab" title={title}>
        {label}
      </span>
      {options.map(([v, text, hint]) => (
        <button key={v} type="button" className={v === value ? 'on' : ''} aria-pressed={v === value} title={hint} onClick={() => onPick(v)}>
          {text}
        </button>
      ))}
    </div>
  )
}

/** A count that changes as you filter. It keeps the room its largest value needs, so nothing beside it moves. */
export function Tally({ n, most }: { n: number; most: number }) {
  const text = (x: number) => x.toLocaleString('en-GB')
  return (
    <span className="n" style={{ minWidth: `${text(most).length}ch` }}>
      {text(n)}
    </span>
  )
}

type SetsProps = {
  label: string
  allTitle?: string
  /** most: how many layouts the category has without any filter. */
  sets: { key: string; label: string; title: string; n: number; most: number }[]
  picked: ReadonlySet<string>
  onPick: (picked: ReadonlySet<string>) => void
}
/** The list's categories, with how many layouts each would show. */
export function SetPicker({ label, allTitle, sets, picked, onPick }: SetsProps) {
  const click = (key: string) => (e: MouseEvent) => onPick(pickSet(picked, key, e.shiftKey || e.metaKey || e.ctrlKey))
  return (
    <div className="sets" role="group" aria-label={label}>
      <button type="button" className={picked.size ? '' : 'on'} aria-pressed={!picked.size} title={allTitle} onClick={() => onPick(new Set())}>
        All <Tally n={sets.reduce((sum, x) => sum + x.n, 0)} most={sets.reduce((sum, x) => sum + x.most, 0)} />
      </button>
      {sets.map((x) => (
        <button
          key={x.key}
          type="button"
          className={picked.has(x.key) ? 'on' : ''}
          aria-pressed={picked.has(x.key)}
          title={`${x.title}. Click for this one alone; Shift- or Cmd-click to add or remove it.`}
          onClick={click(x.key)}
        >
          {x.label} <Tally n={x.n} most={x.most} />
        </button>
      ))}
    </div>
  )
}

/** A filter in use; a click removes it. */
export function Chip({ title = 'Remove this filter', onRemove, children }: { title?: string; onRemove: () => void; children: ReactNode }) {
  return (
    <button type="button" className="chip" title={title} onClick={onRemove}>
      {children} ×
    </button>
  )
}

export function FilterChips<R>({ filters, column, onChange }: { filters: NumberFilter[]; column: Map<string, Column<R>>; onChange: (filters: NumberFilter[]) => void }) {
  return filters.map((f) => {
    const col = column.get(f.key)
    return (
      <Chip key={`${f.key}:${f.op}`} onRemove={() => onChange(filters.filter((x) => x !== f))}>
        {col?.pic && <Pic of={col.pic} size={13} />}
        {`${col?.label ?? f.key} ${OPS[f.op].sign} `}
        <b>{fmt(f.v)}</b>
      </Chip>
    )
  })
}
