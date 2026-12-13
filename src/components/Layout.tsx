import { Outlet, useLocation } from 'react-router-dom'
import Navbar from './Navbar'
import Footer from './Footer'
import TrustStrip from './TrustStrip'
import CartDrawer from './CartDrawer'
import PromoBar from './PromoBar'

// Routes that show the trust strip immediately above the footer.
const TRUST_STRIP_PATHS = [/^\/$/, /^\/shop$/, /^\/product\//, /^\/cart$/]

export default function Layout() {
  const { pathname } = useLocation()
  const showTrustStrip = TRUST_STRIP_PATHS.some((re) => re.test(pathname))

  return (
    <div className="flex min-h-screen flex-col pb-[44px]">
      {/* Slim promo line; scrolls away so the sticky header stays short. */}
      <PromoBar />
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
