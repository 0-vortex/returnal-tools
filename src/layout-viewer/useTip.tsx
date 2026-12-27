import { type PointerEvent, type ReactNode, type RefObject, useCallback, useLayoutEffect, useRef, useState } from 'react'

/** A hover card that follows the pointer inside a box and flips at the box's right and bottom edges. */
export function useTip(box: RefObject<HTMLElement | null>) {
  const card = useRef<HTMLDivElement>(null)
  const pointer = useRef<[number, number]>([0, 0])
  const [content, setContent] = useState<ReactNode>(null)

  const place = useCallback(() => {
    const el = card.current
    const around = box.current
    if (!el || !around) return
    const rect = around.getBoundingClientRect()
    let x = pointer.current[0] - rect.left + 14
    let y = pointer.current[1] - rect.top + 14
    if (x + el.offsetWidth > rect.width) x -= el.offsetWidth + 28
    if (y + el.offsetHeight > rect.height) y -= el.offsetHeight + 28
    // the box may scroll: the card is placed in its content
    el.style.left = `${Math.max(0, x) + around.scrollLeft}px`
    el.style.top = `${Math.max(0, y) + around.scrollTop}px`
  }, [box])
  // a new card is measured before it shows
  useLayoutEffect(place, [content, place])

  const show = useCallback((e: PointerEvent, what: ReactNode) => {
    pointer.current = [e.clientX, e.clientY]
    setContent(what)
  }, [])
  const move = useCallback(
    (e: PointerEvent) => {
      pointer.current = [e.clientX, e.clientY]
      place()
    },
    [place],
  )
  const hide = useCallback(() => setContent(null), [])
  const tip = content ? (
    <div ref={card} className="tip">
      {content}
    </div>
  ) : null
  return { tip, show, move, hide }
}
