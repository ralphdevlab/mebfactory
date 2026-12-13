import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import WishlistButton from '../components/WishlistButton'
import ProductCarousel from '../components/ProductCarousel'
import ProductImage from '../components/ProductImage'
import Price from '../components/Price'
import { LinkButton } from '../components/Button'
import { ChevronIcon } from '../components/icons'
import { fetchProduct } from '../lib/products'
import { FREE_SHIPPING_THRESHOLD } from '../lib/shipping'
import { useCart } from '../context/CartContext'
import { sparkle } from '../lib/sparkle'
import type { Product } from '../types'

export default function ProductDetail() {
  const { id } = useParams<{ id: string }>()
  const { addToCart } = useCart()

  const [product, setProduct] = useState<Product | null>(null)
  const [loading, setLoading] = useState(true)

  const [selectedSize, setSelectedSize] = useState<string | null>(null)
  const [sizeError, setSizeError] = useState(false)
  const [adding, setAdding] = useState(false)
  const [activeImage, setActiveImage] = useState(0)
  const galleryRef = useRef<HTMLDivElement>(null)
  const sizeGroupRef = useRef<HTMLDivElement>(null)
  const addButtonRef = useRef<HTMLButtonElement>(null)
  const [addButtonVisible, setAddButtonVisible] = useState(true)

  useEffect(() => {
    if (!id) {
      setLoading(false)
      return
    }
    setLoading(true)
    setActiveImage(0)
    setSelectedSize(null)
    setSizeError(false)
    window.scrollTo({ top: 0 })
    fetchProduct(id)
      .then((p) => {
        setProduct(p)
        // One-size items don't need a size pick.
        if (p.sizes.length === 1) setSelectedSize(p.sizes[0])
      })
      .catch(() => setProduct(null))
      .finally(() => setLoading(false))
  }, [id])

  // Show the sticky mobile "Add to bag" bar only once the main button has
  // scrolled out of view.
  useEffect(() => {
    const el = addButtonRef.current
    if (!el) return
    const observer = new IntersectionObserver(([entry]) => setAddButtonVisible(entry.isIntersecting))
    observer.observe(el)
    return () => observer.disconnect()
  }, [product])

  if (loading) {
    return (
      <div className="container-page grid animate-pulse grid-cols-1 gap-8 py-10 md:grid-cols-2 md:gap-14">
        <div className="aspect-[3/4] rounded-xl bg-paper" />
        <div className="space-y-4 pt-4">
          <div className="h-3 w-24 rounded-full bg-border" />
          <div className="h-8 w-3/4 rounded-full bg-border" />
          <div className="h-5 w-20 rounded-full bg-border" />
          <div className="h-12 w-full rounded-md bg-border" />
        </div>
      </div>
    )
  }

  if (!product) {
    return (
      <div className="container-page py-24 text-center">
        <h1 className="text-[32px] text-ink">We couldn't find that item</h1>
        <p className="mt-2 text-[15px] text-muted">It may have sold out or been removed.</p>
        <LinkButton to="/shop" size="lg" className="mt-8">
          Keep shopping
        </LinkButton>
      </div>
    )
  }

  const school = product.collection?.toUpperCase()
  const images = product.images.length > 0 ? product.images : [undefined]

  const handleAddToCart = async (e: MouseEvent<HTMLButtonElement>) => {
    if (!selectedSize) {
      setSizeError(true)
      sizeGroupRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      ;(sizeGroupRef.current?.querySelector('button') as HTMLButtonElement | null)?.focus({ preventScroll: true })
      return
    }
    sparkle(e.currentTarget, { count: 6 })
    setAdding(true)
    try {
      await addToCart(product, selectedSize)
    } finally {
      setAdding(false)
    }
  }

  const goToImage = (index: number) => {
    setActiveImage(index)
    const el = galleryRef.current
    el?.scrollTo({ left: index * el.clientWidth, behavior: 'smooth' })
  }

  const handleGalleryScroll = () => {
    const el = galleryRef.current
    if (!el) return
    setActiveImage(Math.round(el.scrollLeft / el.clientWidth))
  }

  const addLabel = adding ? 'Adding…' : selectedSize ? `Add to bag — size ${selectedSize}` : 'Add to bag'

  return (
    <div>
      <nav aria-label="Breadcrumb" className="container-page pt-5 text-[13px] text-muted md:pt-8">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li>
            <Link to="/shop" className="hover:text-ink hover:underline">
              Shop
            </Link>
          </li>
          {school && (
            <>
              <li aria-hidden>/</li>
              <li>
                <Link to={`/shop?collection=${product.collection}`} className="hover:text-ink hover:underline">
                  {school}
                </Link>
              </li>
            </>
          )}
          <li aria-hidden>/</li>
          <li className="truncate text-ink" aria-current="page">
            {product.name}
          </li>
        </ol>
      </nav>

      <div className="container-page mt-4 grid grid-cols-1 gap-8 md:mt-6 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] md:gap-14">
        {/* Gallery: swipe on mobile, thumbnails on desktop */}
        <div className="md:sticky md:top-[92px] md:self-start">
          <div className="relative -mx-4 md:mx-0">
            <div
              ref={galleryRef}
              onScroll={handleGalleryScroll}
              className="scrollbar-hide flex aspect-[3/4] w-full snap-x snap-mandatory overflow-x-auto bg-paper md:rounded-xl"
            >
              {images.map((image, index) => (
                <ProductImage
                  key={image ?? index}
                  src={image}
                  alt={index === 0 ? product.name : `${product.name}, view ${index + 1}`}
                  loading={index === 0 ? 'eager' : 'lazy'}
                  className="h-full w-full shrink-0 snap-start object-cover"
                />
              ))}
            </div>
            {product.tag === 'sale' && (
              <span className="absolute left-4 top-4 rounded-full bg-clay px-3 py-1 text-[12px] font-medium uppercase tracking-[0.06em] text-white">
                Sale
              </span>
            )}
            {images.length > 1 && (
              <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 gap-1.5 rounded-full bg-black/25 px-2.5 py-1.5 backdrop-blur md:hidden">
                {images.map((_, index) => (
                  <button
                    key={index}
                    type="button"
                    aria-label={`Show image ${index + 1}`}
                    onClick={() => goToImage(index)}
                    className={`h-1.5 rounded-full bg-white transition-all ${index === activeImage ? 'w-4' : 'w-1.5 opacity-60'}`}
                  />
                ))}
              </div>
            )}
          </div>

          {images.length > 1 && (
            <div className="mt-3 hidden gap-3 md:flex">
              {product.images.map((image, index) => (
                <button
                  key={image}
                  type="button"
                  onClick={() => goToImage(index)}
                  aria-label={`Show image ${index + 1}`}
                  aria-pressed={index === activeImage}
                  className={`h-24 w-[72px] shrink-0 overflow-hidden rounded-md bg-paper ring-offset-2 ring-offset-bg transition ${
                    index === activeImage ? 'ring-2 ring-ink' : 'opacity-70 hover:opacity-100'
                  }`}
                >
                  <ProductImage src={image} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details */}
        <div className="md:max-w-[480px] md:pt-2">
          <div className="flex items-start justify-between gap-4">
            <div>
              {school && <p className="label text-clay">{school} collection</p>}
              <h1 className="mt-1.5 text-[34px] leading-[1.08] text-ink md:text-[42px]">{product.name}</h1>
            </div>
            <WishlistButton
              product={product}
              className="mt-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-border bg-surface transition hover:border-ink"
            />
          </div>

          <div className="mt-4">
            <Price product={product} size="lg" showSaving />
          </div>

          {product.sizes.length > 0 && (
            <fieldset className="mt-8">
              <div className="flex items-baseline justify-between">
                <legend className="text-[14px] font-medium text-ink">
                  Size{selectedSize && <span className="font-normal text-muted">: {selectedSize}</span>}
                </legend>
                <Link to="/size-guide" className="text-[13px] text-ink underline underline-offset-4 hover:no-underline">
                  Size guide
                </Link>
              </div>
              <div ref={sizeGroupRef} className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-6" role="radiogroup" aria-label="Size">
                {product.sizes.map((size) => {
                  const selected = selectedSize === size
                  return (
                    <button
                      key={size}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => {
                        setSelectedSize(size)
                        setSizeError(false)
                      }}
                      className={`h-12 rounded-md border text-[14px] font-medium transition-colors ${
                        selected
                          ? 'border-ink bg-ink text-white'
                          : `${sizeError ? 'border-danger/60' : 'border-border'} bg-surface text-ink hover:border-ink`
                      }`}
                    >
                      {size}
                    </button>
                  )
                })}
              </div>
              {sizeError && (
                <p className="mt-2 text-[13px] text-danger" role="alert">
                  Please choose a size to continue.
                </p>
              )}
            </fieldset>
          )}

          <button
            ref={addButtonRef}
            type="button"
            onClick={handleAddToCart}
            disabled={adding}
            className="mt-6 flex h-14 w-full items-center justify-center rounded-md bg-ink text-[14px] font-medium uppercase tracking-[0.08em] text-white transition-colors hover:bg-charcoal disabled:opacity-60"
          >
            {addLabel}
          </button>

          <ul className="mt-6 space-y-3 rounded-lg bg-surface p-5 text-[14px] text-ink ring-1 ring-border">
            <Perk icon="🚚">
              Free shipping on orders over ${FREE_SHIPPING_THRESHOLD}, otherwise $7.95
            </Perk>
            <Perk icon="↩︎">Easy 30-day returns</Perk>
            <Perk icon="🔒">Secure checkout, no account needed</Perk>
          </ul>

          <div className="mt-6 divide-y divide-border border-y border-border">
            <Accordion title="Description" defaultOpen>
              {product.description || 'More details coming soon.'}
            </Accordion>
            <Accordion title="Shipping & returns">
              Free shipping on orders over ${FREE_SHIPPING_THRESHOLD}; a flat $7.95 otherwise. Not quite right? Returns
              are accepted within 30 days.
            </Accordion>
          </div>
        </div>
      </div>

      <ProductCarousel
        kicker="Complete the look"
        title={school ? `More from ${school}` : 'You might also like'}
        collection={product.collection}
        excludeId={product.id}
      />

      {/* Sticky add bar on mobile, once the main button scrolls away */}
      <div
        className={`fixed inset-x-0 bottom-[38px] z-40 border-t border-border bg-bg/95 px-4 py-3 backdrop-blur transition-transform md:hidden ${
          addButtonVisible ? 'translate-y-[200%]' : 'translate-y-0'
        }`}
        aria-hidden={addButtonVisible}
      >
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-[14px] text-ink">{product.name}</p>
            <Price product={product} />
          </div>
          <button
            type="button"
            onClick={handleAddToCart}
            tabIndex={addButtonVisible ? -1 : 0}
            className="h-12 shrink-0 rounded-md bg-ink px-6 text-[13px] font-medium uppercase tracking-[0.08em] text-white"
          >
            {selectedSize ? 'Add to bag' : 'Choose size'}
          </button>
        </div>
      </div>
    </div>
  )
}

function Perk({ icon, children }: { icon: string; children: ReactNode }) {
  return (
    <li className="flex items-start gap-3">
      <span className="w-5 shrink-0 text-center" aria-hidden>
        {icon}
      </span>
      <span>{children}</span>
    </li>
  )
}

function Accordion({ title, defaultOpen = false, children }: { title: string; defaultOpen?: boolean; children: ReactNode }) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex min-h-14 w-full items-center justify-between text-left text-[15px] font-medium text-ink"
      >
        {title}
        <ChevronIcon size={18} className={`transition-transform ${open ? '-rotate-90' : 'rotate-90'}`} />
      </button>
      {open && <div className="pb-5 text-[15px] leading-relaxed text-muted">{children}</div>}
    </div>
  )
}
