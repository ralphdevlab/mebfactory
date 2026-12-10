import type { Product } from '../types'
import { formatMoney } from '../lib/money'


// Current price, with the original struck through and the saving called out
// when the product is on sale.
export default function Price({
  product,
  size = 'sm',
  showSaving = false,
}: {
  product: Pick<Product, 'price' | 'salePrice'>
  size?: 'sm' | 'lg'
  showSaving?: boolean
}) {
  const onSale = product.salePrice !== undefined && product.salePrice < product.price
  const current = product.salePrice ?? product.price
  const text = size === 'lg' ? 'text-[20px]' : 'text-[14px]'

  return (
    <div className={`flex flex-wrap items-baseline gap-x-2 ${text}`}>
      <span className={`font-semibold ${onSale ? 'text-clay' : 'text-ink'}`}>
        {formatMoney(current)}
        {onSale && <span className="sr-only"> sale price</span>}
      </span>
      {onSale && (
        <span className="text-[0.85em] text-muted line-through">
          <span className="sr-only">was </span>
          {formatMoney(product.price)}
        </span>
      )}
      {onSale && showSaving && (
        <span className="rounded-sm bg-clay-soft px-1.5 py-0.5 text-[12px] font-medium text-clay">
          Save {Math.round((1 - current / product.price) * 100)}%
        </span>
      )}
    </div>
  )
}
