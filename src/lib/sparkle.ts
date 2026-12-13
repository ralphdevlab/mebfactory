// Gold glitter for a few rare, meaningful moments (order placed,
// free shipping unlocked, wishlist add, add to bag). Kept deliberately
// short (≤ 700ms) and never blocks clicks. Does nothing when the shopper has
// asked their device to reduce motion.

type SparkleStyle = 'burst' | 'shower' | 'sweep'

interface SparkleOptions {
  // burst: small ring flying outward (buttons).
  // shower: bigger celebration that pops up and falls (order placed).
  // sweep: sparkles rising along the element's width (progress bars).
  style?: SparkleStyle
  count?: number
}

// Deep-to-bright golds: pale or white pieces vanish on the light pages.
const COLORS = ['#8A6A1E', '#B8964F', '#CBB27A', '#D9A93B']
// 4-point star.
const STAR = 'polygon(50% 0%, 62% 38%, 100% 50%, 62% 62%, 50% 100%, 38% 62%, 0% 50%, 38% 38%)'
// Easing is set per keyframe, not on the whole animation: a strong
// ease-out pop, then a gentle gravity-like drift while it fades. Applying
// the ease-out to the whole run made each piece vanish within ~100ms.
const POP = 'cubic-bezier(0.23, 1, 0.32, 1)'
const DRIFT = 'cubic-bezier(0.45, 0, 0.75, 0.6)'

const DEFAULT_COUNT: Record<SparkleStyle, number> = { burst: 8, shower: 40, sweep: 14 }

function prefersReducedMotion() {
  return typeof window === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

const rand = (min: number, max: number) => min + Math.random() * (max - min)

export function sparkle(target: Element | null | undefined, { style = 'burst', count }: SparkleOptions = {}) {
  if (!target || prefersReducedMotion()) return

  const rect = target.getBoundingClientRect()
  if (rect.width === 0 && rect.height === 0) return

  // One fixed layer per burst, above the bag drawer (z-1000), ignoring the
  // pointer so it never gets in the way of a click.
  const layer = document.createElement('div')
  layer.setAttribute('aria-hidden', 'true')
  layer.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:2000;overflow:hidden'
  document.body.appendChild(layer)

  const cx = rect.left + rect.width / 2
  const cy = rect.top + rect.height / 2
  const total = count ?? DEFAULT_COUNT[style]
  const animations: Animation[] = []

  for (let i = 0; i < total; i++) {
    const size = style === 'shower' ? rand(6, 12) : rand(5, 9)
    const piece = document.createElement('span')
    piece.style.cssText = `position:absolute;width:${size}px;height:${size}px;clip-path:${STAR};background:${
      COLORS[i % COLORS.length]
    };will-change:transform,opacity`

    let x0 = cx
    let y0 = cy
    let keyframes: Keyframe[]
    let duration: number

    if (style === 'burst') {
      const angle = (i / total) * Math.PI * 2 + rand(-0.3, 0.3)
      const dist = Math.max(rect.width, rect.height) / 2 + rand(10, 26)
      const dx = Math.cos(angle) * dist
      const dy = Math.sin(angle) * dist
      duration = rand(450, 600)
      keyframes = [
        { transform: 'translate(0,0) scale(0.3) rotate(0deg)', opacity: 1, easing: POP },
        { transform: `translate(${dx}px,${dy}px) scale(1) rotate(90deg)`, opacity: 1, offset: 0.55, easing: DRIFT },
        { transform: `translate(${dx * 1.1}px,${dy * 1.1}px) scale(0) rotate(140deg)`, opacity: 0 },
      ]
    } else if (style === 'shower') {
      const dx = rand(-180, 180)
      const up = rand(70, 160)
      duration = rand(550, 700)
      keyframes = [
        { transform: 'translate(0,0) scale(0.4) rotate(0deg)', opacity: 1, easing: POP },
        { transform: `translate(${dx * 0.7}px,${-up}px) scale(1) rotate(120deg)`, opacity: 1, offset: 0.4, easing: DRIFT },
        { transform: `translate(${dx}px,${rand(40, 120)}px) scale(0.6) rotate(260deg)`, opacity: 0 },
      ]
    } else {
      x0 = rect.left + rand(0, rect.width)
      y0 = cy
      duration = rand(420, 580)
      keyframes = [
        { transform: 'translate(0,0) scale(0.3)', opacity: 0, easing: POP },
        { transform: `translate(${rand(-6, 6)}px,${-rand(6, 14)}px) scale(1)`, opacity: 1, offset: 0.35, easing: DRIFT },
        { transform: `translate(${rand(-10, 10)}px,${-rand(18, 30)}px) scale(0)`, opacity: 0 },
      ]
    }

    piece.style.left = `${x0 - size / 2}px`
    piece.style.top = `${y0 - size / 2}px`
    layer.appendChild(piece)
    animations.push(
      piece.animate(keyframes, { duration, easing: 'linear', delay: style === 'sweep' ? rand(0, 120) : 0, fill: 'forwards' }),
    )
  }

  Promise.allSettled(animations.map((a) => a.finished)).then(() => layer.remove())
}
