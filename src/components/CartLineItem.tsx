import { Link } from 'react-router-dom'
import ProductImage from './ProductImage'
import { formatMoney } from '../lib/money'
import { useCart } from '../context/CartContext'
import type { CartLine } from '../types'

// One line in the bag: photo, name, size, quantity stepper, remove, price.
// Shared by the mini cart drawer and the full cart page.
export default function CartLineItem({
  line,
  compact = false,
  onNavigate,
}: {
  line: CartLine
  compact?: boolean
  onNavigate?: () => void
}) {
  const { removeFromCart, updateQuantity } = useCart()
  const product = line.product
  const unit = product.salePrice ?? product.price
  const onSale = product.salePrice !== undefined && product.salePrice < product.price

  return (
    <div className="flex gap-4 py-5">
      <Link
        to={`/product/${product.id}`}
        onClick={onNavigate}
        className={`shrink-0 overflow-hidden rounded-md bg-paper ${compact ? 'h-[104px] w-20' : 'h-36 w-28 md:h-40 md:w-32'}`}
      >
        <ProductImage src={product.images?.[0]} alt={product.name} className="h-full w-full object-cover" />
      </Link>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <Link
              to={`/product/${product.id}`}
              onClick={onNavigate}
              className="line-clamp-2 text-[15px] text-ink hover:underline hover:underline-offset-4"
            >
              {product.name}
            </Link>
            <p className="mt-1 text-[13px] text-muted">Size {line.size}</p>
          </div>
          <div className="shrink-0 text-right">
            <p className="text-[15px] font-semibold text-ink">{formatMoney(unit * line.quantity)}</p>
            {onSale && (
              <p className="text-[12px] text-muted line-through">{formatMoney(product.price * line.quantity)}</p>
            )}
          </div>
        </div>

        <div className="mt-auto flex items-center justify-between pt-3">
          <div className="flex h-10 items-center rounded-md border border-border bg-surface">
            <button
              type="button"
              onClick={() => updateQuantity(line.id, line.quantity - 1)}
              className="flex h-full w-10 items-center justify-center rounded-l-md text-[18px] text-ink hover:bg-hero"
              aria-label={line.quantity === 1 ? `Remove ${product.name}` : `Decrease quantity of ${product.name}`}
            >
              −
            </button>
            <span className="w-8 text-center text-[14px] tabular-nums text-ink" aria-live="polite">
              {line.quantity}
            </span>
            <button
              type="button"
              onClick={() => updateQuantity(line.id, line.quantity + 1)}
              disabled={line.quantity >= 20}
              className="flex h-full w-10 items-center justify-center rounded-r-md text-[18px] text-ink hover:bg-hero disabled:opacity-30"
              aria-label={`Increase quantity of ${product.name}`}
            >
              +
            </button>
          </div>

          <button
            type="button"
            onClick={() => removeFromCart(line.id)}
            className="min-h-10 text-[13px] text-muted underline underline-offset-4 hover:text-ink"
          >
            Remove
          </button>
        </div>
      </div>
    </div>
  )
}
