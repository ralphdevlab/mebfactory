import { Link } from 'react-router-dom'
import { LinkButton } from '../components/Button'
import CartLineItem from '../components/CartLineItem'
import EmptyState from '../components/EmptyState'
import FreeShippingMeter from '../components/FreeShippingMeter'
import ProductCarousel from '../components/ProductCarousel'
import { formatMoney } from '../lib/money'
import { BagIcon } from '../components/icons'
import { useCart } from '../context/CartContext'
import { shippingFor } from '../lib/shipping'

export default function Cart() {
  const { lines, subtotal, itemCount, ready } = useCart()

  if (!ready) {
    return (
      <div className="container-page py-24 text-center text-[15px] text-muted" aria-live="polite">
        Loading your bag…
      </div>
    )
  }

  if (lines.length === 0) {
    return (
      <>
        <EmptyState
          icon={<BagIcon size={26} />}
          title="Your bag is empty"
          description="Find something you love. Pieces in your school colors drop every Friday."
          actionLabel="Start shopping"
          actionTo="/shop"
        />
        <ProductCarousel kicker="Popular right now" title="Need some inspiration?" />
      </>
    )
  }

  const shipping = shippingFor(subtotal)
  const total = subtotal + shipping

  return (
    <div className="container-page pb-32 pt-10 md:pb-16 md:pt-14">
      <div className="flex items-baseline justify-between gap-4">
        <h1 className="text-[38px] text-ink md:text-[52px]">Your bag</h1>
        <Link to="/shop" className="text-[14px] text-ink underline underline-offset-4 hover:no-underline">
          Continue shopping
        </Link>
      </div>
      <p className="mt-1 text-[15px] text-muted">
        {itemCount} {itemCount === 1 ? 'item' : 'items'}
      </p>

      <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-14">
        <div>
          <div className="rounded-lg bg-surface p-4 ring-1 ring-border">
            <FreeShippingMeter subtotal={subtotal} />
          </div>
          <div className="mt-2 divide-y divide-border border-b border-border">
            {lines.map((line) => (
              <CartLineItem key={line.id} line={line} />
            ))}
          </div>
        </div>

        <aside className="lg:sticky lg:top-[92px] lg:self-start">
          <div className="rounded-xl bg-surface p-6 ring-1 ring-border">
            <h2 className="text-[26px] text-ink">Order summary</h2>
            <dl className="mt-5 space-y-3 text-[15px]">
              <div className="flex justify-between">
                <dt className="text-muted">Subtotal</dt>
                <dd className="text-ink">{formatMoney(subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">Shipping</dt>
                <dd className={shipping === 0 ? 'font-medium text-success' : 'text-ink'}>
                  {shipping === 0 ? 'Free' : formatMoney(shipping)}
                </dd>
              </div>
              <div className="flex justify-between border-t border-border pt-4 text-[17px] font-semibold">
                <dt className="text-ink">Total</dt>
                <dd className="text-ink">{formatMoney(total)}</dd>
              </div>
            </dl>
            <LinkButton to="/checkout" size="lg" fullWidth className="mt-6">
              Checkout securely
            </LinkButton>
            <p className="mt-3 text-center text-[13px] text-muted">No account needed. Guest checkout available.</p>
          </div>
          <ul className="mt-4 space-y-2 px-1 text-[13px] text-muted">
            <li>✓ Easy 30-day returns</li>
            <li>✓ Payments processed securely by Stripe</li>
          </ul>
        </aside>
      </div>

      {/* Sticky checkout bar on mobile */}
      <div className="fixed inset-x-0 bottom-[38px] z-40 border-t border-border bg-bg/95 px-4 py-3 backdrop-blur lg:hidden">
        <div className="flex items-center gap-4">
          <div>
            <p className="text-[12px] text-muted">Total</p>
            <p className="text-[18px] font-semibold text-ink">{formatMoney(total)}</p>
          </div>
          <LinkButton to="/checkout" size="lg" className="flex-1">
            Checkout
          </LinkButton>
        </div>
      </div>
    </div>
  )
}
