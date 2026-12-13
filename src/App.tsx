import { lazy, Suspense } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { ThemeProvider } from './context/ThemeContext'
import { AuthProvider } from './context/AuthContext'
import { CartProvider } from './context/CartContext'
import { WishlistProvider } from './context/WishlistContext'
import Layout from './components/Layout'
import WIPBanner from './components/WIPBanner'
import Home from './pages/Home'
import Shop from './pages/Shop'
import ProductDetail from './pages/ProductDetail'
import Cart from './pages/Cart'
import Login from './pages/Login'
import Register from './pages/Register'
import Account from './pages/Account'
import Contact from './pages/Contact'
import Checkout from './pages/Checkout'
import OrderConfirmation from './pages/OrderConfirmation'
import SizeGuide from './pages/SizeGuide'
import Changelog from './pages/Changelog'
import Admin from './pages/Admin'

// Loaded on demand so its animation library (GSAP) doesn't slow down the
// rest of the store.
const Lookbook = lazy(() => import('./pages/Lookbook'))

function App() {
  return (
    <BrowserRouter>
      {/* ThemeProvider is outermost since it applies CSS custom properties
          to document.documentElement as soon as the active theme loads,
          independent of auth state. AuthProvider wraps Cart/WishlistProvider
          because both call useAuth() to decide whether to sync with the
          backend or keep guest-only local state. */}
      <ThemeProvider>
        <AuthProvider>
          <CartProvider>
            <WishlistProvider>
              {/* Rendered outside the Layout <Routes> so the banner is
                  present on every route, including the admin dashboard. */}
              <WIPBanner />
              <Routes>
                <Route element={<Layout />}>
                  <Route path="/" element={<Home />} />
                  <Route path="/shop" element={<Shop />} />
                  <Route
                    path="/lookbook"
                    element={
                      <Suspense fallback={<div className="h-[70vh] animate-pulse bg-hero" />}>
                        <Lookbook />
                      </Suspense>
                    }
                  />
                  <Route path="/product/:id" element={<ProductDetail />} />
                  <Route path="/cart" element={<Cart />} />
                  <Route path="/login" element={<Login />} />
                  <Route path="/register" element={<Register />} />
                  <Route path="/account" element={<Account />} />
                  <Route path="/contact" element={<Contact />} />
                  <Route path="/checkout" element={<Checkout />} />
                  <Route path="/order-confirmation" element={<OrderConfirmation />} />
                  <Route path="/size-guide" element={<SizeGuide />} />
                  <Route path="/changelog" element={<Changelog />} />
                </Route>
                {/* Outside Layout - the admin dashboard has its own dark
                    sidebar shell, not the storefront navbar/announcement
                    bar/footer. */}
                <Route path="/admin" element={<Admin />} />
              </Routes>
            </WishlistProvider>
          </CartProvider>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  )
}

export default App
