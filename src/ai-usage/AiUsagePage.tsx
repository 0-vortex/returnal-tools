import { SiteBar } from '~/components/SiteBar'
import { SpendChart } from './SpendChart'
import {
  type Rate,
  type Sum,
  background,
  byCategory,
  byModel,
  byTool,
  count,
  longDay,
  money,
  prices,
  shortDay,
  tokensOf,
  tools,
  topSessions,
  total,
  updated,
} from './model'

const sessionsIn = (s: Sum) => `${s.sessions.size} session${s.sessions.size === 1 ? '' : 's'}`

function ToolKey({ tool }: { tool: string }) {
  return (
    <span className="key">
      <i className={`tool${tools.indexOf(tool)}`} />
      {tool}
    </span>
  )
}

/** A category's cost against the dearest one's, a part per tool. */
function Share({ s }: { s: Sum }) {
  const most = byCategory[0][1].cost
  let before = 0
  return (
    <svg className="share" width="100%" height="12" aria-hidden="true">
      {s.byTool.map((v, i) => {
        const x = before
        before += v
        return v > 0 && <rect key={tools[i]} className={`tool${i}`} x={`${(x / most) * 100}%`} width={`${(v / most) * 100}%`} height="12" />
      })}
    </svg>
  )
}

const Cost = ({ s }: { s: Sum }) => <b>{s.unpriced && !s.cost ? 'no price' : money(s.cost)}</b>

const KINDS = ['Input', 'Cache write, short', 'Cache write, long', 'Cache read', 'Output']
const kindHeadings = KINDS.map((k) => (
  <th key={k} scope="col">
    {k}
  </th>
))

const RATES: Rate[] = ['standard', 'long', 'fast', 'fast long']
function rateName(model: string, rate: Rate) {
  const over = `prompts over ${prices.over[model]?.toLocaleString('en-US')} tokens`
  return { standard: '', long: over, fast: 'Fast mode', 'fast long': `Fast mode, ${over}` }[rate]
}

/** $4, $0.20, $0.125 */
const price = (p: number) => `$${Number.isInteger(p) ? p : p.toFixed(Math.max(2, String(p).split('.')[1].length))}`

const SOURCES: Record<string, string> = { Claude: 'Anthropic', ChatGPT: 'OpenAI' }

export function AiUsagePage() {
  return (
    <>
      <SiteBar here="ai-usage" />
      <main tabIndex={-1} className="costs">
        <div className="band hero">
          <div className="wrap">
            <div className="top">
              <div>
                <h1>Returnal AI usage and token cost</h1>
                <p className="lede">What these tokens would have cost at API prices. Sessions used max/ultra subscriptions.</p>
              </div>
              <div className="kpis">
                <div className="kpi whole">
                  <b>{money(total.cost)}</b>
                  <span>
                    {sessionsIn(total)}, {shortDay(total.first)} to {shortDay(total.last)}
                  </span>
                </div>
                {tools.map((t) => {
                  const s = byTool.get(t)!
                  return (
                    <div key={t} className="kpi">
                      <b>{money(s.cost)}</b>
                      <span>
                        <ToolKey tool={t} />, {sessionsIn(s)}, {count(tokensOf(s))} tokens
                      </span>
                    </div>
                  )
                })}
              </div>
              <p className="small">Updated {longDay(updated)}</p>
            </div>
          </div>
        </div>

        <section className="band alt">
          <div className="wrap">
            <h2>Token cost over time</h2>
            <SpendChart />
          </div>
        </section>

        <section className="band">
          <div className="wrap">
            <h2>Token cost by category</h2>
            <table className="figures">
              <thead>
                <tr>
                  <th scope="col">Category</th>
                  <th scope="col" className="bars">
                    <span className="unseen">Share by tool</span>
                  </th>
                  <th scope="col">Sessions</th>
                  <th scope="col">Cost</th>
                </tr>
              </thead>
              <tbody>
                {byCategory.map(([name, s]) => (
                  <tr key={name}>
                    <th scope="row">{name}</th>
                    <td className="bars">
                      <Share s={s} />
                    </td>
                    <td>{s.sessions.size}</td>
                    <td>
                      <Cost s={s} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="band alt">
          <div className="wrap">
            <h2>Token usage and cost by model</h2>
            <div className="scroll" tabIndex={0} role="region" aria-label="Tokens and cost by model">
              <table className="figures">
                <thead>
                  <tr>
                    <th scope="col">Model</th>
                    <th scope="col" className="text">
                      Tool
                    </th>
                    {kindHeadings}
                    <th scope="col">Cost</th>
                  </tr>
                </thead>
                <tbody>
                  {byModel.map((m) => (
                    <tr key={m.model}>
                      <th scope="row">
                        {m.model}
                        {prices.estimates[m.model] && <span className="conf">estimate</span>}
                      </th>
                      <td className="text">
                        <ToolKey tool={m.tool} />
                      </td>
                      {m.kinds.map((n, i) => (
                        <td key={KINDS[i]}>{count(n)}</td>
                      ))}
                      <td>
                        <Cost s={m} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <section className="band">
          <div className="wrap">
            <h2>Most expensive AI sessions</h2>
            <div className="scroll" tabIndex={0} role="region" aria-label="Most expensive sessions">
              <table className="figures">
                <thead>
                  <tr>
                    <th scope="col">Session</th>
                    <th scope="col" className="text">
                      Tool
                    </th>
                    <th scope="col" className="text">
                      Category
                    </th>
                    <th scope="col" className="text">
                      Dates
                    </th>
                    <th scope="col">Tokens</th>
                    <th scope="col">Cost</th>
                  </tr>
                </thead>
                <tbody>
                  {topSessions.map((s) => (
                    <tr key={s.id}>
                      <th scope="row">{s.title ?? 'Untitled'}</th>
                      <td className="text">
                        <ToolKey tool={s.tool} />
                      </td>
                      <td className="text">{s.categories.join(', ')}</td>
                      <td className="text">{s.first === s.last ? shortDay(s.first) : `${shortDay(s.first)} to ${shortDay(s.last)}`}</td>
                      <td>{count(tokensOf(s))}</td>
                      <td>
                        <Cost s={s} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="small">Subagents count towards the session that started them.</p>
          </div>
        </section>

        <section className="band alt">
          <div className="wrap">
            <h2>API prices used</h2>
            <div className="sub">
              <p>
                Dollars per million tokens, from{' '}
                {Object.entries(prices.sources).map(([tool, url], i) => (
                  <span key={tool}>
                    {i > 0 && ' and '}
                    <a href={url} rel="noopener">
                      {SOURCES[tool] ?? tool}
                    </a>
                  </span>
                ))}
                , checked {longDay(prices.checked)}. Each response counts once, and past days keep the prices they were counted at.
              </p>
              {Object.entries(prices.estimates).map(([model, like]) => (
                <p key={model}>
                  {model}, which checks Codex's approval requests, has no published price. OpenAI says it{' '}
                  <a href="https://alignment.openai.com/auto-review" rel="noopener">
                    uses {like}
                  </a>
                  , so its cost is an estimate at that model's price.
                </p>
              ))}
            </div>
            <div className="scroll" tabIndex={0} role="region" aria-label="Prices used">
              <table className="figures">
                <thead>
                  <tr>
                    <th scope="col">Model</th>
                    {kindHeadings}
                  </tr>
                </thead>
                <tbody>
                  {byModel.flatMap(({ model }) =>
                    RATES.filter((rate) => prices.used[model]?.[rate]).map((rate) => (
                      <tr key={model + rate}>
                        <th scope="row">
                          {model}
                          {prices.estimates[model] && <span className="conf">estimate</span>}
                          {rate !== 'standard' && <span className="small"> {rateName(model, rate)}</span>}
                        </th>
                        {prices.used[model][rate]!.map((p, i) => (
                          <td key={KINDS[i]}>{p === null ? 'none' : price(p)}</td>
                        ))}
                      </tr>
                    )),
                  )}
                </tbody>
              </table>
            </div>
            <p className="small">Short cache writes last 5 minutes at Anthropic and 30 minutes at OpenAI; long ones 1 hour and 12 hours.</p>
            {background > 0 && (
              <>
                <h3 className="sh">What this leaves out</h3>
                <p className="sub">
                  At least {money(background)} of Claude Code's background calls. Its own running total counts them, but its transcripts don't list them,
                  so they can't be placed on a day or a session.
                </p>
              </>
            )}
          </div>
        </section>
      </main>

      <footer className="band foot">
        <div className="wrap">
          <p>Made by fans, not affiliated with Housemarque or Sony Interactive Entertainment. Logo and pictures are theirs, from the Returnal press kit.</p>
        </div>
      </footer>
    </>
  )
}
