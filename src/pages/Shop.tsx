import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import ProductCard from '../components/ProductCard'
import ProductCardSkeleton from '../components/ProductCardSkeleton'
import Button from '../components/Button'
import { fetchProducts } from '../lib/products'
import { SCHOOLS } from '../data/schools'
import type { Product } from '../types'

// Every filter lives in the URL (?new=true, ?sale=true, ?category=woman,
// ?collection=uf, ?sort=price-asc) so links from the menu, footer and
// homepage land on the right view, and back/refresh/share all keep it.
type Quick = 'all' | 'new' | 'sale' | 'woman' | 'tops' | 'bottoms'
const QUICK_FILTERS: { value: Quick; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'new', label: 'New in' },
  { value: 'sale', label: 'Sale' },
  { value: 'woman', label: 'Woman' },
  { value: 'tops', label: 'Tops' },
  { value: 'bottoms', label: 'Bottoms' },
]
const CATEGORY_QUICKS: Quick[] = ['woman', 'tops', 'bottoms']

type Sort = 'new' | 'price-asc' | 'price-desc'
const SORTS: { value: Sort; label: string }[] = [
  { value: 'new', label: 'Newest' },
  { value: 'price-asc', label: 'Price: low to high' },
  { value: 'price-desc', label: 'Price: high to low' },
]

const SCHOOL_OPTIONS = SCHOOLS.map((s) => ({ value: s.collection, label: s.collection.toUpperCase() }))

const selectBase =
  'h-10 cursor-pointer appearance-none rounded-full border bg-surface bg-[length:12px] bg-[right_14px_center] bg-no-repeat pl-4 pr-9 text-[13px] text-ink transition hover:border-ink focus:border-ink focus:outline-none'
const selectClasses = (active = false) => `${selectBase} ${active ? 'border-ink' : 'border-border'}`
const chevronBg = {
  backgroundImage:
    "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%231F1B18' stroke-width='2'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E\")",
}

export default function Shop() {
  const [searchParams, setSearchParams] = useSearchParams()
  const category = searchParams.get('category')?.toLowerCase() ?? ''
  const collection = searchParams.get('collection')?.toLowerCase() ?? ''
  const isNew = searchParams.get('new') === 'true'
  const isSale = searchParams.get('sale') === 'true'
  const sortParam = searchParams.get('sort') as Sort | null
  const sort: Sort = SORTS.some((s) => s.value === sortParam) ? sortParam! : 'new'

  const quick: Quick = isNew
    ? 'new'
    : isSale
      ? 'sale'
      : (CATEGORY_QUICKS as string[]).includes(category)
        ? (category as Quick)
        : 'all'

  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  // The backend filters by school; everything else is filtered below.
  useEffect(() => {
    setLoading(true)
    setError(false)
    fetchProducts(collection ? { collection } : undefined)
      .then(setProducts)
      .catch(() => setError(true))
      .finally(() => setLoading(false))
  }, [collection])

  const filtered = useMemo(() => {
    let list = products.filter((p) => {
      if (isNew && p.tag !== 'new') return false
      if (isSale && p.tag !== 'sale') return false
      if (category) {
        const cat = p.category.toLowerCase()
        // "tops"/"bottoms" match "top"/"bottom" category names too.
        if (!cat.includes(category) && !cat.includes(category.replace(/s$/, ''))) return false
      }
      return true
    })
    const price = (p: Product) => p.salePrice ?? p.price
    if (sort === 'price-asc') list = [...list].sort((a, b) => price(a) - price(b))
    if (sort === 'price-desc') list = [...list].sort((a, b) => price(b) - price(a))
    return list
  }, [products, isNew, isSale, category, sort])

  const update = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams)
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value)
      else next.delete(key)
    }
    setSearchParams(next, { replace: true })
  }

  const setQuick = (value: Quick) =>
    update({
      new: value === 'new' ? 'true' : null,
      sale: value === 'sale' ? 'true' : null,
      category: CATEGORY_QUICKS.includes(value) ? value : null,
    })

  const hasFilters = Boolean(category || collection || isNew || isSale)
  const clearAll = () => setSearchParams(sort !== 'new' ? { sort } : {}, { replace: true })

  const schoolLabel = collection ? collection.toUpperCase() : ''
  const title = [
    schoolLabel,
    isSale ? 'Sale' : isNew ? 'New arrivals' : category ? category[0].toUpperCase() + category.slice(1) : '',
  ]
    .filter(Boolean)
    .join(' · ') || 'Shop all'

  return (
    <div>
      <div className="container-page pb-2 pt-10 md:pt-14">
        <p className="label text-clay">{schoolLabel ? 'School collection' : 'MEBFACTORY'}</p>
        <h1 className="mt-1.5 text-[38px] text-ink md:text-[52px]">{title}</h1>
      </div>

      {/* Filter bar sticks under the header while scrolling */}
      <div className="sticky top-[56px] z-30 border-b border-border bg-bg/95 backdrop-blur md:top-[68px]">
        <div className="container-page flex flex-col gap-3 py-3 md:flex-row md:items-center">
          <div className="scrollbar-hide -mx-4 flex flex-1 gap-2 overflow-x-auto px-4 md:mx-0 md:px-0" role="group" aria-label="Filter">
            {QUICK_FILTERS.map((f) => (
              <button
                key={f.value}
                type="button"
                onClick={() => setQuick(f.value)}
                aria-pressed={quick === f.value}
                className={`h-10 shrink-0 whitespace-nowrap rounded-full border px-4 text-[13px] transition-colors ${
                  quick === f.value
                    ? 'border-ink bg-ink text-white'
                    : 'border-border bg-surface text-ink hover:border-ink'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <label className="sr-only" htmlFor="shop-school">
              School
            </label>
            <select
              id="shop-school"
              value={collection}
              onChange={(e) => update({ collection: e.target.value || null })}
              className={selectClasses(Boolean(collection))}
              style={chevronBg}
            >
              <option value="">All schools</option>
              {SCHOOL_OPTIONS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>

            <label className="sr-only" htmlFor="shop-sort">
              Sort by
            </label>
            <select
              id="shop-sort"
              value={sort}
              onChange={(e) => update({ sort: e.target.value === 'new' ? null : e.target.value })}
              className={selectClasses()}
              style={chevronBg}
            >
              {SORTS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="container-page pt-5">
        <div className="mb-5 flex min-h-6 items-center justify-between text-[14px] text-muted">
          <p aria-live="polite">
            {loading ? 'Loading…' : `${filtered.length} ${filtered.length === 1 ? 'item' : 'items'}`}
          </p>
          {hasFilters && !loading && (
            <button type="button" onClick={clearAll} className="text-ink underline underline-offset-4 hover:no-underline">
              Clear filters
            </button>
          )}
        </div>

        {loading ? (
          <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 md:gap-x-5 md:gap-y-10 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <ProductCardSkeleton key={i} />
            ))}
          </div>
        ) : error ? (
          <div className="rounded-xl border border-border bg-surface px-6 py-16 text-center">
            <p className="text-[22px] font-serif text-ink">We couldn't load products</p>
            <p className="mt-1 text-[15px] text-muted">Check your connection and try again.</p>
            <Button className="mt-6" onClick={() => window.location.reload()}>
              Try again
            </Button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border px-6 py-16 text-center">
            <p className="text-[22px] font-serif text-ink">Nothing matches those filters</p>
            <p className="mt-1 text-[15px] text-muted">Try a different school or category.</p>
            <Button variant="secondary" className="mt-6" onClick={clearAll}>
              Clear filters
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 md:gap-x-5 md:gap-y-10 lg:grid-cols-4">
            {filtered.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
