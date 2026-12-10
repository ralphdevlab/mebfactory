import { Link } from 'react-router-dom'

const FOOTER_COLUMNS = [
  {
    heading: 'Shop',
    links: [
      { label: 'New Arrivals', to: '/shop?new=true' },
      { label: 'Woman', to: '/shop?category=woman' },
      { label: 'Man', to: '/shop?category=man' },
      { label: 'Sale', to: '/shop?sale=true' },
    ],
  },
  {
    heading: 'Help',
    links: [
      { label: 'Shipping', to: '/shop' },
      { label: 'Returns', to: '/shop' },
      { label: 'Size Guide', to: '/size-guide' },
      { label: 'Contact', to: '/contact' },
    ],
  },
  {
    heading: 'Company',
    links: [
      { label: 'Our Story', to: '/shop' },
      { label: 'Sustainability', to: '/shop' },
      { label: 'Careers', to: '/shop' },
    ],
  },
  {
    heading: 'Account',
    links: [
      { label: 'My Account', to: '/account' },
      { label: 'Orders', to: '/account' },
      { label: 'Wishlist', to: '/account?tab=wishlist' },
    ],
  },
]

export default function Footer() {
  return (
    <footer className="mt-auto bg-ink text-white/80">
      <div className="container-page grid grid-cols-2 gap-10 py-14 md:grid-cols-[1.4fr_repeat(4,1fr)]">
        <div className="col-span-2 md:col-span-1">
          <Link to="/" className="font-serif text-[24px] font-bold italic tracking-[0.04em] text-white">
            MEBFACTORY
          </Link>
          <p className="mt-3 max-w-xs text-[14px] leading-relaxed text-white/60">
            Boutique collegiate style for game day and every day after.
          </p>
        </div>
        {FOOTER_COLUMNS.map((col) => (
          <nav key={col.heading} aria-label={col.heading}>
            <p className="mb-4 text-[12px] font-medium uppercase tracking-[0.12em] text-white">{col.heading}</p>
            <ul className="flex flex-col gap-2.5">
              {col.links.map((link) => (
                <li key={link.label}>
                  <Link to={link.to} className="text-[14px] text-white/65 transition-colors hover:text-white">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>

      <div className="border-t border-white/10">
        <div className="container-page flex flex-col gap-2 py-5 text-[12px] text-white/50 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} MEBFACTORY</p>
          <p className="tracking-[0.08em]">Visa · Mastercard · Amex</p>
        </div>
      </div>
    </footer>
  )
}
