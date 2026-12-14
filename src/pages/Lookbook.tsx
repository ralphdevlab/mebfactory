import { useEffect, useMemo, useState } from 'react'
import RunwayLookbook, { type Look } from '../components/RunwayLookbook'
import { usePrefersReducedMotion } from '../lib/usePrefersReducedMotion'
import ProductCard from '../components/ProductCard'
import { CATEGORY_PILLS } from '../data/homeSections'
import { buildFeaturedLooks, schoolNameOf as schoolName } from '../lib/featuredLooks'
import { LOOKBOOK_BLURB, LOOKBOOK_TITLE } from '../data/lookbook'
import { useSchool } from '../context/SchoolContext'
import { fetchProducts } from '../lib/products'
import type { Product } from '../types'

// Every product as its own look on the full runway.
const productLook = (p: Product): Look => ({
  id: p.id,
  title: p.name,
  school: schoolName(p.collection),
  image: p.images?.[0],
  alt: p.name,
  pieces: [p],
})

const ALL = 'all'

export default function Lookbook() {
  const reduced = usePrefersReducedMotion()
  const { selectedSchool } = useSchool()
  const [products, setProducts] = useState<Product[] | null>(null)
  const [error, setError] = useState(false)
  // Opens on the shopper's chosen school (picked on the home page), if any.
  const [school, setSchool] = useState(() =>
    CATEGORY_PILLS.some((p) => p.collection === selectedSchool) ? selectedSchool : ALL,
  )

  // One request for every product; the school buttons filter in the browser.
  useEffect(() => {
    fetchProducts()
      .then(setProducts)
      .catch(() => setError(true))
  }, [])

  const featured = useMemo(() => (products ? buildFeaturedLooks(products) : []), [products])
  const runwayLooks = useMemo(
    () => (products ?? []).filter((p) => school === ALL || p.collection === school).map(productLook),
    [products, school],
  )

  const pickSchool = (collection: string) => {
    if (collection === school) return
    // The runway remounts for the new school and starts at its first piece.
    setSchool(collection)
  }

  const schoolButtons = (
    <div className="scrollbar-hide -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1" role="group" aria-label="Filter by school">
      {[{ collection: ALL, label: 'All', color: '', secondaryColor: '' }, ...CATEGORY_PILLS].map((s) => {
        const active = s.collection === school
        return (
          <button
            key={s.collection}
            type="button"
            onClick={() => pickSchool(s.collection)}
            aria-pressed={active}
            className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12px] font-medium transition-colors duration-150 ${
              active ? 'border-ink bg-ink text-white' : 'border-border bg-surface/90 text-ink hover:border-ink/50'
            }`}
          >
            {s.color && (
              <span
                aria-hidden
                className="h-3 w-3 rounded-full"
                style={{ background: `linear-gradient(135deg, ${s.color} 50%, ${s.secondaryColor} 50%)` }}
              />
            )}
            {s.label}
          </button>
        )
      })}
    </div>
  )

  const fullTitle = school === ALL ? 'Every piece' : `${schoolName(school)}`

  return (
    // --header-h matches the sticky navbar; 44px leaves room for the
    // bottom banner. Each runway pins under the navbar at this height.
    <div className="[--header-h:56px] [--runway-h:calc(100svh-var(--header-h)-44px)] md:[--header-h:68px]">
      {error && (
        <div className="container-page py-24 text-center">
          <h1 className="font-serif text-[34px] text-ink">The lookbook couldn't load</h1>
          <p className="mt-2 text-muted">Check your connection and refresh the page.</p>
        </div>
      )}
      {!error && products === null && (
        <div className="h-[var(--runway-h)] animate-pulse bg-hero" aria-label="Loading lookbook" />
      )}

      {featured.length > 0 && (
        <RunwayLookbook
          looks={featured}
          kicker="Featured looks"
          title={LOOKBOOK_TITLE}
          blurb={LOOKBOOK_BLURB}
          mode="swipe"
          drift
          ariaLabel="Featured looks"
        />
      )}

      {/* A deliberate break between the two runways, so their stages and
          rails don't run into each other. */}
      {featured.length > 0 && products && (
        <div aria-hidden className="bg-charcoal">
          <div className="container-page flex items-center gap-4 py-6 md:py-7">
            <span className="h-px flex-1 bg-white/15" />
            <span className="h-1.5 w-1.5 rotate-45 bg-gold" />
            <span className="label whitespace-nowrap text-white/80">Every piece, every school</span>
            <span className="h-1.5 w-1.5 rotate-45 bg-gold" />
            <span className="h-px flex-1 bg-white/15" />
          </div>
        </div>
      )}

      {products && (
        <div>
          {reduced ? (
            <div className="container-page py-12">
              <p className="label text-clay">The full runway</p>
              <h2 className="mt-2 font-serif text-[36px] text-ink">{fullTitle}</h2>
              <div className="mt-4">{schoolButtons}</div>
              <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4">
                {runwayLooks.map((lk) => (
                  <ProductCard key={lk.id} product={lk.pieces[0]} />
                ))}
              </div>
            </div>
          ) : runwayLooks.length > 0 ? (
            <RunwayLookbook
              // A new school starts a fresh runway.
              key={school}
              looks={runwayLooks}
              kicker="The full runway"
              title={fullTitle}
              headingLevel="h2"
              counter="count"
              mode="swipe"
              drift
              controls={schoolButtons}
              ariaLabel="All products runway"
            />
          ) : (
            <p className="container-page py-16 text-muted">No pieces for this school yet.</p>
          )}
        </div>
      )}
    </div>
  )
}
