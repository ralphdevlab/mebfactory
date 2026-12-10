import { formatMoney } from '../lib/money'
import { FREE_SHIPPING_THRESHOLD } from '../lib/shipping'

// "You're $12 away from free shipping" with a progress bar.
export default function FreeShippingMeter({ subtotal }: { subtotal: number }) {
  const remaining = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal)
  const progress = Math.min(1, subtotal / FREE_SHIPPING_THRESHOLD)

  return (
    <div>
      <p className="text-[13px] text-ink">
        {remaining > 0 ? (
          <>
            You're <span className="font-semibold">{formatMoney(remaining)}</span> away from free shipping
          </>
        ) : (
          <>
            <span className="font-semibold">You've unlocked free shipping</span> 🎉
          </>
        )}
      </p>
      <div
        className="mt-2 h-1.5 overflow-hidden rounded-full bg-border"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={FREE_SHIPPING_THRESHOLD}
        aria-valuenow={Math.min(subtotal, FREE_SHIPPING_THRESHOLD)}
        aria-label="Progress toward free shipping"
      >
        <div
          className={`h-full rounded-full transition-[width] duration-500 ${remaining > 0 ? 'bg-ink' : 'bg-success'}`}
          style={{ width: `${progress * 100}%` }}
        />
      </div>
    </div>
  )
}
