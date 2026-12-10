import { Outlet, useLocation } from 'react-router-dom'
import Navbar from './Navbar'
import Footer from './Footer'
import TrustStrip from './TrustStrip'
import CartDrawer from './CartDrawer'
import { FREE_SHIPPING_THRESHOLD } from '../lib/shipping'

// Routes that show the trust strip immediately above the footer.
const TRUST_STRIP_PATHS = [/^\/$/, /^\/shop$/, /^\/product\//, /^\/cart$/]

export default function Layout() {
  const { pathname } = useLocation()
  const showTrustStrip = TRUST_STRIP_PATHS.some((re) => re.test(pathname))

  return (
    <div className="flex min-h-screen flex-col pb-[44px]">
      {/* Slim promo line; scrolls away so the sticky header stays short. */}
      <div className="bg-ink text-white">
        <p className="container-page py-2 text-center text-[12px] tracking-[0.04em]">
          Free shipping on orders over ${FREE_SHIPPING_THRESHOLD} · Easy 30-day returns
        </p>
      </div>
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      {showTrustStrip && <TrustStrip />}
      <Footer />
      <CartDrawer />
    </div>
  )
}
