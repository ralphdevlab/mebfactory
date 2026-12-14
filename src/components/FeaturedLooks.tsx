import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import type { Look } from './RunwayLookbook'
import { buildFeaturedLooks } from '../lib/featuredLooks'
import { fetchProducts } from '../lib/products'
import { LOOKBOOK_BLURB, LOOKBOOK_TITLE } from '../data/lookbook'

// The runway (and GSAP with it) downloads only when this section comes near.
const RunwayLookbook = lazy(() => import('./RunwayLookbook'))

// Featured looks on the home page: the same runway as /lookbook, loaded on
// demand so shoppers who never scroll this far don't pay for it.
export default function FeaturedLooks() {
  const ref = useRef<HTMLElement>(null)
  const [near, setNear] = useState(false)
  const [looks, setLooks] = useState<Look[] | null>(null)

  // Start loading about a screen before the section scrolls into view.
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setNear(true)
          io.disconnect()
        }
      },
      { rootMargin: '100% 0px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    if (!near) return
    let cancelled = false
    fetchProducts()
      .then((products) => {
        if (!cancelled) setLooks(buildFeaturedLooks(products))
      })
      // The home page carries on without this section if it can't load.
      .catch(() => !cancelled && setLooks([]))
    return () => {
      cancelled = true
    }
  }, [near])

  // Same pinned height as the Lookbook page; 44px leaves room for the
  // bottom banner.
  const placeholder = <div className="h-[var(--runway-h)] animate-pulse bg-hero" aria-hidden />

  if (looks && looks.length === 0) return null

  return (
    <section
      ref={ref}
      aria-label="Featured looks"
      className="mt-14 [--header-h:56px] [--runway-h:calc(100svh-var(--header-h)-44px)] md:mt-20 md:[--header-h:68px]"
    >
      {looks ? (
        <Suspense fallback={placeholder}>
          <RunwayLookbook
            looks={looks}
            kicker="Featured looks"
            title={LOOKBOOK_TITLE}
            blurb={LOOKBOOK_BLURB}
            headingLevel="h2"
            mode="swipe"
            drift
            ariaLabel="Featured looks"
          />
        </Suspense>
      ) : (
        placeholder
      )}
      <div className="container-page flex justify-center pt-6">
        <Link
          to="/lookbook"
          className="text-[14px] font-medium text-ink underline decoration-border underline-offset-4 hover:decoration-ink"
        >
          See the full lookbook →
        </Link>
      </div>
    </section>
  )
}
