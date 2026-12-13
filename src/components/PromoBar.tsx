import { useCart } from '../context/CartContext'
import { formatMoney } from '../lib/money'
import { FREE_SHIPPING_THRESHOLD } from '../lib/shipping'

// Slim line above the header. With an empty bag it states the free-shipping
// rule; once something is in the bag it shows how far the shopper is from
// free shipping, with a thin progress bar.
export default function PromoBar() {
  const { subtotal } = useCart()
  const remaining = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal)
  const progress = Math.min(1, subtotal / FREE_SHIPPING_THRESHOLD)

  let message
  if (subtotal <= 0) {
    message = `Free shipping on orders over ${formatMoney(FREE_SHIPPING_THRESHOLD)} · Easy 30-day returns`
  } else if (remaining > 0) {
    message = `You're ${formatMoney(remaining)} away from free shipping`
  } else {
    message = "You've unlocked free shipping"
  }

  return (
    <div className="bg-ink text-white">
      <div className="container-page py-2 text-center">
        <p className="text-[12px] tracking-[0.04em]" aria-live="polite">
          {message}
        </p>
        {subtotal > 0 && (
          <div
            className="mx-auto mt-1.5 h-[3px] max-w-[220px] overflow-hidden rounded-full bg-white/15"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={FREE_SHIPPING_THRESHOLD}
            aria-valuenow={Math.min(subtotal, FREE_SHIPPING_THRESHOLD)}
            aria-label="Progress toward free shipping"
          >
            <div
              className="h-full origin-left rounded-full bg-[#CBB27A] transition-transform duration-500 ease-snappy"
              style={{ transform: `scaleX(${progress})` }}
            />
          </div>
        )}
      </div>
    </div>
  )
}
