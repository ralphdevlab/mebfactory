import { Link } from 'react-router-dom'
import type { Product } from '../types'
import Price from './Price'
import ProductImage from './ProductImage'
import ProductTag from './ProductTag'
import WishlistButton from './WishlistButton'

export default function ProductCard({ product }: { product: Product }) {
  const hoverImage = product.images?.[1]
  const school = product.collection?.toUpperCase()

  return (
    <Link to={`/product/${product.id}`} className="group relative block">
      <div className="relative aspect-[3/4] overflow-hidden rounded-lg bg-paper">
        <ProductImage
          src={product.images?.[0]}
          alt={product.name}
          className={`h-full w-full object-cover transition duration-500 ease-out group-hover:scale-[1.03] ${
            hoverImage ? 'group-hover:opacity-0' : ''
          }`}
        />
        {hoverImage && (
          <ProductImage
            src={hoverImage}
            alt=""
            aria-hidden
            className="absolute inset-0 h-full w-full object-cover opacity-0 transition duration-500 ease-out group-hover:opacity-100"
          />
        )}
        <ProductTag tag={product.tag} />
        <WishlistButton
          product={product}
          className="absolute right-2.5 top-2.5 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 shadow-sm backdrop-blur transition hover:bg-white"
        />
      </div>
      <div className="px-0.5 pt-3">
        {school && <p className="text-[11px] font-medium uppercase tracking-[0.1em] text-muted">{school}</p>}
        <p className="mt-0.5 line-clamp-1 text-[14px] text-ink group-hover:underline group-hover:underline-offset-4">
          {product.name}
        </p>
        <div className="mt-1">
          <Price product={product} />
        </div>
      </div>
    </Link>
  )
}
