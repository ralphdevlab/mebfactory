import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import HeroSlider from '../components/HeroSlider'
import CategoryPills from '../components/CategoryPills'
import ProductCard from '../components/ProductCard'
import ProductCardSkeleton from '../components/ProductCardSkeleton'
import ProductCarousel from '../components/ProductCarousel'
import SectionHeader from '../components/SectionHeader'
import Placeholder from '../components/Placeholder'
import SchoolSelectorModal from '../components/SchoolSelectorModal'
import { fetchProducts } from '../lib/products'
import { useSchool } from '../context/SchoolContext'
import { schoolName } from '../data/schools'
import type { Product } from '../types'

const SCHOOL_MODAL_SEEN_KEY = 'mebfactory_school_selected'

export default function Home() {
  const location = useLocation()
  const collectionsRef = useRef<HTMLDivElement>(null)
  const { selectedSchool } = useSchool()

  // Shows automatically only the very first time (the flag has never been
  // set, i.e. is exactly null) and whenever "Change school" is clicked.
  // The flag itself is set once (on pick or Browse All) and never cleared
  // anywhere, so this never re-opens on its own after that first visit.
  const [modalOpen, setModalOpen] = useState(() => {
    try {
      return localStorage.getItem(SCHOOL_MODAL_SEEN_KEY) === null
    } catch {
      return false
    }
  })

  const [newArrivals, setNewArrivals] = useState<Product[]>([])
  const [newArrivalsLoading, setNewArrivalsLoading] = useState(true)
  const [allProducts, setAllProducts] = useState<Product[]>([])
  const [allProductsLoading, setAllProductsLoading] = useState(true)

  // Re-fetches whenever the selected school changes (picking one in the
  // modal, or clearing it), so both sections filter live without a reload.
  useEffect(() => {
    setNewArrivalsLoading(true)
    fetchProducts(selectedSchool ? { collection: selectedSchool, isNew: true } : { isNew: true })
      .then((products) => setNewArrivals(products.slice(0, 8)))
      .finally(() => setNewArrivalsLoading(false))

    setAllProductsLoading(true)
    fetchProducts(selectedSchool ? { collection: selectedSchool } : undefined)
      .then((products) => setAllProducts(products.slice(0, 8)))
      .finally(() => setAllProductsLoading(false))
  }, [selectedSchool])

  // The navbar/drawer's COLLECTIONS link points at /#collections - scroll to
  // the pills row whenever that hash is the current location (on mount from
  // another page, or a same-page click while already on "/").
  useEffect(() => {
    if (location.hash === '#collections') {
      collectionsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }, [location.hash])

  const school = selectedSchool ? schoolName(selectedSchool) : undefined
  const schoolLabel = selectedSchool ? selectedSchool.toUpperCase() : undefined

  return (
    <div>
      <SchoolSelectorModal open={modalOpen} onClose={() => setModalOpen(false)} />

      <HeroSlider />

      {/* Shop by school */}
      <section id="collections" ref={collectionsRef} className="container-page scroll-mt-24 pt-12 md:pt-16">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <p className="label mb-1.5 text-clay">Find your colors</p>
            <h2 className="text-[28px] text-ink md:text-[36px]">Shop by school</h2>
          </div>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="pb-1 text-[13px] font-medium text-ink underline decoration-border underline-offset-4 hover:decoration-ink"
          >
            {school ? 'Change school' : 'Pick your school'}
          </button>
        </div>
        <CategoryPills />
      </section>

      <ProductSection
        kicker={school ? `${school} · just dropped` : 'Just dropped'}
        title={schoolLabel ? `${schoolLabel} new arrivals` : 'New arrivals'}
        viewAllTo={selectedSchool ? `/shop?collection=${selectedSchool}&new=true` : '/shop?new=true'}
        products={newArrivals}
        loading={newArrivalsLoading}
        emptyText={school ? `No new ${schoolLabel} pieces this week. Check back Friday.` : 'New pieces land every Friday.'}
      />

      <EditorialTiles />

      <ProductSection
        kicker="Most loved"
        title={schoolLabel ? `Everything ${schoolLabel}` : 'Shop the collection'}
        viewAllTo={selectedSchool ? `/shop?collection=${selectedSchool}` : '/shop'}
        products={allProducts}
        loading={allProductsLoading}
        emptyText="Nothing here yet."
      />

      <ProductCarousel kicker="Keep browsing" title="You might also like" />
    </div>
  )
}

const TILES = [
  {
    image: 'https://images.unsplash.com/photo-1483985988355-763728e1935b?w=1200&q=80',
    kicker: 'Limited time',
    title: 'The sale edit',
    to: '/shop?sale=true',
    cta: 'Shop sale',
  },
  {
    image: 'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?w=1200&q=80',
    kicker: 'Fresh every Friday',
    title: 'New in this week',
    to: '/shop?new=true',
    cta: 'Shop new in',
  },
]

function EditorialTiles() {
  return (
    <section className="container-page grid grid-cols-1 gap-4 pt-14 md:grid-cols-2 md:gap-5 md:pt-20">
      {TILES.map((tile) => (
        <Link
          key={tile.title}
          to={tile.to}
          className="group relative block aspect-[4/3] overflow-hidden rounded-xl bg-charcoal md:aspect-[5/4]"
        >
          <img
            src={tile.image}
            alt=""
            loading="lazy"
            className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.04]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-6 text-white md:p-8">
            <p className="label text-white/80">{tile.kicker}</p>
            <h3 className="mt-2 text-[32px] md:text-[40px]">{tile.title}</h3>
            <span className="mt-3 inline-block text-[14px] font-medium underline underline-offset-4">{tile.cta} →</span>
          </div>
          <Placeholder />
        </Link>
      ))}
    </section>
  )
}

// Section header + 2/4-col product grid. Shows 6 cards on mobile and 8 on
// desktop, a skeleton grid while loading, and a friendly line when empty.
function ProductSection({
  kicker,
  title,
  viewAllTo,
  products,
  loading,
  emptyText,
}: {
  kicker: string
  title: string
  viewAllTo: string
  products: Product[]
  loading: boolean
  emptyText: string
}) {
  return (
    <section className="container-page pt-14 md:pt-20">
      <SectionHeader kicker={kicker} title={title} viewAllTo={viewAllTo} />

      {loading ? (
        <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4 md:gap-x-5 md:gap-y-10">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className={i >= 6 ? 'hidden md:block' : ''}>
              <ProductCardSkeleton />
            </div>
          ))}
        </div>
      ) : products.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border px-6 py-10 text-center text-[15px] text-muted">
          {emptyText}
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4 md:gap-x-5 md:gap-y-10">
          {products.map((product, i) => (
            <div key={product.id} className={i >= 6 ? 'hidden md:block' : ''}>
              <ProductCard product={product} />
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
