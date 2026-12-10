import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import CartLineItem from './CartLineItem'
import FreeShippingMeter from './FreeShippingMeter'
import { LinkButton } from './Button'
import { formatMoney } from '../lib/money'
import { BagIcon, CloseIcon } from './icons'
import { useCart } from '../context/CartContext'

// Slide-out mini cart. Opens when something is added (or the bag icon is
// clicked), so shoppers get clear confirmation and a one-click path to
// checkout without leaving the page they're on.
export default function CartDrawer() {
  const { lines, itemCount, subtotal, drawerOpen, closeDrawer } = useCart()
  const { pathname } = useLocation()
  const panelRef = useRef<HTMLDivElement>(null)

  // Close on navigation and on Escape; lock page scroll while open.
  useEffect(() => {
    closeDrawer()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname])

  useEffect(() => {
    if (!drawerOpen) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && closeDrawer()
    document.addEventListener('keydown', onKey)
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    panelRef.current?.focus()
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prevOverflow
    }
  }, [drawerOpen, closeDrawer])

  if (!drawerOpen) return null

  return (
    <div className="fixed inset-0 z-[1000]">
      <div className="absolute inset-0 animate-[fade-up_0.2s_ease-out] bg-ink/40" onClick={closeDrawer} aria-hidden />
      <div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label="Your bag"
        className="absolute inset-y-0 right-0 flex w-full max-w-[420px] animate-slide-in flex-col bg-bg shadow-pop focus:outline-none"
      >
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <h2 className="text-[24px] text-ink">
            Your bag <span className="font-sans text-[14px] font-normal text-muted">({itemCount})</span>
          </h2>
          <button
            type="button"
            onClick={closeDrawer}
            aria-label="Close bag"
            className="flex h-10 w-10 items-center justify-center rounded-full text-ink hover:bg-hero"
          >
            <CloseIcon size={20} />
          </button>
        </div>

        {lines.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-hero">
              <BagIcon size={24} />
            </div>
            <p className="mt-4 text-[22px] font-serif text-ink">Your bag is empty</p>
            <p className="mt-1 text-[14px] text-muted">Find something you love for game day.</p>
            <LinkButton to="/shop" className="mt-6" onClick={closeDrawer}>
              Start shopping
            </LinkButton>
          </div>
        ) : (
          <>
            <div className="border-b border-border px-5 py-4">
              <FreeShippingMeter subtotal={subtotal} />
            </div>
            <div className="flex-1 divide-y divide-border overflow-y-auto px-5">
              {lines.map((line) => (
                <CartLineItem key={line.id} line={line} compact onNavigate={closeDrawer} />
              ))}
            </div>
            <div className="border-t border-border bg-surface px-5 pb-6 pt-4">
              <div className="flex items-baseline justify-between">
                <p className="text-[15px] text-ink">Subtotal</p>
                <p className="text-[18px] font-semibold text-ink">{formatMoney(subtotal)}</p>
              </div>
              <p className="mt-1 text-[13px] text-muted">Shipping calculated at checkout.</p>
              <LinkButton to="/checkout" size="lg" fullWidth className="mt-4">
                Checkout
              </LinkButton>
              <LinkButton to="/cart" variant="secondary" fullWidth className="mt-2">
                View bag
              </LinkButton>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
