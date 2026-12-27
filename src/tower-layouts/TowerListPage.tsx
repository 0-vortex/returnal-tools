import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AddFilter, Chip, FilterChips, SearchBox, SetPicker, Tally, Toggle, addFilter } from '~/layout-viewer/ListControls'
import { CopyButton, Frame, OpenAbout } from '~/layout-viewer/Frame'
import { LayoutTable, PAGE, columnWidths } from '~/layout-viewer/LayoutTable'
import { RoomCard } from '~/layout-viewer/RoomCard'
import { StepPicker } from '~/layout-viewer/StepPicker'
import { setHash, storage, usePrefs } from '~/layout-viewer/browser'
import { type Column, type Op, inOrder, withStep } from '~/layout-viewer/filters'
import { kindOf, named } from '~/layout-viewer/rooms'
import { RatingButtons } from './RatingButtons'
import { TOWER_ABOUT } from './about'
import {
  ALWAYS,
  ALWAYS_SHOWN,
  type Filters,
  GAP,
  type Lenient,
  MOST_FIRST,
  type MarksShown,
  ORBS,
  type Orb,
  type Scores,
  type TowerList,
  type TowerRow,
  filtersFromText,
  filtersToText,
  folderOf,
  matcher,
  rate,
  slotsOf,
  sortRows,
  towerColumns,
} from './list'
import { type LayoutMark, RATED_AS, type Ratings, mergeRatings, parseRatings, ratingsText, roomRating, short, useRatings } from './ratings'

// Older visits stored their last filters under this key: keep it.
const REMEMBERED = 'srv-tower-list'
const FILTER_OPS: Op[] = ['le', 'ge', 'eq']
const NEXT_MARK: Record<LayoutMark | '', LayoutMark | ''> = { '': 'pick', pick: 'reject', reject: '' }
const MARK_TEXT: Record<LayoutMark | '', string> = { '': '☆', pick: '★ pick', reject: '✕ reject' }

/** The filters in the address, else the last ones used; a first visit opens on phase 1's climb. */
function firstFilters(list: TowerList) {
  const address = window.location.hash.slice(1)
  return filtersFromText(list, address || (storage.get(REMEMBERED) ?? 'ph=p1'))
}
const count = (n: number) => n.toLocaleString('en-GB')

export function TowerListPage({ list }: { list: TowerList }) {
  const { ratings, set, change: changeRatings } = useRatings()
  const [f, setF] = useState(() => firstFilters(list))
  const [limit, setLimit] = useState(PAGE)
  const change = useCallback((patch: Partial<Filters>) => {
    setF((now) => ({ ...now, ...patch }))
    setLimit(PAGE)
  }, [])
  useEffect(() => {
    const text = filtersToText(f)
    setHash(text)
    storage.set(REMEMBERED, text)
  }, [f])
  useEffect(() => {
    const follow = () => change(filtersFromText(list, window.location.hash.slice(1)))
    window.addEventListener('hashchange', follow)
    return () => window.removeEventListener('hashchange', follow)
  }, [list, change])

  const { rooms, types, marks } = ratings
  const scores = useMemo(() => rate(list, ratings), [list, rooms, types])
  const all = useMemo(
    () =>
      towerColumns(list, scores, marks).map((c): Column<TowerRow> => {
        if (c.key === 's') {
          const link = (l: TowerRow) => (
            <a href={l.url} target="_blank" rel="noopener">
              {l.seed}
            </a>
          )
          return { ...c, cell: link }
        }
        if (c.key !== 'mark') return c
        const button = (l: TowerRow) => {
          const mark = marks[l.key] ?? ''
          return (
            <button type="button" className="markbtn" title="Cycle: pick, reject, none" onClick={() => set('marks', l.key, NEXT_MARK[mark])}>
              {MARK_TEXT[mark]}
            </button>
          )
        }
        return { ...c, cell: button }
      }),
    [list, scores, marks, set],
  )
  const column = useMemo(() => new Map(all.map((c) => [c.key, c])), [all])

  // the same columns in every phase: those that vary anywhere in the list
  const { shown, widths } = useMemo(() => {
    const plain = towerColumns(list, [], {})
    const shown = new Set(plain.filter((c) => ALWAYS_SHOWN.has(c.key) || list.rows.some((l) => c.get(l) !== c.get(list.rows[0]))).map((c) => c.key))
    // the widths don't wait for the ratings: those fit under their heading
    const measured = plain.filter((c) => shown.has(c.key)).map((c) => (c.key === 'rating' ? { ...c, show: () => '' } : c))
    return { shown, widths: columnWidths(measured, list.rows) }
  }, [list])
  const cols = useMemo(() => all.filter((c) => shown.has(c.key)), [all, shown])

  // the layouts the phase and orb picks keep: the type row comes from them
  const { phases, orb } = f
  const scope = useMemo(() => {
    const folder = folderOf(orb)
    const rows = list.rows.filter((l) => (!phases.size || phases.has(l.phase)) && l.folder === folder)
    // a column is shown only if it varies
    // the room types these climbs have, and their rooms
    const having = new Map<string, { climbs: number; rooms: Set<string> }>()
    for (const l of rows) {
      for (const t of new Set(l.types)) {
        const at = having.get(t)
        if (at) at.climbs++
        else having.set(t, { climbs: 1, rooms: new Set() })
      }
      l.types.forEach((t, k) => having.get(t)?.rooms.add(l.names[k]))
    }
    return { rows, types: [...having].filter(([t]) => !ALWAYS.has(t)).sort((a, b) => b[1].climbs - a[1].climbs) }
  }, [list, phases, orb])
  // the most each count can be, for the room it keeps
  const most = useMemo(() => {
    const phase = new Map<string, number>()
    const folder = new Map<string, number>()
    for (const l of list.rows) {
      phase.set(l.phase, (phase.get(l.phase) ?? 0) + 1)
      folder.set(l.folder, (folder.get(l.folder) ?? 0) + 1)
    }
    return { phase, folder }
  }, [list])

  const matches = useMemo(() => matcher(f, column, scores, marks), [f, column, scores, marks])
  const rows = useMemo(() => sortRows(list, list.rows.filter((l) => matches(l)), f.sort, column), [list, matches, f.sort, column])
  // what each button would give: picking another phase or orb drops the slot picks
  const { byPhase, byFolder } = useMemo(() => {
    const byPhase = new Map<string, number>()
    const byFolder = new Map<string, number>()
    for (const l of list.rows) {
      if (matches(l, { anyPhase: true, anyStep: true })) byPhase.set(l.phase, (byPhase.get(l.phase) ?? 0) + 1)
      if (matches(l, { anyOrb: true, anyStep: true })) byFolder.set(l.folder, (byFolder.get(l.folder) ?? 0) + 1)
    }
    return { byPhase, byFolder }
  }, [list, matches])

  const hidden = scope.rows.filter((l) => scores[l.i].score === null).length
  const excluded = [...Object.entries(types).filter(([, v]) => v === 'x').map(([t]) => `type ${t}`), ...Object.entries(rooms).filter(([, v]) => v === 'x').map(([n]) => short(n))]
  const filtered = f.numbers.length || f.q || f.marks || f.steps.size
  const importer = useRef<HTMLDialogElement>(null)

  return (
    <Frame
      here="tower"
      className="listpage towerpage"
      about={TOWER_ABOUT}
    >
      <div className="masthead">
        <h1>Tower layouts</h1>
        <SetPicker
          label="Phase"
          sets={list.phases.map((x) => ({ key: x.key, label: x.name, title: x.name, n: byPhase.get(x.key) ?? 0, most: most.phase.get(x.key) ?? 0 }))}
          picked={f.phases}
          onPick={(picked) => change({ phases: picked, steps: new Map() })}
        />
        <Toggle<Orb>
          label="SuperWeapon orb"
          title="The SuperWeapon room's orb decides which climbs a save loads: phase 1 by the first visit's orb, phases 2 and 3 by the third visit's"
          value={f.orb}
          options={ORBS.map((x) => [
            x.key,
            <>
              {x.label} <Tally n={byFolder.get(x.folder) ?? 0} most={most.folder.get(x.folder) ?? 0} />
            </>,
            x.title,
          ])}
          onPick={(next) => next !== f.orb && change({ orb: next, steps: new Map() })}
        />
      </div>
      <div className="work split">
        <div className="controls">
          <Toggle<MarksShown>
            label="Show"
            value={f.marks}
            options={[
              ['', 'all'],
              ['norejects', 'no rejects'],
              ['picks', 'picks only'],
            ]}
            onPick={(next) => change({ marks: next })}
          />
          <SearchBox value={f.q} placeholder="Search: seed, room, template" onSearch={(q) => change({ q })} />
          <AddFilter cols={cols} ops={FILTER_OPS} onAdd={(x) => change({ numbers: addFilter(f.numbers, x) })} />
          <span className="spacer" />
          <CopyButton text={() => ratingsText(ratings)} title="Your room ratings, exclusions, picks and notes as text, to paste in Discord">
            Copy my ratings
          </CopyButton>
          <button type="button" title="Read ratings text copied from Discord into this browser" onClick={() => importer.current?.showModal()}>
            Import ratings
          </button>
          <CopyButton text={() => window.location.href} title="Copy the address of this list with its filters">
            Copy link to this list
          </CopyButton>
        </div>
        <div className="chips">
          <p className="count" role="status">
            {`${count(rows.length)} of ${count(scope.rows.length)} layouts${hidden ? ` · ${count(hidden)} hidden by your exclusions` : ''}`}
          </p>
          <FilterChips filters={f.numbers} column={column} onChange={(numbers) => change({ numbers })} />
          {inOrder(f.steps).map(([i, name]) => (
            <Chip key={i} title={`Remove: ${name === GAP ? 'no room (the fork)' : name}`} onRemove={() => change({ steps: withStep(f.steps, i, name) })}>
              {`Step ${i + 1}: `}
              <b>{slotLabel(name)}</b>
            </Chip>
          ))}
          {excluded.length > 0 && (
            <span className="chip static" title="Layouts with one of these on the climb are hidden. Change it on the room's card or its type.">
              {'Excluded: '}
              <b>{excluded.join(', ')}</b>
            </span>
          )}
          {!!filtered && (
            <button type="button" className="ghost" onClick={() => change({ numbers: [], q: '', marks: '', steps: new Map() })}>
              Clear filters
            </button>
          )}
        </div>
        <details className="picker" open>
          <summary>
            <h2>Climb steps</h2>
          </summary>
          <div className="steps">
            <details className="types" open={Object.keys(types).length > 0}>
              <summary title="The share is how many of these climbs have a room of the type.">Rate whole room types</summary>
              <div className="typerow">
                {scope.types.map(([type, of]) => (
                  <span key={type} className="typeopt" title={`${type}: ${of.rooms.size} rooms, on ${count(of.climbs)} of ${count(scope.rows.length)} climbs. ✕ hides those layouts.`}>
                    <span className="nm">
                      {type} <span className="n">{`${Math.round((100 * of.climbs) / Math.max(1, scope.rows.length))}%`}</span>
                    </span>
                    <RatingButtons of={`every ${type} room`} value={types[type] ?? ''} onRate={(v) => set('types', type, v)} />
                  </span>
                ))}
              </div>
            </details>
            <ClimbSteps
              list={list}
              f={f}
              matches={matches}
              scores={scores}
              ratings={ratings}
              onPick={(i, name) => change({ steps: withStep(f.steps, i, name) })}
              onRate={(name, v) => set('rooms', name, v)}
            />
          </div>
        </details>
        <LayoutTable<TowerRow>
          label="Tower of Sisyphus layouts"
          widths={widths}
          cols={cols}
          rows={rows}
          limit={limit}
          sort={f.sort}
          empty={`No layout matches these filters${excluded.length ? ' and your exclusions' : ''}.`}
          url={(l) => l.url}
          onSort={(key) => change({ sort: { key, dir: f.sort.key === key ? (f.sort.dir > 0 ? -1 : 1) : MOST_FIRST.has(key) ? -1 : 1 } })}
          onMore={() => setLimit((n) => n + PAGE)}
        />
        <footer>
          <div className="note">Click a row to open its map in a new tab.</div>
          <div className="credit">
            Ratings stay in this browser until you copy them. <OpenAbout>About</OpenAbout>
          </div>
        </footer>
        <ImportRatings ref={importer} onImport={(text) => changeRatings((r) => mergeRatings(r, parseRatings(text)))} />
      </div>
    </Frame>
  )
}

const slotLabel = (name: string) => (name === GAP ? 'no room' : short(name))

type StepsProps = {
  list: TowerList
  f: Filters
  matches: (l: TowerRow, less?: Lenient) => boolean
  scores: Scores
  ratings: Ratings
  onPick: (i: number, name: string) => void
  onRate: (room: string, v: Ratings['rooms'][string]) => void
}
/** For each slot of one phase's climbs, the rooms it can hold, with how many layouts, and their ratings. */
function ClimbSteps({ list, f, matches, scores, ratings, onPick, onRate }: StepsProps) {
  const [prefs, savePrefs] = usePrefs()
  const one = f.phases.size === 1
  const slots = useMemo(
    () => (one ? slotsOf(list.rows.filter((l) => matches(l, { anyStep: true, excluded: true })), f.steps, scores) : []),
    [one, list, matches, f.steps, scores],
  )
  if (!one) {
    return <div className="hint">Pick one phase above to see its climb step by step, with the rooms each slot can hold.</div>
  }
  const cards = prefs.cards ?? true
  const steps = slots.map((s) => ({
    i: s.i,
    picked: s.picked,
    options: s.rooms.map(({ name, left, hidden }) => {
      const room = list.rooms.get(name)
      const says = `${count(left)} layout${left === 1 ? '' : 's'}${hidden ? ` · ${count(hidden)} hidden` : ''}`
      const title = name === GAP ? "No room on the climb here: the RoomAB starter forks, and the next slot's room is on one of its two branches" : `${named(name)} · ${room?.t ?? ''}`
      const own = ratings.rooms[name] ?? ''
      const rating = room ? roomRating(ratings, name, room.t) : ''
      const byType = room ? ratings.types[room.t] : ''
      return {
        name,
        n: left,
        label: slotLabel(name),
        title: cards ? title : `${title} · ${says}`,
        card: (
          <div key={name} className={['towercard', s.picked === name && 'on', rating && `r-${rating}`].filter(Boolean).join(' ')}>
            <button type="button" className="pickbtn" aria-pressed={s.picked === name} title={title} onClick={() => onPick(s.i, name)}>
              <span className="pic">{room ? <RoomCard shape={room.sh} labelled={false} kind={kindOf(room.t, name, room.lk)} w={104} h={64} /> : <Fork />}</span>
              <span className="nm">{slotLabel(name)}</span>
              <span className="n">{says}</span>
            </button>
            {room && <RatingButtons of={short(name)} value={own} onRate={(v) => onRate(name, v)} />}
            {room && !own && byType && <span className="inherit">{`type ${room.t}: ${RATED_AS[byType]}`}</span>}
          </div>
        ),
      }
    }),
  }))
  return (
    <StepPicker
      steps={steps}
      hint="Pick the room a slot holds to keep the layouts that have it there, and rate rooms on their cards: fast, slow, or ✕ to hide every layout that climbs through one. Grey steps are the same in every layout left."
      cards={cards}
      onCards={(on) => savePrefs({ cards: on })}
      onPick={onPick}
    />
  )
}

/** The slot a climb leaves off, where the start room forks. */
function Fork() {
  return (
    <svg width="104" height="64" viewBox="0 0 104 64" aria-hidden="true">
      <path d="M22 32 H46 L70 16 M46 32 L70 48" fill="none" stroke="var(--mist)" strokeWidth="2" strokeDasharray="5 4" />
    </svg>
  )
}

function ImportRatings({ ref, onImport }: { ref: React.RefObject<HTMLDialogElement | null>; onImport: (text: string) => void }) {
  const [text, setText] = useState('')
  return (
    <dialog
      ref={ref}
      className="importer"
      aria-labelledby="import-ratings"
      onClose={(e) => {
        const box = e.currentTarget
        if (box.returnValue === 'go') onImport(text)
        // the dialog keeps its last answer, and Esc doesn't set one: start each opening from nothing
        box.returnValue = ''
        setText('')
      }}
    >
      <h2 id="import-ratings">Import ratings</h2>
      <p className="hint">Paste ratings text copied with "Copy my ratings". It is added to yours; where both rate the same room, the pasted one wins.</p>
      <textarea rows={10} aria-label="Ratings text" value={text} onChange={(e) => setText(e.target.value)} />
      <form method="dialog" className="row">
        <button value="go">Import</button> <button value="cancel">Cancel</button>
      </form>
    </dialog>
  )
}
