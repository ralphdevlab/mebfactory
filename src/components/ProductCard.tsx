import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { Product } from '../types'
import { useCart } from '../context/CartContext'
import { sparkle } from '../lib/sparkle'
import Price from './Price'
import ProductImage from './ProductImage'
import ProductTag from './ProductTag'
import WishlistButton from './WishlistButton'

// The card is a plain wrapper rather than one big <Link>, so the wishlist
// and quick-add buttons aren't nested inside a link (invalid HTML, and
// screen readers announce the whole card as one link).
export default function ProductCard({ product }: { product: Product }) {
  const hoverImage = product.images?.[1]
  const school = product.collection?.toUpperCase()
  const href = `/product/${product.id}`

  return (
    <div className="group relative">
      <div className="relative aspect-[3/4] overflow-hidden rounded-lg bg-paper">
        {/* Image link is a duplicate of the name link below: hidden from
            keyboard and screen readers so the card is announced once. */}
        <Link to={href} tabIndex={-1} aria-hidden className="block h-full w-full">
          <ProductImage
            src={product.images?.[0]}
            alt=""
            className={`h-full w-full object-cover transition duration-300 ease-snappy group-hover:scale-[1.03] ${
              hoverImage ? 'group-hover:opacity-0' : ''
            }`}
          />
          {hoverImage && (
            <ProductImage
              src={hoverImage}
              alt=""
              aria-hidden
              className="absolute inset-0 h-full w-full object-cover opacity-0 transition duration-300 ease-snappy group-hover:opacity-100"
            />
          )}
          <ProductTag tag={product.tag} />
        </Link>
        <WishlistButton
          product={product}
          className="absolute right-2.5 top-2.5 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 shadow-sm backdrop-blur transition hover:bg-white active:scale-95"
        />
        <QuickAdd product={product} />
      </div>
      <div className="px-0.5 pt-3">
        {school && <p className="text-[11px] font-medium uppercase tracking-[0.1em] text-muted">{school}</p>}
        <Link
          to={href}
          className="mt-0.5 line-clamp-1 text-[14px] text-ink group-hover:underline group-hover:underline-offset-4"
        >
          {product.name}
        </Link>
        <div className="mt-1">
          <Price product={product} />
        </div>
      </div>
    </div>
  )
}

// Size buttons that slide up over the photo on hover (or when a keyboard
// user tabs into them), so shoppers can add to bag from the grid. Only on
// devices with a real pointer: on touch screens there is no hover, so a tap
// on the card goes to the product page instead.
function QuickAdd({ product }: { product: Product }) {
  const { addToCart } = useCart()
  const [adding, setAdding] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)

  if (product.sizes.length === 0) return null

  const add = async (size: string, button: HTMLButtonElement) => {
    sparkle(button, { count: 6 })
    setAdding(size)
    setFailed(false)
    try {
      await addToCart(product, size)
    } catch {
      setFailed(true)
    } finally {
      setAdding(null)
    }
  }

  const single = product.sizes.length === 1

  return (
    <div
      className={[
        'absolute inset-x-2.5 bottom-2.5 hidden rounded-md bg-white/95 p-2 shadow-card backdrop-blur',
        '[@media(hover:hover)]:block',
        'translate-y-2 opacity-0 transition-[opacity,transform] duration-200 ease-snappy',
        'group-hover:translate-y-0 group-hover:opacity-100 focus-within:translate-y-0 focus-within:opacity-100',
      ].join(' ')}
    >
      <p className="mb-1.5 text-[11px] font-medium uppercase tracking-[0.08em] text-muted">
        {failed ? "Couldn't add. Try again." : single ? 'Quick add' : 'Quick add · pick a size'}
      </p>
      <div className={single ? 'flex' : 'grid grid-cols-[repeat(auto-fill,minmax(2.5rem,1fr))] gap-1'}>
        {product.sizes.map((size) => (
          <button
            key={size}
            type="button"
            onClick={(e) => add(size, e.currentTarget)}
            disabled={adding !== null}
            aria-label={single ? `Add ${product.name} to bag` : `Add ${product.name}, size ${size}, to bag`}
            className="min-h-8 flex-1 rounded-sm border border-border bg-surface px-2 text-[12px] font-medium text-ink transition-[color,background-color,transform] duration-150 ease-snappy hover:bg-ink hover:text-white active:scale-95 disabled:opacity-50"
          >
            {adding === size ? '…' : single ? 'Add to bag' : size}
          </button>
        ))}
      </div>
    </div>
  )
}
