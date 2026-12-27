import { RATINGS, type Rating } from './ratings'

/** Unrated, fast, slow, excluded. */
export function RatingButtons({ of, value, onRate }: { of: string; value: Rating; onRate: (r: Rating) => void }) {
  return (
    <span className="rates" role="group" aria-label={`Rating of ${of}`}>
      {RATINGS.map((r) => (
        <button
          key={r.value}
          type="button"
          className={`rate r-${r.value || 'none'}${value === r.value ? ' on' : ''}`}
          title={`${of}: ${r.says}`}
          aria-pressed={value === r.value}
          onClick={() => onRate(r.value)}
        >
          {r.sign}
        </button>
      ))}
    </span>
  )
}
