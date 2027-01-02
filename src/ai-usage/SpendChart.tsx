import { useState } from 'react'
import { type Period, money, periods, tools, total } from './model'

/** Lines at round amounts, at most five of them above zero. */
function scale(max: number) {
  const pow = 10 ** Math.floor(Math.log10(max / 4 || 1))
  const step = [1, 2, 2.5, 5, 10].map((n) => n * pow).find((s) => s * 4 >= max) ?? max
  const lines = Math.ceil(max / step) || 1
  return { top: step * lines, ticks: Array.from({ length: lines + 1 }, (_, i) => step * i) }
}
const share = (v: number, of: number) => `${Math.round((v / of) * 1e4) / 100}%`

/** One day's or week's column, a part per tool from the bottom up. Sizes are attributes: the page's policy has no inline
 * styles. */
function Column({ p, top }: { p: Period; top: number }) {
  let under = 0
  return (
    <svg width="100%" height="100%">
      {p.byTool.map((v, i) => {
        under += v
        return v > 0 && <rect key={tools[i]} className={`tool${i}`} width="100%" y={share(top - under, top)} height={share(v, top)} />
      })}
    </svg>
  )
}

export function SpendChart() {
  const byDay = periods('day')
  const [unit, setUnit] = useState<'day' | 'week'>(byDay.length > 62 ? 'week' : 'day')
  const [picked, setPicked] = useState<string>()
  const list = unit === 'day' ? byDay : periods('week')
  const { top, ticks } = scale(Math.max(...list.map((p) => p.cost)))
  const shown = list.find((p) => p.key === picked) ?? list.reduce((a, b) => (b.cost > a.cost ? b : a))
  const every = Math.ceil(list.length / 14)
  const choose = (u: 'day' | 'week') => () => {
    setUnit(u)
    setPicked(undefined)
  }
  return (
    <div className="spend">
      <div className="spendhead">
        {/* the day under the pointer, the dearest one until then; the table has them all */}
        <p className="reading">
          <b>{money(shown.cost)}</b> {shown.long}
          <span>
            {tools.map((t, i) => (
              <span key={t} className="key">
                <i className={`tool${i}`} />
                {t} {money(shown.byTool[i])}
              </span>
            ))}
          </span>
        </p>
        <div className="units" role="group" aria-label="Show the cost by">
          <button type="button" aria-pressed={unit === 'day'} onClick={choose('day')}>
            Day
          </button>
          <button type="button" aria-pressed={unit === 'week'} onClick={choose('week')}>
            Week
          </button>
        </div>
      </div>
      <div className="plot" role="img" aria-label={`Cost by ${unit}, ${list[0].name} to ${list[list.length - 1].name}. The table below has every ${unit}.`}>
        <svg className="grid" width="100%" height="100%">
          {ticks.map((v) => (
            <g key={v}>
              <line x1="0" x2="100%" y1={share(top - v, top)} y2={share(top - v, top)} />
              <text y={share(top - v, top)} dy="-5">
                ${v.toLocaleString('en-US')}
              </text>
            </g>
          ))}
        </svg>
        <div className="cols">
          {list.map((p, i) => (
            <div key={p.key} className={p === shown ? 'col now' : 'col'} onPointerEnter={() => setPicked(p.key)}>
              <Column p={p} top={top} />
              <span className={i % (every * 3) ? 'wide' : undefined}>{i % every === 0 && p.name}</span>
            </div>
          ))}
        </div>
      </div>
      <details className="codes">
        <summary>Show as a table</summary>
        <div className="spendtable" tabIndex={0} role="region" aria-label={`Cost by ${unit}`}>
          <table className="figures">
            <thead>
              <tr>
                <th scope="col">{unit === 'day' ? 'Day' : 'Week of'}</th>
                {tools.map((t) => (
                  <th key={t} scope="col">
                    {t}
                  </th>
                ))}
                <th scope="col">Total</th>
              </tr>
            </thead>
            <tbody>
              {list.map((p) => (
                <tr key={p.key}>
                  <th scope="row">{p.name}</th>
                  {p.byTool.map((v, i) => (
                    <td key={tools[i]}>{money(v)}</td>
                  ))}
                  <td>{money(p.cost)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row">Total</th>
                {total.byTool.map((v, i) => (
                  <td key={tools[i]}>{money(v)}</td>
                ))}
                <td>{money(total.cost)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </details>
    </div>
  )
}
