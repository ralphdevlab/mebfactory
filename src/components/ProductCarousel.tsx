import { useEffect, useRef, useState } from 'react'
import { fetchProducts } from '../lib/products'
import ProductCard from './ProductCard'
import SectionHeader from './SectionHeader'
import type { Product } from '../types'

// Horizontal scroll-snap rail of product cards with arrow buttons on
// desktop. `excludeId` hides the product currently being viewed.
export default function ProductCarousel({
  title,
  kicker,
  excludeId,
  collection,
}: {
  title: string
  kicker?: string
  excludeId?: string
  collection?: string
}) {
  const [products, setProducts] = useState<Product[]>([])
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    fetchProducts(collection ? { collection } : undefined)
      .then((list) => setProducts(list.filter((p) => p.id !== excludeId).slice(0, 12)))
      .catch(() => setProducts([]))
  }, [excludeId, collection])

  const scrollBy = (dir: 1 | -1) => {
    scrollRef.current?.scrollBy({ left: dir * scrollRef.current.clientWidth * 0.8, behavior: 'smooth' })
  }

  if (products.length === 0) return null

  const arrow =
    'hidden h-10 w-10 items-center justify-center rounded-full border border-border bg-surface text-ink transition hover:border-ink md:flex'

  return (
    <section className="container-page py-14 md:py-20">
      <div className="flex items-end justify-between">
        <SectionHeader kicker={kicker} title={title} />
        <div className="mb-7 flex gap-2">
          <button type="button" aria-label="Scroll back" onClick={() => scrollBy(-1)} className={arrow}>
            <Chevron dir="left" />
          </button>
          <button type="button" aria-label="Scroll forward" onClick={() => scrollBy(1)} className={arrow}>
            <Chevron dir="right" />
          </button>
        </div>
      </div>

      <div ref={scrollRef} className="scrollbar-hide -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 md:mx-0 md:gap-5 md:px-0">
        {products.map((product) => (
          <div key={product.id} className="w-[46%] shrink-0 snap-start sm:w-[31%] md:w-[calc(25%-15px)]">
            <ProductCard product={product} />
          </div>
        ))}
      </div>
    </section>
  )
}

function Chevron({ dir }: { dir: 'left' | 'right' }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
      <path d={dir === 'left' ? 'M15 6l-6 6 6 6' : 'M9 6l6 6-6 6'} />
    </svg>
  )
}
