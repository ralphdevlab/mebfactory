const ITEMS = [
  { title: 'Free shipping over $75', body: 'A flat $7.95 on smaller orders.', icon: TruckIcon },
  { title: 'Easy 30-day returns', body: 'Not the right fit? Send it back.', icon: ReturnIcon },
  { title: 'Secure checkout', body: 'Payments encrypted and processed by Stripe.', icon: LockIcon },
]

export default function TrustStrip() {
  return (
    <section aria-label="Why shop with us" className="mt-16 border-y border-border bg-surface">
      <div className="container-page grid grid-cols-1 gap-6 py-8 md:grid-cols-3 md:gap-10 md:py-10">
        {ITEMS.map((item) => (
          <div key={item.title} className="flex items-start gap-4">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-hero text-ink">
              <item.icon />
            </span>
            <div>
              <p className="text-[15px] font-medium text-ink">{item.title}</p>
              <p className="mt-0.5 text-[14px] text-muted">{item.body}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

function TruckIcon() {
  return (
    <svg
      className="h-5 w-5 shrink-0"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
    >
      <path d="M1 3h13v13H1z" />
      <path d="M14 8h4l3 3v5h-7V8z" />
      <circle cx="5.5" cy="18.5" r="1.5" />
      <circle cx="17.5" cy="18.5" r="1.5" />
    </svg>
  )
}

function ReturnIcon() {
  return (
    <svg
      className="h-5 w-5 shrink-0"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
    >
      <path d="M3 12a9 9 0 1 0 3-6.7" />
      <path d="M3 3v5h5" />
    </svg>
  )
}

function LockIcon() {
  return (
    <svg
      className="h-5 w-5 shrink-0"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
    >
      <rect x="4" y="11" width="16" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
  )
}
