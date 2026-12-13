import { useEffect, useRef, useState } from 'react'
import { useLocation, useSearchParams } from 'react-router-dom'
import { LinkButton } from '../components/Button'
import ProductImage from '../components/ProductImage'
import { formatMoney } from '../lib/money'
import { api } from '../lib/api'
import { formatShippingAddress, type ApiOrder } from '../lib/orders'
import { useAuth } from '../context/AuthContext'
import { sparkle } from '../lib/sparkle'

export default function OrderConfirmation() {
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const { user, loading: authLoading } = useAuth()
  const stateOrder = (location.state as { order?: ApiOrder } | null)?.order

  const intentId = searchParams.get('payment_intent')
  const secret = searchParams.get('payment_intent_client_secret')

  const [order, setOrder] = useState<ApiOrder | null>(stateOrder ?? null)
  const [paymentStatus, setPaymentStatus] = useState<string | null>(null)
  const [loading, setLoading] = useState(!stateOrder)
  const checkRef = useRef<HTMLDivElement>(null)

  // Celebrate a successful order once: a gold shower over the check mark.
  // Remembered per order for this browser tab, so a reload doesn't replay it.
  const celebrate = Boolean(order) && paymentStatus !== 'processing' &&
    paymentStatus !== 'requires_payment_method' && paymentStatus !== 'canceled'
  useEffect(() => {
    if (!celebrate || !order || loading) return
    const key = `celebrated-order-${order.id}`
    if (sessionStorage.getItem(key)) return
    // Let the page's fade-in start first so the shower lands on the check.
    // Mark the order as celebrated only when the shower actually plays, so a
    // cancelled timer (React re-running the effect) doesn't skip it.
    const t = window.setTimeout(() => {
      if (!checkRef.current) return
      sessionStorage.setItem(key, '1')
      sparkle(checkRef.current, { style: 'shower' })
    }, 150)
    return () => window.clearTimeout(t)
  }, [celebrate, order, loading])

  useEffect(() => {
    if (stateOrder) return
    // Normal path, guests included: Stripe's payment_intent + client secret
    // in the URL prove this browser placed the order.
    if (intentId && secret) {
      const qs = new URLSearchParams({ payment_intent: intentId, client_secret: secret })
      api
        .get<{ order: ApiOrder; paymentStatus: string }>(`/api/checkout/order?${qs}`)
        .then((data) => {
          setOrder(data.order)
          setPaymentStatus(data.paymentStatus)
          sessionStorage.removeItem('checkoutSession')
        })
        .catch(() => setOrder(null))
        .finally(() => setLoading(false))
      return
    }
    // Fallback for signed-in shoppers: their most recent order.
    if (authLoading) return
    if (!user) {
      setLoading(false)
      return
    }
    api
      .get<ApiOrder[]>('/api/orders')
      .then((orders) => setOrder(orders[0] ?? null))
      .finally(() => setLoading(false))
  }, [stateOrder, intentId, secret, user, authLoading])

  if (loading) {
    return (
      <div className="container-page py-24 text-center text-[15px] text-muted" aria-live="polite">
        Loading your order…
      </div>
    )
  }

  if (!order) {
    return (
      <div className="container-page py-24 text-center">
        <h1 className="text-[34px] text-ink">We couldn't find that order</h1>
        <p className="mt-2 text-[15px] text-muted">
          If you just paid, check your email for a receipt. Questions? We're happy to help.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <LinkButton to="/shop" size="lg">
            Keep shopping
          </LinkButton>
          <LinkButton to="/contact" size="lg" variant="secondary">
            Contact us
          </LinkButton>
        </div>
      </div>
    )
  }

  const failed = paymentStatus === 'requires_payment_method' || paymentStatus === 'canceled'
  const address = formatShippingAddress(order)
  const orderNumber = order.id.slice(-8).toUpperCase()
  const subtotal = order.subtotal ?? order.items.reduce((n, i) => n + i.price * i.quantity, 0)

  if (failed) {
    return (
      <div className="container-page py-24 text-center">
        <h1 className="text-[34px] text-ink">Your payment didn't go through</h1>
        <p className="mt-2 text-[15px] text-muted">No charge was made. Your bag is still saved.</p>
        <LinkButton to="/checkout" size="lg" className="mt-8">
          Try again
        </LinkButton>
      </div>
    )
  }

  return (
    <div className="container-page max-w-[760px] animate-fade-up py-14 md:py-20">
      <div className="text-center">
        <div ref={checkRef} className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-success text-white">
          <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden>
            <path d="M5 12.5l4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <p className="label mt-6 text-clay">Order #{orderNumber}</p>
        <h1 className="mt-2 text-[38px] text-ink md:text-[48px]">Thank you for your order!</h1>
        <p className="mx-auto mt-3 max-w-md text-[15px] text-muted">
          {paymentStatus === 'processing'
            ? "Your payment is processing. We'll email you as soon as it's confirmed."
            : `We've received your order${order.email ? `. A confirmation is on its way to ${order.email}` : ''}.`}
        </p>
      </div>

      <div className="mt-10 rounded-xl bg-surface ring-1 ring-border">
        {address && (
          <div className="border-b border-border p-6">
            <p className="text-[13px] font-medium uppercase tracking-[0.08em] text-muted">Shipping to</p>
            {address.map((line) => (
              <p key={line} className="mt-1 text-[15px] text-ink">
                {line}
              </p>
            ))}
          </div>
        )}
        <ul className="divide-y divide-border px-6">
          {order.items.map((item) => (
            <li key={item.id} className="flex items-center gap-4 py-4">
              <div className="h-20 w-16 shrink-0 overflow-hidden rounded-md bg-paper">
                <ProductImage src={item.product.images?.[0]} alt={item.product.name} className="h-full w-full object-cover" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[15px] text-ink">{item.product.name}</p>
                <p className="mt-0.5 text-[13px] text-muted">
                  Size {item.size} · Qty {item.quantity}
                </p>
              </div>
              <p className="text-[15px] font-medium text-ink">{formatMoney(item.price * item.quantity)}</p>
            </li>
          ))}
        </ul>
        <dl className="space-y-2 border-t border-border p-6 text-[15px]">
          <div className="flex justify-between">
            <dt className="text-muted">Subtotal</dt>
            <dd className="text-ink">{formatMoney(subtotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">Shipping</dt>
            <dd className="text-ink">{order.shippingCost ? formatMoney(order.shippingCost) : 'Free'}</dd>
          </div>
          <div className="flex justify-between pt-2 text-[18px] font-semibold">
            <dt className="text-ink">Total paid</dt>
            <dd className="text-ink">{formatMoney(order.total)}</dd>
          </div>
        </dl>
      </div>

      {!user && (
        <div className="mt-6 rounded-xl bg-hero p-6 text-center">
          <p className="text-[22px] font-serif text-ink">Save your details for next time</p>
          <p className="mt-1 text-[14px] text-muted">Create an account to track orders and check out faster.</p>
          <LinkButton to="/register" variant="secondary" className="mt-4">
            Create an account
          </LinkButton>
        </div>
      )}

      <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
        <LinkButton to="/shop" size="lg">
          Continue shopping
        </LinkButton>
        {user && (
          <LinkButton to="/account" size="lg" variant="secondary">
            View my orders
          </LinkButton>
        )}
      </div>
    </div>
  )
}
