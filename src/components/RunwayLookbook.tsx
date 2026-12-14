import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import type { Product } from '../types'
import Price from './Price'
import ProductImage from './ProductImage'
import { usePrefersReducedMotion } from '../lib/usePrefersReducedMotion'

/*
 * Runway lookbook: the looks queue up in depth across the stage, smaller and
 * softer the further back they stand. Scrolling walks the front look off to
 * the right while the queue steps forward; the counter rolls over and the
 * rail beside the stage glides to that look's pieces.
 *
 * Adapted from "Runway Fashion Lookbook Carousel" by kedhareswer on 21st.dev
 * (https://21st.dev/@kedhareswer/components/runway-lookbook). Changes for
 * MEBFACTORY: our own navbar and fonts instead of its built-in header and
 * embedded font, the store's colors, photo cards instead of cut-out figures
 * (our product shots are rectangular), real product links in the rail, no
 * endless loop, a still list for shoppers who ask for reduced motion, and
 * windowing so it stays fast with hundreds of looks.
 *
 * Speed: only the looks near the front are in the page at any moment (two
 * that have walked off plus the queue behind, ~11 cards) and only the rail
 * cards around the current look, so a 200-product runway costs about the
 * same as a 6-look one. One number, the position, drives everything:
 * ScrollTrigger maps the page scroll to it and each frame writes straight to
 * the mounted cards' transforms, without re-rendering React.
 */

gsap.registerPlugin(ScrollTrigger)

export interface Look {
  // Stable key: a product id, or the look's title.
  id: string
  title: string
  // School label shown under the title, e.g. "University of Florida".
  school?: string
  image?: string
  alt: string
  pieces: Product[]
}

// #region queue geometry
// Slot -1 has walked off right, 0 is the front, 1-6 wait behind. x is the
// card's centre and feet its bottom edge, as fractions of the stage; h is its
// height and blur its softness as fractions of the stage height.
const SLOTS = [
  { x: 1.28, feet: 0.93, h: 0.74, blur: 0, alpha: 0 },
  { x: 0.7, feet: 0.9, h: 0.74, blur: 0, alpha: 1 },
  { x: 0.44, feet: 0.8, h: 0.54, blur: 0.0022, alpha: 1 },
  { x: 0.3, feet: 0.73, h: 0.4, blur: 0.0065, alpha: 0.92 },
  { x: 0.21, feet: 0.69, h: 0.31, blur: 0.011, alpha: 0.72 },
  { x: 0.14, feet: 0.665, h: 0.25, blur: 0.016, alpha: 0.45 },
  { x: 0.09, feet: 0.65, h: 0.21, blur: 0.021, alpha: 0.2 },
  { x: 0.06, feet: 0.64, h: 0.18, blur: 0.026, alpha: 0 },
]
// Drift: one look every 4.5s, holding still for 1.5s after a swipe.
const DRIFT_MS = 4500
const DRIFT_REST_MS = 1500
// Holding an arrow: after 300ms the looks float that way, building up to
// 10 looks a second.
const HOLD_DELAY_MS = 300
const HOLD_MAX_SPEED = 10
// On narrow stages the queue tucks left and the cards shrink to fit.
const NARROW_X = [1.3, 0.6, 0.33, 0.22, 0.15, 0.1, 0.06, 0.03]
// Cards are 3:4 photos.
const CARD_RATIO = 0.75
// Which looks are in the page: from 2 behind the position (walking off) to
// the last slot that is still visible.
const WINDOW_BEHIND = 2
const WINDOW_AHEAD = SLOTS.length - 1

function pose(d: number, w: number, h: number) {
  const narrow = w < 0.9 * h
  const k = narrow ? Math.min(1, w / (0.8 * h)) : 1
  const s = Math.max(-1, Math.min(SLOTS.length - 2, d)) + 1
  const i = Math.min(SLOTS.length - 2, Math.floor(s))
  const t = s - i
  const a = SLOTS[i]
  const b = SLOTS[i + 1]
  const mix = (p: number, q: number) => p + (q - p) * t
  const base = SLOTS[1].h * h * k
  return {
    base,
    x: (narrow ? mix(NARROW_X[i], NARROW_X[i + 1]) : mix(a.x, b.x)) * w,
    y: mix(a.feet, b.feet) * h,
    scale: (mix(a.h, b.h) * h * k) / base,
    blur: mix(a.blur, b.blur) * h,
    alpha: mix(a.alpha, b.alpha),
  }
}

// Rail layout: each look's pieces share the rail's full height (two pieces
// get half each, one piece all of it), so at rest only the current look's
// cards show and nothing of the next one peeks in. Returns each card's top
// and height, where each look's group starts, and the total length.
function railStops(counts: number[], railH: number, gap: number) {
  const tops: number[] = []
  const heights: number[] = []
  const groups: number[] = []
  let y = 0
  for (const n of counts) {
    groups.push(y)
    const cardH = (railH - gap * (n - 1)) / Math.max(1, n)
    for (let j = 0; j < n; j++) {
      tops.push(y)
      heights.push(cardH)
      y += cardH + gap
    }
  }
  return { tops, heights, groups, total: y }
}

// How far the rail has scrolled at position `pos`, gliding between groups.
function railScroll(pos: number, groups: number[], total: number) {
  if (!groups.length) return 0
  const p = Math.max(0, Math.min(groups.length - 1, pos))
  const i = Math.floor(p)
  const t = p - i
  const from = groups[i]
  const to = i + 1 < groups.length ? groups[i + 1] : total
  return from + (to - from) * t
}
// #endregion

// One digit of the counter; when it changes the new one rolls up.
function Digit({ ch }: { ch: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const first = useRef(true)
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    if (!ref.current) return
    const tw = gsap.fromTo(ref.current, { yPercent: 105 }, { yPercent: 0, duration: 0.45, ease: 'power3.out' })
    return () => void tw.kill()
  }, [ch])
  return (
    <span className="block h-[1.1em] overflow-hidden leading-[1.1em]">
      <span ref={ref} className="block">
        {ch}
      </span>
    </span>
  )
}

const pad = (n: number, width = 2) => String(n).padStart(width, '0')

interface Props {
  looks: Look[]
  title: string
  kicker?: string
  blurb?: string
  // 'h1' for the page's first runway, 'h2' after.
  headingLevel?: 'h1' | 'h2'
  // 'look' shows "Look 03"; 'count' shows "03 / 20" (for long product runs).
  counter?: 'look' | 'count'
  // 'scroll': the page scroll walks the runway (the stage pins while it
  // does). 'swipe': the stage scrolls by like any section, and shoppers
  // drag or swipe sideways (or use the arrows) to walk it.
  mode?: 'scroll' | 'swipe'
  // 'swipe' mode only: keep floating slowly from look to look on its own,
  // in the direction of the shopper's last swipe.
  drift?: boolean
  // Scroll per look, as a fraction of the stage height ('scroll' mode).
  scrollPerLook?: number
  // Extra controls under the title (e.g. school filter buttons).
  controls?: ReactNode
  ariaLabel?: string
}

export default function RunwayLookbook(props: Props) {
  const reduced = usePrefersReducedMotion()
  return reduced ? <StillLookbook {...props} /> : <Runway {...props} />
}

function Runway({
  looks,
  title,
  kicker = 'The lookbook',
  blurb,
  headingLevel = 'h1',
  counter = 'look',
  mode = 'scroll',
  drift = false,
  scrollPerLook = 0.6,
  controls,
  ariaLabel = 'Lookbook',
}: Props) {
  const count = looks.length
  const steps = Math.max(0, count - 1)
  const trackRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const railRef = useRef<HTMLDivElement>(null)
  // Mounted cards only, keyed by look index / rail card index.
  const figRefs = useRef(new Map<number, HTMLDivElement>())
  const cardRefs = useRef(new Map<number, HTMLAnchorElement>())
  const pos = useRef(0)
  // Where the position is heading; each frame eases pos toward it.
  const target = useRef(0)
  const trigger = useRef<ScrollTrigger | null>(null)
  // h is the height the queue is laid out in and yShift moves it down the
  // stage; on wide stages that's the whole stage, on phones the gap
  // between the heading and the info below.
  const size = useRef({ w: 1, h: 1, yShift: 0, railH: 1 })
  const headRef = useRef<HTMLDivElement>(null)
  const infoRef = useRef<HTMLDivElement>(null)
  const [index, setIndex] = useState(0)
  const [narrow, setNarrow] = useState(false)
  const [base, setBase] = useState(0)

  const counts = useMemo(() => looks.map((lk) => lk.pieces.length), [looks])

  const render = useCallback(() => {
    const { w, h, yShift, railH } = size.current
    const p = pos.current
    for (const [i, el] of figRefs.current) {
      const d = i - p
      const q = pose(d, w, h)
      el.style.transform = `translate3d(${q.x.toFixed(2)}px,${(q.y + yShift).toFixed(2)}px,0) scale(${q.scale.toFixed(4)})`
      el.style.filter = q.blur > 0.15 ? `blur(${(q.blur / q.scale).toFixed(2)}px)` : 'none'
      el.style.opacity = q.alpha.toFixed(3)
      el.style.visibility = q.alpha < 0.01 ? 'hidden' : 'visible'
      el.style.zIndex = String(Math.round(400 - d * 40))
    }
    const stops = railStops(counts, railH, 4)
    const scroll = railScroll(p, stops.groups, stops.total)
    for (const [c, el] of cardRefs.current) {
      el.style.height = `${stops.heights[c]}px`
      el.style.transform = `translate3d(0,${(stops.tops[c] - scroll).toFixed(2)}px,0)`
    }
    const now = Math.max(0, Math.min(count - 1, Math.round(p)))
    setIndex((prev) => (prev === now ? prev : now))
  }, [count, counts])

  // Re-place cards after React mounts new ones into the window.
  useEffect(() => {
    render()
  }, [index, base, narrow, render])

  // Size: the queue is laid out in fractions of the stage.
  useEffect(() => {
    const stage = stageRef.current
    const track = trackRef.current
    if (!stage || !track) return
    const measure = () => {
      const isNarrow = track.clientWidth < 768
      setNarrow(isNarrow)
      const w = stage.clientWidth
      let h = stage.clientHeight
      let yShift = 0
      const head = headRef.current
      const info = infoRef.current
      if (isNarrow && head && info) {
        // Phones: the photos fill the space between the heading and the
        // info block instead of running underneath them.
        const top = head.offsetTop + head.offsetHeight + 12
        const box = Math.max(160, info.offsetTop - 12 - top)
        // Lay out in a taller frame so the front card spans the box (its
        // top sits at 0.16 and its bottom at 0.9 of the frame), then
        // centre it in the box if it's narrower-limited.
        h = box / 0.74
        const cardH = pose(0, w, h).base
        yShift = top - 0.16 * h - (box - cardH) / 2
      }
      size.current = { w, h, yShift, railH: railRef.current?.clientHeight ?? stage.clientHeight }
      setBase(pose(0, w, h).base)
      render()
    }
    const ro = new ResizeObserver(measure)
    ro.observe(stage)
    ro.observe(track)
    // The heading and info change height with the look and the school
    // buttons; the photo box follows.
    if (headRef.current) ro.observe(headRef.current)
    if (infoRef.current) ro.observe(infoRef.current)
    return () => ro.disconnect()
  }, [render])

  // #region drift
  // Floating: +1 drifts forward, -1 back; set by the last swipe or arrow.
  const driftDir = useRef(1)
  const [playing, setPlaying] = useState(true)
  const driftOn = drift && mode === 'swipe' && playing && count > 1
  // Paused while the pointer rests on the pieces or controls (so they can
  // be clicked), while a control has keyboard focus, and off screen.
  const hoverPause = useRef(false)
  const focusPause = useRef(false)
  const onScreen = useRef(false)
  // Hold still for a moment after the shopper moves it themselves.
  const lastTouch = useRef(0)
  const driftLeg = useRef<{ from: number; u: number } | null>(null)
  const touched = (dir?: number) => {
    lastTouch.current = performance.now()
    driftLeg.current = null
    if (dir) driftDir.current = dir > 0 ? 1 : -1
  }

  useEffect(() => {
    const track = trackRef.current
    if (!track) return
    const io = new IntersectionObserver(([e]) => {
      onScreen.current = e.isIntersecting
    })
    io.observe(track)
    return () => io.disconnect()
  }, [])
  // #endregion

  // Press and hold an arrow: after a short hold the looks float that way,
  // faster the longer it's held.
  const hold = useRef<{ dir: number; start: number; active: boolean } | null>(null)
  // When the last hold ended, so the click that follows its release isn't
  // also counted as a one-look tap.
  const holdEndedAt = useRef(0)

  // Each frame, ease the position toward its target and redraw.
  useEffect(() => {
    const tick = (_t: number, dt: number) => {
      const h = hold.current
      if (h) {
        const held = performance.now() - h.start
        if (held > HOLD_DELAY_MS) {
          h.active = true
          driftLeg.current = null
          // Looks per second: starts at a brisk walk and builds up.
          const speed = Math.min(HOLD_MAX_SPEED, 1.5 + 4 * ((held - HOLD_DELAY_MS) / 1000))
          const p = Math.max(0, Math.min(steps, pos.current + (h.dir * speed * dt) / 1000))
          pos.current = target.current = p
          render()
          return
        }
      }
      // Drift: glide one look every DRIFT_MS, easing in and out so each
      // look lingers at the front before the next floats up. Turns
      // around at either end.
      const canDrift =
        driftOn &&
        !drag.current &&
        !hoverPause.current &&
        !focusPause.current &&
        onScreen.current &&
        performance.now() - lastTouch.current > DRIFT_REST_MS &&
        Math.abs(pos.current - Math.round(pos.current)) < 0.01
      if (canDrift || (driftOn && driftLeg.current && !drag.current && !hoverPause.current && !focusPause.current)) {
        let leg = driftLeg.current
        if (!leg) leg = driftLeg.current = { from: Math.round(pos.current), u: 0 }
        let to = leg.from + driftDir.current
        if (to < 0 || to > steps) {
          driftDir.current = -driftDir.current
          to = leg.from + driftDir.current
        }
        leg.u += dt / DRIFT_MS
        if (leg.u >= 1) {
          driftLeg.current = null
          pos.current = target.current = to
        } else {
          const e = leg.u - Math.sin(2 * Math.PI * leg.u) / (2 * Math.PI)
          pos.current = target.current = leg.from + (to - leg.from) * e
        }
        render()
        return
      }
      // A pause mid-glide settles on the nearest look.
      if (driftLeg.current) {
        driftLeg.current = null
        target.current = Math.round(pos.current)
      }
      const p = pos.current
      const goal = target.current
      const next = p + (goal - p) * (1 - Math.exp(-dt / 140))
      if (Math.abs(next - p) < 1e-4 && Math.abs(goal - p) < 1e-4) return
      pos.current = Math.abs(goal - next) < 1e-4 ? goal : next
      render()
    }
    gsap.ticker.add(tick)
    return () => gsap.ticker.remove(tick)
  }, [render, driftOn, steps])

  // 'scroll' mode: the page scroll walks the queue; letting go settles on
  // the nearest look.
  useEffect(() => {
    const track = trackRef.current
    if (mode !== 'scroll' || !track || count < 2) return
    const st = ScrollTrigger.create({
      trigger: track,
      start: 'top top',
      end: 'bottom bottom',
      snap: { snapTo: 1 / steps, duration: { min: 0.3, max: 0.8 }, delay: 0.1, ease: 'power2.inOut' },
      onUpdate: (self) => {
        target.current = self.progress * steps
      },
    })
    target.current = st.progress * steps
    pos.current = target.current
    trigger.current = st
    // Runways stacked on one page: positions below this one moved.
    ScrollTrigger.refresh()
    render()
    return () => {
      st.kill()
      trigger.current = null
    }
  }, [mode, count, steps, render])

  const clampLook = (p: number) => Math.max(0, Math.min(steps, p))
  const go = (i: number) => {
    target.current = clampLook(i)
  }
  // One look on from where the runway is heading, so quick taps add up.
  const startHold = (e: PointerEvent, dir: number) => {
    if (e.button !== 0) return
    hold.current = { dir, start: performance.now(), active: false }
    // Released anywhere (the finger may slide off the button).
    const end = () => {
      window.removeEventListener('pointerup', end)
      window.removeEventListener('pointercancel', end)
      const h = hold.current
      hold.current = null
      if (!h?.active) return
      holdEndedAt.current = performance.now()
      // Settle on the next look in the held direction, then drift on that way.
      touched(h.dir)
      go(h.dir > 0 ? Math.ceil(pos.current - 0.05) : Math.floor(pos.current + 0.05))
    }
    window.addEventListener('pointerup', end)
    window.addEventListener('pointercancel', end)
  }
  const step = (by: number) => {
    touched(by)
    go(Math.round(target.current) + by)
  }

  // 'swipe' mode: dragging left to right walks the front look off to the
  // right and brings the next one forward; right to left brings it back.
  // Vertical moves are left to the page, so scrolling passes straight by.
  const drag = useRef<{
    x: number
    y: number
    start: number
    lastX: number
    lastT: number
    v: number
    active: boolean
  } | null>(null)
  // A drag shouldn't also count as a click on the card under it.
  const suppressClick = useRef(false)
  // Half the stage width of drag moves one look.
  const span = () => Math.max(200, size.current.w * 0.5)
  // A little give past the first and last look.
  const withGive = (p: number) => Math.max(-0.25, Math.min(steps + 0.25, p))

  const onPointerDown = (e: PointerEvent) => {
    if (mode !== 'swipe' || e.button !== 0) return
    suppressClick.current = false
    touched()
    drag.current = { x: e.clientX, y: e.clientY, start: pos.current, lastX: e.clientX, lastT: e.timeStamp, v: 0, active: false }
  }
  const onPointerMove = (e: PointerEvent) => {
    const d = drag.current
    if (!d) return
    const dx = e.clientX - d.x
    const dy = e.clientY - d.y
    if (!d.active) {
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return
      // Mostly vertical: it's a page scroll, not a swipe.
      if (Math.abs(dy) >= Math.abs(dx)) {
        drag.current = null
        return
      }
      d.active = true
      stageRef.current?.setPointerCapture(e.pointerId)
    }
    const dt = e.timeStamp - d.lastT
    if (dt > 0) d.v = (e.clientX - d.lastX) / dt
    d.lastX = e.clientX
    d.lastT = e.timeStamp
    // Follow the finger 1:1.
    const p = withGive(d.start + dx / span())
    pos.current = p
    target.current = p
    render()
  }
  const onPointerUp = () => {
    const d = drag.current
    drag.current = null
    if (!d?.active) return
    suppressClick.current = true
    // A quick flick carries on to the next look.
    const projected = pos.current + (d.v * 180) / span()
    const from = Math.round(d.start)
    const to = Math.max(from - 1, Math.min(from + 1, Math.round(projected)))
    // Drift on the way the shopper swiped.
    touched(Math.sign(pos.current - d.start))
    go(to)
  }

  // Trackpads: a sideways two-finger swipe walks the runway the same way.
  useEffect(() => {
    const stage = stageRef.current
    if (mode !== 'swipe' || !stage) return
    let settle: ReturnType<typeof setTimeout> | undefined
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return
      e.preventDefault()
      touched(-e.deltaX)
      const p = withGive(pos.current - e.deltaX / span())
      pos.current = p
      target.current = p
      render()
      clearTimeout(settle)
      settle = setTimeout(() => go(Math.round(pos.current)), 120)
    }
    stage.addEventListener('wheel', onWheel, { passive: false })
    return () => {
      stage.removeEventListener('wheel', onWheel)
      clearTimeout(settle)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, steps, render])

  // Bring look `i` to the front: scroll there in 'scroll' mode, walk there
  // in 'swipe' mode.
  const bringForward = (i: number) => {
    if (mode === 'swipe') {
      touched(i - pos.current)
      return go(i)
    }
    const st = trigger.current
    if (!st || !steps) return
    window.scrollTo({ top: st.start + (i / steps) * (st.end - st.start), behavior: 'smooth' })
  }

  const look = looks[index]
  const digits = counter === 'count' ? Math.max(2, String(count).length) : 2
  const number = pad(index + 1, digits)

  // Windowed lists: only what can be seen near the current position.
  const figStart = Math.max(0, index - WINDOW_BEHIND)
  const figEnd = Math.min(count - 1, index + WINDOW_AHEAD)
  const railLooks = { from: Math.max(0, index - 1), to: Math.min(count - 1, index + 2) }
  const railCards = useMemo(() => {
    const out: { card: number; look: number; product: Product }[] = []
    let card = 0
    looks.forEach((lk, li) => {
      lk.pieces.forEach((product) => {
        if (li >= railLooks.from && li <= railLooks.to) out.push({ card, look: li, product })
        card++
      })
    })
    return out
  }, [looks, railLooks.from, railLooks.to])

  const Heading = headingLevel

  return (
    <div
      ref={trackRef}
      className="relative"
      // 'scroll': pinned stage height + one stretch of scroll per look.
      style={{
        height: mode === 'scroll' ? `calc(var(--runway-h) * ${1 + steps * scrollPerLook})` : 'var(--runway-h)',
      }}
      onFocus={(e) => {
        focusPause.current = e.target instanceof HTMLElement && e.target.matches(':focus-visible')
      }}
      onBlur={() => {
        focusPause.current = false
      }}
      onKeyDown={(e) => {
        if (mode !== 'swipe') return
        if (e.key === 'ArrowRight') step(1)
        else if (e.key === 'ArrowLeft') step(-1)
      }}
      role="region"
      aria-roledescription="carousel"
      aria-label={ariaLabel}
    >
      <div className="sticky top-[var(--header-h)] flex h-[var(--runway-h)] overflow-hidden">
        <div
          ref={stageRef}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onClickCapture={(e) => {
            if (!suppressClick.current) return
            suppressClick.current = false
            e.preventDefault()
            e.stopPropagation()
          }}
          className={`relative min-w-0 flex-1 overflow-hidden ${
            mode === 'swipe' ? 'cursor-grab touch-pan-y select-none active:cursor-grabbing' : ''
          } bg-[linear-gradient(90deg,var(--color-bg),var(--color-hero)_62%,var(--color-paper))]`}
        >
          <div
            ref={headRef}
            className="pointer-events-none absolute left-[clamp(16px,3.4vw,44px)] right-4 top-[clamp(20px,4.5vh,44px)] z-[500]"
          >
            <div className={narrow ? '' : 'max-w-[min(420px,56%)]'}>
              <p className="label text-clay">{kicker}</p>
              <Heading className="mt-2 font-serif text-[clamp(30px,3.6vw,52px)] leading-[1.05] text-ink">{title}</Heading>
              {blurb && !narrow && <p className="mt-3 max-w-[320px] text-[14px] leading-relaxed text-muted">{blurb}</p>}
            </div>
            {controls && <div className="pointer-events-auto mt-4">{controls}</div>}
          </div>

          {looks.slice(figStart, figEnd + 1).map((lk, k) => {
            const i = figStart + k
            return (
              <div
                key={lk.id}
                ref={(el) => {
                  if (el) figRefs.current.set(i, el)
                  else figRefs.current.delete(i)
                }}
                // Starts hidden; render() places it on the next frame.
                style={{ visibility: 'hidden' }}
                className="absolute left-0 top-0 h-0 w-0 origin-top-left will-change-[transform,filter,opacity]"
              >
                <button
                  type="button"
                  tabIndex={i === index ? -1 : 0}
                  aria-label={`Look ${i + 1}: ${lk.title}`}
                  onClick={() => bringForward(i)}
                  style={{ height: base, width: base * CARD_RATIO }}
                  className="absolute bottom-0 left-0 -translate-x-1/2 cursor-pointer overflow-hidden rounded-lg bg-paper shadow-pop"
                >
                  <ProductImage
                    src={lk.image}
                    alt={lk.alt}
                    // Load straight away: only ~10 cards are ever mounted, and
                    // iPhone Safari misjudges where these moved cards are, so
                    // lazy loading (or async decoding) can leave them blank
                    // until the page is scrolled. The front few go first.
                    loading="eager"
                    fetchPriority={i <= index + 1 ? 'high' : 'low'}
                    className="h-full w-full object-cover"
                    draggable={false}
                  />
                </button>
              </div>
            )
          })}

          <div
            ref={infoRef}
            onPointerEnter={(e) => {
              if (e.pointerType === 'mouse') hoverPause.current = true
            }}
            onPointerLeave={() => {
              hoverPause.current = false
            }}
            className={`absolute z-[500] ${
              narrow ? 'bottom-4 left-4 right-4' : 'bottom-[clamp(16px,4vh,36px)] left-[clamp(16px,3.4vw,44px)] right-4'
            }`}
          >
            <div className="flex items-end justify-between gap-3">
            <p className="flex items-end gap-2 font-serif text-[clamp(26px,2.6vw,38px)] leading-none text-ink" aria-hidden>
              {counter === 'look' && <span className="text-[0.55em] uppercase tracking-[0.12em] text-muted">Look</span>}
              <span className="flex [font-variant-numeric:lining-nums_tabular-nums]">
                {number.split('').map((ch, i) => (
                  <Digit key={i} ch={ch} />
                ))}
              </span>
              {counter === 'count' && (
                <span className="text-[0.55em] text-muted [font-variant-numeric:lining-nums]">/ {pad(count, digits)}</span>
              )}
            </p>
            {mode === 'swipe' && count > 1 && (
              <div className="flex gap-2">
                {[
                  { label: 'Previous look', step: -1, off: index === 0, d: 'M15 18l-6-6 6-6' },
                  { label: 'Next look', step: 1, off: index === steps, d: 'M9 18l6-6-6-6' },
                ].map((b) => (
                  <button
                    key={b.label}
                    type="button"
                    aria-label={b.label}
                    // aria-disabled rather than disabled: a disabled button stops
                    // getting pointer events, which would strand a hold that
                    // reaches the end.
                    aria-disabled={b.off}
                    onPointerDown={(e) => !b.off && startHold(e, b.step)}
                    onContextMenu={(e) => e.preventDefault()}
                    onClick={() => {
                      if (performance.now() - holdEndedAt.current < 400) return
                      if (!b.off) step(b.step)
                    }}
                    className={`grid h-10 w-10 touch-manipulation select-none place-items-center rounded-full border border-border bg-surface text-ink shadow-card transition-[transform,opacity] duration-150 ease-snappy [-webkit-touch-callout:none] active:scale-[0.94] ${
                      b.off ? 'cursor-default opacity-35' : 'hover:border-ink/40'
                    }`}
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                      <path d={b.d} />
                    </svg>
                  </button>
                ))}
                {drift && (
                  <button
                    type="button"
                    aria-label={playing ? 'Pause the runway' : 'Play the runway'}
                    aria-pressed={!playing}
                    onClick={() => setPlaying((v) => !v)}
                    className="order-first grid h-10 w-10 place-items-center rounded-full text-muted transition-[transform,color] duration-150 ease-snappy hover:text-ink active:scale-[0.94]"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                      {playing ? (
                        <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" />
                      ) : (
                        <path d="M8 5.5v13l10.5-6.5z" />
                      )}
                    </svg>
                  </button>
                )}
              </div>
            )}
            </div>
            <p className="mt-2 text-[14px] font-medium text-ink">{look?.title}</p>
            {look?.school && <p className="text-[12px] text-muted">{look.school}</p>}
            {/* Phones have no room for the rail: the pieces sit here instead. */}
            {narrow && look && (
              // Two equal columns so every card fits; long names wrap.
              <div className="mt-3 grid grid-cols-2 gap-2">
                {look.pieces.map((p) => (
                  <Link
                    key={p.id}
                    to={`/product/${p.id}`}
                    className="flex min-w-0 items-center gap-2 rounded-md bg-surface p-1.5 pr-2 shadow-card"
                  >
                    <ProductImage src={p.images?.[0]} alt="" loading="eager" className="h-12 w-10 shrink-0 rounded-sm object-cover" />
                    <span className="min-w-0 text-[12px] leading-tight text-ink">
                      <span className="line-clamp-2">{p.name}</span>
                      <span className="block text-muted">
                        <Price product={p} />
                      </span>
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        {!narrow && (
          <div
            ref={railRef}
            onPointerEnter={(e) => {
              if (e.pointerType === 'mouse') hoverPause.current = true
            }}
            onPointerLeave={() => {
              hoverPause.current = false
            }}
            className="relative w-[24%] min-w-[220px] max-w-[340px] flex-none overflow-hidden border-l border-border bg-bg"
            aria-label={`Pieces in look ${index + 1}`}
          >
            {railCards.map(({ card, look: li, product }) => (
              <Link
                key={`${li}-${product.id}`}
                ref={(el) => {
                  if (el) cardRefs.current.set(card, el)
                  else cardRefs.current.delete(card)
                }}
                to={`/product/${product.id}`}
                tabIndex={li === index ? 0 : -1}
                aria-hidden={li !== index}
                style={{ visibility: base ? 'visible' : 'hidden' }}
                className={`group absolute left-0 right-0 top-0 flex flex-col p-4 will-change-transform ${
                  card % 2 ? 'bg-bg' : 'bg-hero'
                }`}
              >
                <div className="relative mx-[12%] mb-3 mt-1 min-h-0 flex-1 overflow-hidden rounded-md">
                  <ProductImage
                    src={product.images?.[0]}
                    alt=""
                    loading="eager"
                    className="h-full w-full object-cover transition duration-300 ease-snappy group-hover:scale-[1.03]"
                  />
                </div>
                <div className="flex items-end justify-between gap-2">
                  <div>
                    <p className="text-[13px] text-ink group-hover:underline group-hover:underline-offset-4">
                      {product.name}
                    </p>
                    <div className="text-[13px]">
                      <Price product={product} />
                    </div>
                  </div>
                  <span className="text-[12px] font-medium uppercase tracking-[0.08em] text-muted">Shop</span>
                </div>
              </Link>
            ))}
          </div>
        )}

        <p className="sr-only" aria-live={driftOn ? 'off' : 'polite'}>
          {look ? `${index + 1} of ${count}: ${look.title}` : ''}
        </p>
      </div>
    </div>
  )
}

// For shoppers who ask their device to reduce motion: the same looks as a
// plain list, no pinning, walking or blur.
function StillLookbook({ looks, title, kicker = 'The lookbook', blurb, headingLevel = 'h1', controls }: Props) {
  const Heading = headingLevel
  return (
    <div className="container-page py-12">
      <p className="label text-clay">{kicker}</p>
      <Heading className="mt-2 font-serif text-[40px] leading-tight text-ink">{title}</Heading>
      {blurb && <p className="mt-3 max-w-[460px] text-[15px] text-muted">{blurb}</p>}
      {controls && <div className="mt-4">{controls}</div>}
      <div className="mt-10 grid gap-10 md:grid-cols-2">
        {looks.map((lk, i) => (
          <section key={lk.id} aria-label={`Look ${i + 1}: ${lk.title}`} className="grid grid-cols-[2fr_3fr] gap-5">
            <ProductImage src={lk.image} alt={lk.alt} className="aspect-[3/4] w-full rounded-lg object-cover" />
            <div>
              <p className="font-serif text-[26px] text-ink [font-variant-numeric:lining-nums]">Look {pad(i + 1)}</p>
              <p className="text-[15px] font-medium text-ink">{lk.title}</p>
              {lk.school && <p className="text-[13px] text-muted">{lk.school}</p>}
              <ul className="mt-4 space-y-3">
                {lk.pieces.map((p) => (
                  <li key={p.id}>
                    <Link to={`/product/${p.id}`} className="flex items-center gap-3 hover:underline">
                      <ProductImage src={p.images?.[0]} alt="" className="h-14 w-11 rounded-sm object-cover" />
                      <span className="text-[14px] text-ink">
                        {p.name}
                        <span className="block">
                          <Price product={p} />
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}
