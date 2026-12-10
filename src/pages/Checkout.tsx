import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { loadStripe, type Appearance } from '@stripe/stripe-js'
import { Elements, PaymentElement, useElements, useStripe } from '@stripe/react-stripe-js'
import Button from '../components/Button'
import EmptyState from '../components/EmptyState'
import FormField, { inputClasses } from '../components/FormField'
import ProductImage from '../components/ProductImage'
import { formatMoney } from '../lib/money'
import { BagIcon } from '../components/icons'
import { api } from '../lib/api'
import { shippingFor } from '../lib/shipping'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import { US_STATES } from '../data/usStates'
import type { ApiOrder } from '../lib/orders'
import type { CartLine } from '../types'

const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY)

// Remembers the pending order + PaymentIntent for this browser tab, so going
// back to edit the address (or refreshing) updates the same checkout
// instead of starting a new one.
const SESSION_KEY = 'checkoutSession'

interface Shipping {
  name: string
  line1: string
  line2: string
  city: string
  state: string
  postalCode: string
}

interface CheckoutSession {
  orderId: string
  paymentIntentId: string
}

interface CreateIntentResponse {
  clientSecret: string
  paymentIntentId: string
  order: ApiOrder
}

const EMPTY_SHIPPING: Shipping = { name: '', line1: '', line2: '', city: '', state: '', postalCode: '' }

function errorMessage(err: unknown, fallback: string): string {
  if (err instanceof Error) {
    try {
      const parsed = JSON.parse(err.message)
      if (typeof parsed.error === 'string') return parsed.error
    } catch {
      // not JSON
    }
  }
  return fallback
}

function validate(email: string, s: Shipping): Record<string, string> {
  const errors: Record<string, string> = {}
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) errors.email = 'Enter a valid email so we can send your receipt.'
  if (!s.name.trim()) errors.name = 'Enter the name for delivery.'
  if (!s.line1.trim()) errors.line1 = 'Enter your street address.'
  if (!s.city.trim()) errors.city = 'Enter your city.'
  if (!s.state) errors.state = 'Choose a state.'
  if (!/^\d{5}(-\d{4})?$/.test(s.postalCode.trim())) errors.postalCode = 'Enter a 5-digit ZIP code.'
  return errors
}

const stripeAppearance: Appearance = {
  theme: 'stripe',
  variables: {
    colorPrimary: '#1F1B18',
    colorText: '#1F1B18',
    colorTextSecondary: '#6B645E',
    colorDanger: '#B3261E',
    colorBackground: '#FFFFFF',
    fontFamily: '"DM Sans", system-ui, sans-serif',
    fontSizeBase: '15px',
    borderRadius: '10px',
    spacingUnit: '4px',
  },
  rules: {
    '.Input': { border: '1px solid #E8E2DB', boxShadow: 'none', padding: '13px 14px' },
    '.Input:focus': { border: '1px solid #1F1B18', boxShadow: '0 0 0 3px rgba(31,27,24,0.08)' },
    '.Label': { fontWeight: '500', fontSize: '13px' },
  },
}

export default function Checkout() {
  const { user } = useAuth()
  const { lines, subtotal, ready } = useCart()

  const [email, setEmail] = useState('')
  const [shipping, setShipping] = useState<Shipping>(EMPTY_SHIPPING)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [step, setStep] = useState<'details' | 'payment'>('details')
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [clientSecret, setClientSecret] = useState<string | null>(null)
  const [order, setOrder] = useState<ApiOrder | null>(null)

  // Prefill from the account when logged in.
  useEffect(() => {
    if (!user) return
    setEmail((e) => e || user.email)
    const fullName = [user.firstName, user.lastName].filter(Boolean).join(' ')
    if (fullName) setShipping((s) => (s.name ? s : { ...s, name: fullName }))
  }, [user])

  // If the bag changes mid-checkout (e.g. from the mini cart), go back to
  // the details step so the order is re-priced before paying.
  const cartKey = lines.map((l) => `${l.productId}:${l.size}:${l.quantity}`).join('|')
  const [pricedCartKey, setPricedCartKey] = useState(cartKey)
  useEffect(() => {
    if (step === 'payment' && cartKey !== pricedCartKey) {
      setStep('details')
      setOrder(null)
      setClientSecret(null)
    }
  }, [cartKey, pricedCartKey, step])

  const shippingCost = order ? (order.shippingCost ?? 0) : shippingFor(subtotal)
  const total = order ? order.total : subtotal + shippingCost

  const setField = (field: keyof Shipping) => (value: string) => {
    setShipping((s) => ({ ...s, [field]: value }))
    if (errors[field]) setErrors((e) => ({ ...e, [field]: '' }))
  }

  const handleContinue = async (e: FormEvent) => {
    e.preventDefault()
    const found = validate(email, shipping)
    setErrors(found)
    if (Object.values(found).some(Boolean)) {
      const first = Object.keys(found)[0]
      document.getElementById(`checkout-${first}`)?.focus()
      return
    }

    setSubmitting(true)
    setFormError(null)
    try {
      let session: CheckoutSession | null = null
      try {
        session = JSON.parse(sessionStorage.getItem(SESSION_KEY) ?? 'null')
      } catch {
        session = null
      }
      const data = await api.post<CreateIntentResponse>('/api/checkout/create-intent', {
        email: email.trim(),
        shipping: { ...shipping, country: 'US' },
        items: lines.map((l) => ({ productId: l.productId, size: l.size, quantity: l.quantity })),
        ...(session ?? {}),
      })
      sessionStorage.setItem(
        SESSION_KEY,
        JSON.stringify({ orderId: data.order.id, paymentIntentId: data.paymentIntentId }),
      )
      setOrder(data.order)
      setClientSecret(data.clientSecret)
      setPricedCartKey(cartKey)
      setStep('payment')
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (err) {
      setFormError(errorMessage(err, "We couldn't start checkout. Please try again in a moment."))
    } finally {
      setSubmitting(false)
    }
  }

  if (!ready) {
    return (
      <div className="container-page py-24 text-center text-[15px] text-muted" aria-live="polite">
        Loading checkout…
      </div>
    )
  }

  if (lines.length === 0 && !order) {
    return (
      <EmptyState
        icon={<BagIcon size={26} />}
        title="Your bag is empty"
        description="Add something to your bag before checking out."
        actionLabel="Start shopping"
        actionTo="/shop"
      />
    )
  }

  const stateName = US_STATES.find((s) => s.code === shipping.state)?.name ?? shipping.state

  return (
    <div className="container-page pb-20 pt-8 md:pt-12">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h1 className="text-[38px] text-ink md:text-[48px]">Checkout</h1>
        <Link to="/cart" className="text-[14px] text-ink underline underline-offset-4 hover:no-underline">
          Back to bag
        </Link>
      </div>

      <ol className="mt-4 flex items-center gap-2 text-[13px]" aria-label="Checkout progress">
        <StepPill n={1} label="Details" active={step === 'details'} done={step === 'payment'} />
        <span className="h-px w-6 bg-border" aria-hidden />
        <StepPill n={2} label="Payment" active={step === 'payment'} done={false} />
      </ol>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-14">
        {/* Order summary first on mobile (collapsible), right column on desktop */}
        <div className="lg:order-2">
          <OrderSummary lines={lines} order={order} subtotal={order?.subtotal ?? subtotal} shippingCost={shippingCost} total={total} />
        </div>

        <div className="lg:order-1">
          {step === 'details' ? (
            <form onSubmit={handleContinue} noValidate className="space-y-8">
              <Section title="Contact" aside={!user && (
                <span className="text-[14px] text-muted">
                  Have an account?{' '}
                  <Link to="/login?redirect=%2Fcheckout" className="text-ink underline underline-offset-4">
                    Log in
                  </Link>
                </span>
              )}>
                <FormField
                  id="checkout-email"
                  label="Email"
                  type="email"
                  value={email}
                  onChange={(v) => {
                    setEmail(v)
                    if (errors.email) setErrors((e) => ({ ...e, email: '' }))
                  }}
                  autoComplete="email"
                  inputMode="email"
                  hint="We'll send your receipt and shipping updates here."
                  error={errors.email}
                  required
                />
              </Section>

              <Section title="Shipping address">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-6">
                  <FormField
                    id="checkout-name"
                    className="sm:col-span-6"
                    label="Full name"
                    value={shipping.name}
                    onChange={setField('name')}
                    autoComplete="shipping name"
                    error={errors.name}
                    required
                  />
                  <FormField
                    id="checkout-line1"
                    className="sm:col-span-6"
                    label="Street address"
                    value={shipping.line1}
                    onChange={setField('line1')}
                    autoComplete="shipping address-line1"
                    error={errors.line1}
                    required
                  />
                  <FormField
                    id="checkout-line2"
                    className="sm:col-span-6"
                    label="Apartment, suite, dorm"
                    optional
                    value={shipping.line2}
                    onChange={setField('line2')}
                    autoComplete="shipping address-line2"
                  />
                  <FormField
                    id="checkout-city"
                    className="sm:col-span-2"
                    label="City"
                    value={shipping.city}
                    onChange={setField('city')}
                    autoComplete="shipping address-level2"
                    error={errors.city}
                    required
                  />
                  <div className="flex flex-col gap-1.5 sm:col-span-2">
                    <label htmlFor="checkout-state" className="text-[13px] font-medium text-ink">
                      State
                    </label>
                    <select
                      id="checkout-state"
                      value={shipping.state}
                      onChange={(e) => setField('state')(e.target.value)}
                      autoComplete="shipping address-level1"
                      aria-invalid={errors.state ? true : undefined}
                      className={`${inputClasses} ${errors.state ? 'border-danger' : 'border-border focus:border-ink'}`}
                    >
                      <option value="">Select</option>
                      {US_STATES.map((s) => (
                        <option key={s.code} value={s.code}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                    {errors.state && <p className="text-[13px] text-danger">{errors.state}</p>}
                  </div>
                  <FormField
                    id="checkout-postalCode"
                    className="sm:col-span-2"
                    label="ZIP"
                    value={shipping.postalCode}
                    onChange={setField('postalCode')}
                    autoComplete="shipping postal-code"
                    inputMode="numeric"
                    maxLength={10}
                    error={errors.postalCode}
                    required
                  />
                </div>
                <p className="mt-3 text-[13px] text-muted">We currently ship within the United States.</p>
              </Section>

              {formError && (
                <p className="rounded-md bg-danger/5 px-4 py-3 text-[14px] text-danger" role="alert">
                  {formError}
                </p>
              )}

              <Button type="submit" size="lg" fullWidth disabled={submitting}>
                {submitting ? 'Saving…' : 'Continue to payment'}
              </Button>
            </form>
          ) : (
            <div className="space-y-6">
              <div className="rounded-xl bg-surface p-5 text-[14px] ring-1 ring-border">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-3">
                    <div>
                      <p className="text-muted">Contact</p>
                      <p className="text-ink">{email}</p>
                    </div>
                    <div>
                      <p className="text-muted">Ship to</p>
                      <p className="text-ink">
                        {shipping.name}, {shipping.line1}
                        {shipping.line2 && `, ${shipping.line2}`}, {shipping.city}, {stateName} {shipping.postalCode}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep('details')}
                    className="shrink-0 text-ink underline underline-offset-4 hover:no-underline"
                  >
                    Edit
                  </button>
                </div>
              </div>

              <Section title="Payment">
                <p className="-mt-2 mb-4 text-[14px] text-muted">All transactions are secure and encrypted.</p>
                {clientSecret && (
                  <Elements stripe={stripePromise} options={{ clientSecret, appearance: stripeAppearance }}>
                    <PaymentForm total={total} clientSecret={clientSecret} />
                  </Elements>
                )}
              </Section>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function StepPill({ n, label, active, done }: { n: number; label: string; active: boolean; done: boolean }) {
  return (
    <li className={`flex items-center gap-2 ${active || done ? 'text-ink' : 'text-muted'}`} aria-current={active ? 'step' : undefined}>
      <span
        className={`flex h-6 w-6 items-center justify-center rounded-full text-[12px] font-semibold ${
          active ? 'bg-ink text-white' : done ? 'bg-success text-white' : 'bg-border text-muted'
        }`}
      >
        {done ? '✓' : n}
      </span>
      {label}
    </li>
  )
}

function Section({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section>
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-[26px] text-ink">{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  )
}

function OrderSummary({
  lines,
  order,
  subtotal,
  shippingCost,
  total,
}: {
  lines: CartLine[]
  order: ApiOrder | null
  subtotal: number
  shippingCost: number
  total: number
}) {
  const [open, setOpen] = useState(false)
  // Once checkout has started, show exactly what was priced server-side.
  const items = useMemo(
    () =>
      order
        ? order.items.map((i) => ({ key: i.id, name: i.product.name, image: i.product.images?.[0], size: i.size, quantity: i.quantity, price: i.price }))
        : lines.map((l) => ({
            key: l.id,
            name: l.product.name,
            image: l.product.images?.[0],
            size: l.size,
            quantity: l.quantity,
            price: l.product.salePrice ?? l.product.price,
          })),
    [order, lines],
  )
  const count = items.reduce((n, i) => n + i.quantity, 0)

  return (
    <div className="rounded-xl bg-surface ring-1 ring-border lg:sticky lg:top-[92px]">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center justify-between p-5 text-left lg:hidden"
      >
        <span className="text-[15px] text-ink">
          {open ? 'Hide' : 'Show'} order summary <span className="text-muted">({count})</span>
        </span>
        <span className="text-[17px] font-semibold text-ink">{formatMoney(total)}</span>
      </button>

      <div className={`${open ? 'block' : 'hidden'} border-t border-border p-5 lg:block lg:border-0 lg:p-6`}>
        <h2 className="hidden text-[24px] text-ink lg:block">Order summary</h2>
        <ul className="divide-y divide-border lg:mt-4">
          {items.map((item) => (
            <li key={item.key} className="flex items-center gap-4 py-3">
              <div className="relative shrink-0">
                <div className="h-20 w-16 overflow-hidden rounded-md bg-paper">
                  <ProductImage src={item.image} alt={item.name} className="h-full w-full object-cover" />
                </div>
                <span className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-ink px-1 text-[11px] font-semibold text-white">
                  {item.quantity}
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 text-[14px] text-ink">{item.name}</p>
                <p className="text-[13px] text-muted">Size {item.size}</p>
              </div>
              <p className="text-[14px] font-medium text-ink">{formatMoney(item.price * item.quantity)}</p>
            </li>
          ))}
        </ul>
        <dl className="mt-4 space-y-2.5 border-t border-border pt-4 text-[15px]">
          <div className="flex justify-between">
            <dt className="text-muted">Subtotal</dt>
            <dd className="text-ink">{formatMoney(subtotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">Shipping</dt>
            <dd className={shippingCost === 0 ? 'font-medium text-success' : 'text-ink'}>
              {shippingCost === 0 ? 'Free' : formatMoney(shippingCost)}
            </dd>
          </div>
          <div className="flex justify-between border-t border-border pt-3 text-[18px] font-semibold">
            <dt className="text-ink">Total</dt>
            <dd className="text-ink">
              <span className="mr-1 text-[12px] font-normal text-muted">USD</span>
              {formatMoney(total)}
            </dd>
          </div>
        </dl>
      </div>
    </div>
  )
}

function PaymentForm({ total, clientSecret }: { total: number; clientSecret: string }) {
  const stripe = useStripe()
  const elements = useElements()
  const navigate = useNavigate()
  const { clearCart } = useCart()

  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!stripe || !elements) return

    setSubmitting(true)
    setError(null)

    // Payment methods that need a redirect (e.g. bank authentication) come
    // back to the confirmation page, which loads the order from the
    // payment_intent + client secret Stripe adds to the URL.
    const { error: confirmError, paymentIntent } = await stripe.confirmPayment({
      elements,
      redirect: 'if_required',
      confirmParams: { return_url: `${window.location.origin}/order-confirmation` },
    })

    if (confirmError) {
      setError(confirmError.message ?? 'Payment failed. Please try again.')
      setSubmitting(false)
      return
    }

    if (paymentIntent && (paymentIntent.status === 'succeeded' || paymentIntent.status === 'processing')) {
      sessionStorage.removeItem(SESSION_KEY)
      // The Stripe webhook clears the account cart server-side; this updates
      // the badge immediately and clears a guest's saved bag.
      try {
        await clearCart()
      } catch {
        // non-fatal
      }
      const params = new URLSearchParams({ payment_intent: paymentIntent.id, payment_intent_client_secret: clientSecret })
      navigate(`/order-confirmation?${params}`, { replace: true })
      return
    }

    setError('Payment did not complete. Please try again.')
    setSubmitting(false)
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6">
      <PaymentElement options={{ layout: 'tabs' }} />

      {error && (
        <p className="rounded-md bg-danger/5 px-4 py-3 text-[14px] text-danger" role="alert">
          {error}
        </p>
      )}

      <Button type="submit" size="lg" fullWidth disabled={!stripe || submitting}>
        {submitting ? 'Processing…' : `Pay ${formatMoney(total)}`}
      </Button>
      <p className="text-center text-[13px] text-muted">🔒 Payments are processed securely by Stripe.</p>
    </form>
  )
}
