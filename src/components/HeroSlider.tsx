import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import Placeholder from './Placeholder'
import { LinkButton } from './Button'
import { usePrefersReducedMotion } from '../lib/usePrefersReducedMotion'

const SLIDES = [
  {
    image: 'https://images.unsplash.com/photo-1469334031218-e382a71b716b',
    kicker: 'The collegiate edit',
    headline: 'Rep your school',
    // Second headline line, set in italic serif.
    accent: 'in style.',
    body: 'Boutique pieces in your team colors. Made for game day, worn every day.',
    cta: 'Shop by school',
    to: '/#collections',
  },
  {
    image: 'https://images.unsplash.com/photo-1529139574466-a303027c1d8b',
    kicker: 'Just landed',
    headline: 'New arrivals',
    accent: 'every Friday.',
    body: 'Fresh fits for the season, in limited runs.',
    cta: 'Shop new in',
    to: '/shop?new=true',
  },
  {
    image: 'https://images.unsplash.com/photo-1483985988355-763728e1935b',
    kicker: 'Limited time',
    headline: 'The sale',
    accent: 'edit.',
    body: 'Favorites at their best prices, while sizes last.',
    cta: 'Shop the sale',
    to: '/shop?sale=true',
  },
]

// How long each slide shows before the next one comes.
const SLIDE_MS = 6000
// The incoming photo rises in as vertical slats, left to right.
const SLATS = 6
const SLAT_MS = 750
const SLAT_STAGGER_MS = 70
const REVEAL_MS = SLAT_MS + SLAT_STAGGER_MS * (SLATS - 1)
const EASE_OUT = 'cubic-bezier(0.23, 1, 0.32, 1)'

// Unsplash resizes on request, so phones get a photo sized for a phone
// (~640-960px wide) instead of the full 1920px one.
const photo = (base: string, w: number) => `${base}?w=${w}&q=75&auto=format`
const photoSet = (base: string) => [640, 960, 1280, 1920].map((w) => `${photo(base, w)} ${w}w`).join(', ')

function Photo({ base, style, eager }: { base: string; style?: CSSProperties; eager?: boolean }) {
  return (
    <img
      src={photo(base, 1280)}
      srcSet={photoSet(base)}
      sizes="100vw"
      alt=""
      draggable={false}
      loading={eager ? 'eager' : 'lazy'}
      fetchPriority={eager ? 'high' : 'auto'}
      className="absolute inset-0 h-full w-full select-none object-cover"
      style={style}
    />
  )
}

/*
 * Full-bleed hero. Each slide's photo drifts slowly closer while it shows;
 * the next one rises in as slats, and its text comes in line by line.
 * Shoppers can swipe between slides on a phone. Progress bars show when the
 * next slide is coming; it pauses while hovered, focused by keyboard, off
 * screen, or with the pause button. With reduced motion it doesn't move on
 * its own and slides change without animation.
 */
export default function HeroSlider() {
  const reduced = usePrefersReducedMotion()
  const [index, setIndex] = useState(0)
  // The slide being covered while the new one rises in.
  const [prev, setPrev] = useState<number | null>(null)
  const [userPaused, setUserPaused] = useState(false)
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const [onScreen, setOnScreen] = useState(true)
  const sectionRef = useRef<HTMLElement>(null)
  const clearPrev = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  const playing = !reduced && !userPaused && !hovered && !focused && onScreen
  const playState: CSSProperties['animationPlayState'] = playing ? 'running' : 'paused'

  useEffect(() => {
    const el = sectionRef.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting))
    io.observe(el)
    return () => {
      io.disconnect()
      clearTimeout(clearPrev.current)
    }
  }, [])

  const goTo = (i: number) => {
    const next = (i + SLIDES.length) % SLIDES.length
    if (next === index) return
    setPrev(index)
    setIndex(next)
    clearTimeout(clearPrev.current)
    clearPrev.current = setTimeout(() => setPrev(null), REVEAL_MS + 50)
  }

  // #region swipe
  // Swipe left for the next slide, right for the previous one. Vertical
  // moves are left to the page so scrolling isn't blocked.
  const swipe = useRef<{ x: number; y: number; t: number; horizontal: boolean | null } | null>(null)
  const swiped = useRef(false)
  const onPointerDown = (e: PointerEvent) => {
    swiped.current = false
    if (e.pointerType === 'mouse') return
    swipe.current = { x: e.clientX, y: e.clientY, t: e.timeStamp, horizontal: null }
  }
  const onPointerMove = (e: PointerEvent) => {
    const s = swipe.current
    if (!s || s.horizontal !== null) return
    const dx = Math.abs(e.clientX - s.x)
    const dy = Math.abs(e.clientY - s.y)
    if (dx > 8 || dy > 8) s.horizontal = dx > dy
  }
  const onPointerUp = (e: PointerEvent) => {
    const s = swipe.current
    swipe.current = null
    if (!s?.horizontal) return
    const dx = e.clientX - s.x
    const fast = Math.abs(dx) / Math.max(1, e.timeStamp - s.t) > 0.4
    if (Math.abs(dx) > 50 || fast) {
      // Ignore a click the swipe itself may produce, but only that one.
      swiped.current = true
      setTimeout(() => (swiped.current = false), 400)
      goTo(index + (dx < 0 ? 1 : -1))
    }
  }
  // #endregion

  const slide = SLIDES[index]

  return (
    <section
      ref={sectionRef}
      className="relative h-[78svh] min-h-[520px] w-full touch-pan-y overflow-hidden bg-charcoal md:h-[78vh] md:max-h-[820px]"
      onPointerEnter={(e) => e.pointerType === 'mouse' && setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={() => (swipe.current = null)}
      // A swipe that ends on a button shouldn't also press it.
      onClickCapture={(e) => {
        if (!swiped.current) return
        swiped.current = false
        e.preventDefault()
        e.stopPropagation()
      }}
      onFocus={(e) => setFocused(e.target instanceof HTMLElement && e.target.matches(':focus-visible'))}
      onBlur={() => setFocused(false)}
      aria-roledescription="carousel"
      aria-label="Featured"
    >
      {/* The slide being covered stays underneath, at its zoomed-in size. */}
      {prev !== null && <Photo base={SLIDES[prev].image} style={{ transform: reduced ? undefined : 'scale(1.08)' }} />}

      {/* The current slide: one zooming layer, drawn as slats that rise in. */}
      <div
        key={index}
        className="absolute inset-0 will-change-transform"
        style={
          reduced
            ? undefined
            : {
                // Runs a little past the slide so the zoom never stops on screen.
                animation: `hero-zoom ${SLIDE_MS + REVEAL_MS}ms linear both`,
                animationPlayState: playState,
              }
        }
      >
        {prev === null || reduced ? (
          <Photo base={slide.image} eager={index === 0} />
        ) : (
          Array.from({ length: SLATS }, (_, i) => {
            // Each slat is the whole photo clipped to its column; the
            // columns overlap by half a pixel so no seams show.
            const l = `calc(${(i * 100) / SLATS}% - 0.5px)`
            const r = `calc(${((SLATS - 1 - i) * 100) / SLATS}% - 0.5px)`
            return (
              <div
                key={i}
                className="absolute inset-0"
                style={
                  {
                    '--l': l,
                    '--r': r,
                    clipPath: `inset(0 ${r} 0 ${l})`,
                    animation: `hero-slat ${SLAT_MS}ms ${EASE_OUT} ${i * SLAT_STAGGER_MS}ms both`,
                  } as CSSProperties
                }
              >
                <Photo base={slide.image} eager />
              </div>
            )
          })
        )}
      </div>

      {/* Scrim so white text stays readable on any photo. */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent md:bg-gradient-to-r md:from-black/60 md:via-black/25" />

      <div className="container-page relative flex h-full items-end pb-20 md:items-center md:pb-0">
        <div key={index} className="max-w-xl text-white" aria-live={playing ? 'off' : 'polite'}>
          {[
            <p key="k" className="label text-white/80">
              {slide.kicker}
            </p>,
            <h1 key="h" className="mt-3 text-[44px] leading-[1.02] md:text-[72px]">
              {slide.headline}{' '}
              <span className="block italic text-white/90">{slide.accent}</span>
            </h1>,
            <p key="b" className="mt-4 max-w-md text-[16px] text-white/85 md:text-[17px]">
              {slide.body}
            </p>,
            <div key="c" className="mt-7 flex flex-wrap gap-3">
              <LinkButton to={slide.to} size="lg" variant="light">
                {slide.cta}
              </LinkButton>
              <LinkButton to="/shop" size="lg" variant="outline-light">
                Shop all
              </LinkButton>
            </div>,
          ].map((line, i) => (
            // Line by line, starting as the slats begin to rise.
            <div
              key={i}
              className={reduced ? '' : 'animate-fade-up'}
              style={reduced ? undefined : { animationDelay: `${(prev === null ? 0 : 150) + i * 90}ms` }}
            >
              {line}
            </div>
          ))}
        </div>
      </div>

      {/* Progress bars: the current one fills over the slide, and when it's
          full the next slide comes. Tap one to jump to that slide. */}
      <div className="absolute bottom-3 right-3 flex items-center md:bottom-6 md:right-6">
        {SLIDES.map((s, i) => (
          <button
            key={s.headline}
            type="button"
            aria-label={`Show slide ${i + 1}: ${s.headline} ${s.accent}`}
            aria-current={i === index}
            onClick={() => goTo(i)}
            className="flex h-11 w-11 touch-manipulation items-center px-1"
          >
            <span className="block h-[3px] w-full overflow-hidden rounded-full bg-white/35">
              <span
                key={i === index ? index : 'idle'}
                className="block h-full w-full origin-left rounded-full bg-white"
                style={
                  i === index && !reduced
                    ? {
                        animation: `hero-progress ${SLIDE_MS}ms linear both`,
                        animationPlayState: playState,
                      }
                    : { transform: `scaleX(${i <= index ? 1 : 0})` }
                }
                onAnimationEnd={i === index ? () => goTo(index + 1) : undefined}
              />
            </span>
          </button>
        ))}
        {!reduced && (
          <button
            type="button"
            aria-label={userPaused ? 'Play slideshow' : 'Pause slideshow'}
            aria-pressed={userPaused}
            onClick={() => setUserPaused((v) => !v)}
            className="grid h-11 w-11 touch-manipulation place-items-center text-white/80 transition-[transform,color] duration-150 ease-snappy hover:text-white active:scale-[0.92]"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
              {userPaused ? <path d="M8 5.5v13l10.5-6.5z" /> : <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" />}
            </svg>
          </button>
        )}
      </div>

      <Placeholder />
    </section>
  )
}
