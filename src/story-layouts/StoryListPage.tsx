import { useCallback, useEffect, useMemo, useState } from 'react'
import { AddFilter, Chip, FilterChips, SearchBox, SetPicker, Toggle, addFilter } from '~/layout-viewer/ListControls'
import { CopyButton, Frame, OpenAbout } from '~/layout-viewer/Frame'
import { LayoutTable, PAGE, columnWidths } from '~/layout-viewer/LayoutTable'
import { RoomCard } from '~/layout-viewer/RoomCard'
import { type Step, StepPicker } from '~/layout-viewer/StepPicker'
import { setHash, storage, usePrefs } from '~/layout-viewer/browser'
import { type Op, inOrder, withStep } from '~/layout-viewer/filters'
import { kindOf, named } from '~/layout-viewer/rooms'
import { BOARD_URL, LAWYERBODOH_URL, STORY_ABOUT } from './about'
import { short } from './biome'
import {
  type Filters,
  MOST_FIRST,
  type StoryList,
  type StoryRow,
  USUAL,
  type Where,
  filtersFromText,
  filtersToText,
  groupName,
  groupOf,
  isMixed,
  isNewGamePlus,
  matcher,
  rowUrl,
  sortRows,
  storyColumns,
} from './list'
import { TRIPS, type Trip } from './sunface'

// Older visits stored their last filters under this key: keep it.
const REMEMBERED = 'srv-list'
const FILTER_OPS: Op[] = ['ge', 'le', 'eq']
const TOWER_TITLE =
  "Derelict Citadel's central tower: fast with the lower floor CI_CentralTower_Floor_05 (6 grapple hooks and a floater), slow with Floor_06 (1 and 1). A reading not checked in game."

const TRIP_TITLE = "The trips of SpeedrunKit 0.18.0's sunface run, after the first Ophion kill. Each shows the 50 shortest layouts per biome and story state that it draws from."
/** What a change of category leaves behind: the picks inside the one before. */
const AFRESH = { steps: new Map(), biome: '' }

export function StoryListPage({ list }: { list: StoryList }) {
  // the address holds the filters, so a filtered list is a link; without any, the last ones used
  const [f, setF] = useState(() => filtersFromText(list, window.location.hash.slice(1) || storage.get(REMEMBERED) || ''))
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

  const all = useMemo(() => {
    const seed = (l: StoryRow) => (
      <a href={rowUrl(l, f.trip)} target="_blank" rel="noopener">
        {l.s}
      </a>
    )
    return storyColumns(list, f.where, f.trip || undefined).map((c) => (c.key === 's' ? { ...c, cell: seed } : c))
  }, [list, f.where, f.trip])
  const url = useCallback((l: StoryRow) => rowUrl(l, f.trip), [f.trip])
  const column = useMemo(() => new Map(all.map((c) => [c.key, c])), [all])
  const { rows, sets } = useMemo(() => {
    const matches = matcher(f, column)
    const n = list.sets.map(() => 0)
    for (const l of list.rows) if (matches(l, { anySet: true })) n[l.c]++
    return {
      rows: sortRows(list, list.rows.filter((l) => matches(l)), f.sort, column),
      sets: list.sets.map((x, k) => ({ ...x, n: n[k], most: list.rows.filter((l) => l.c === k).length })),
    }
  }, [list, f, column])

  // the same columns, as wide, in every category
  const widths = useMemo(() => columnWidths(all, list.rows), [list, all])
  const pool = useMemo(() => list.rows.filter((l) => (!f.sets.size || f.sets.has(l.set)) && (!f.biome || l.slug === f.biome)), [list, f.sets, f.biome])
  const asksTower = !!f.tower || pool.some((l) => l.tw)
  const asksTrip = !!f.trip || pool.some((l) => l.sun)
  const grouped = !f.sets.size || rows.some((l) => groupOf(list, l) !== groupOf(list, rows[0]))
  // the route steps belong to one biome of one category: a first visit, or a biome of New Game+
  const at = f.sets.size === 1 ? list.sets.findIndex((x) => f.sets.has(x.key)) : -1
  const plus = at >= 0 && isNewGamePlus(list.sets[at])
  const biomeAt = at < 0 ? -1 : plus ? list.biomes.findIndex((b) => b.slug === f.biome) : list.sets[at].b
  const filtered = f.numbers.length || f.steps.size || f.q || f.tower || f.trip || f.biome
  // the shortest trips first, until another column is picked
  const pickTrip = (trip: Filters['trip']) =>
    change({ trip, sort: trip && f.sort.key === USUAL.key ? { key: 'sunTrip', dir: 1 } : !trip && f.sort.key === 'sunTrip' ? USUAL : f.sort })

  return (
    <Frame
      here="story"
      className="listpage"
      about={STORY_ABOUT}
    >
      <div className="masthead">
        <h1>Story layouts</h1>
        <SetPicker label="Category" allTitle="Every category, one after the other" sets={sets} picked={f.sets} onPick={(picked) => change({ sets: picked, ...AFRESH })} />
      </div>
      <div className="work split">
        <div className="controls">
          <Toggle<Where>
            label="Count"
            value={f.where}
            options={[
              ['route', 'on the route'],
              ['layout', 'in the whole layout'],
            ]}
            onPick={(where) => change({ where })}
          />
          <SearchBox value={f.q} placeholder="Search: seed, room, template, story flag" onSearch={(q) => change({ q })} />
          <AddFilter cols={all} first="maxhealth" ops={FILTER_OPS} onAdd={(x) => change({ numbers: addFilter(f.numbers, x) })} />
          <span className="spacer" />
          <CopyButton text={() => window.location.href} title="Copy the address of this list with its filters, to share it or come back to it">
            Copy link to this list
          </CopyButton>
        </div>
        <div className="chips">
          <p className="count" role="status">
            {`${rows.length.toLocaleString('en-GB')} of ${pool.length.toLocaleString('en-GB')} layouts`}
          </p>
          {(f.numbers.length > 0 || f.steps.size > 0 || f.biome || f.tower) && (
            <div className="picks">
              <FilterChips filters={f.numbers} column={column} onChange={(numbers) => change({ numbers })} />
              {inOrder(f.steps).map(([i, name]) => (
                <Chip key={i} title={`Remove: ${name}`} onRemove={() => change({ steps: withStep(f.steps, i, name) })}>
                  {`Step ${i + 1}: `}
                  <b>{short(name)}</b>
                </Chip>
              ))}
              {f.biome && (
                <Chip onRemove={() => change(AFRESH)}>
                  {'Biome: '}
                  <b>{list.biomes.find((b) => b.slug === f.biome)?.name}</b>
                </Chip>
              )}
              {f.tower && (
                <Chip onRemove={() => change({ tower: '' })}>
                  {'Central tower: '}
                  <b>{f.tower}</b>
                </Chip>
              )}
            </div>
          )}
          {!!filtered && (
            <button type="button" className="ghost" onClick={() => change({ numbers: [], q: '', tower: '', trip: '', sort: f.sort.key === 'sunTrip' ? USUAL : f.sort, ...AFRESH })}>
              Clear filters
            </button>
          )}
          <span className="spacer" />
          {asksTrip && (
            <Toggle<'' | Trip>
              label="Sunface run"
              title={TRIP_TITLE}
              value={f.trip}
              options={[['', 'any'], ...TRIPS.map((t): [Trip, string, string] => [t.key, t.label, t.title])]}
              onPick={pickTrip}
            />
          )}
          {asksTower && (
            <Toggle<Filters['tower']>
              label="Central tower"
              title={TOWER_TITLE}
              value={f.tower}
              options={[
                ['', 'any'],
                ['fast', 'fast'],
                ['slow', 'slow'],
              ]}
              onPick={(tower) => change({ tower })}
            />
          )}
        </div>
        <details className="picker" open>
          <summary>
            <h2>Route steps</h2>
          </summary>
          <div className="steps">
            {biomeAt >= 0 ? (
              <RouteSteps list={list} at={at} biomeAt={biomeAt} f={f} matches={matcher(f, column)} onPick={(i, name) => change({ steps: withStep(f.steps, i, name) })} />
            ) : (
              <>
                <p className="hint">Pick a biome to choose its route room by room.</p>
                <div className="choices">
                  {plus
                    ? list.biomes.map((b) => (
                        <button key={b.slug} type="button" onClick={() => change({ ...AFRESH, biome: b.slug })}>
                          {b.name}
                        </button>
                      ))
                    : sets
                        .filter((x) => !isMixed(x))
                        .map((x) => (
                          <button key={x.key} type="button" title={x.title} onClick={() => change({ sets: new Set([x.key]), ...AFRESH })}>
                            {x.label}
                          </button>
                        ))}
                </div>
              </>
            )}
          </div>
        </details>
        <LayoutTable<StoryRow>
          label="Story layouts"
          widths={widths}
          cols={all}
          rows={rows}
          limit={limit}
          sort={f.sort}
          empty="No layout matches these filters."
          group={grouped ? { of: (l) => groupOf(list, l), name: (l) => groupName(list, l) } : undefined}
          url={url}
          onSort={(key) => change({ sort: { key, dir: f.sort.key === key ? (f.sort.dir > 0 ? -1 : 1) : MOST_FIRST.has(key) ? -1 : 1 } })}
          onMore={() => setLimit((n) => n + PAGE)}
        />
        <footer>
          <div className="note">{`Counts are ${f.where === 'route' ? 'for the route' : 'for the whole layout'}. Click a row to open its map in a new tab.`}</div>
          <div className="credit">
            Inspired by{' '}
            <a href={LAWYERBODOH_URL} target="_blank" rel="noopener">
              lawyerbodoh
            </a>
            's{' '}
            <a href={BOARD_URL} target="_blank" rel="noopener">
              board of Overgrown Ruins rooms
            </a>
            , mapped by hand in game. <OpenAbout>Credits</OpenAbout>
          </div>
        </footer>
      </div>
    </Frame>
  )
}

type StepsProps = { list: StoryList; at: number; biomeAt: number; f: Filters; matches: ReturnType<typeof matcher>; onPick: (i: number, name: string) => void }
/** lawyerbodoh's board as a filter: for each step of the route, the rooms a run can meet there, with how many layouts. */
function RouteSteps({ list, at, biomeAt, f, matches, onPick }: StepsProps) {
  const [prefs, savePrefs] = usePrefs()
  const biome = list.biomes[biomeAt]
  const pool = list.rows.filter((l) => l.c === at && l.b === biomeAt && matches(l, { skipStep: 'all' }))
  const length = pool.reduce((most, l) => Math.max(most, l.names.length), 0)
  const steps: Step[] = []
  for (let i = 0; i < length; i++) {
    const layouts = new Map<string, number>()
    for (const l of pool) if (l.names[i] !== undefined && matches(l, { skipStep: i })) layouts.set(l.names[i], (layouts.get(l.names[i]) ?? 0) + 1)
    const picked = f.steps.get(i)
    if (picked !== undefined && !layouts.has(picked)) layouts.set(picked, 0)
    if (!layouts.size) break
    steps.push({
      i,
      picked,
      options: [...layouts]
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
        .map(([name, n]) => {
          const id = biome.names.indexOf(name)
          const type = biome.types[id]
          const title = `${named(name)}${type ? ` · ${type}` : ''}`
          return {
            name,
            n,
            title,
            label: short(name),
            card: (
              <button key={name} type="button" className={`opt cardopt${picked === name ? ' on' : ''}`} aria-pressed={picked === name} title={title} onClick={() => onPick(i, name)}>
                <span className="pic">
                  <RoomCard shape={biome.thumbs[id]} labelled={false} kind={kindOf(type ?? '', name, biome.lk[id])} w={104} h={72} />
                </span>
                <span className="nm">{short(name)}</span>
                <span className="n">{`${n} layout${n === 1 ? '' : 's'}`}</span>
              </button>
            ),
          }
        }),
    })
  }
  return (
    <StepPicker
      steps={steps}
      hint="Pick the room a run meets at a step to keep the layouts that go that way. Grey steps are the same in every layout left."
      cards={prefs.cards ?? true}
      onCards={(cards) => savePrefs({ cards })}
      onPick={onPick}
    />
  )
}
