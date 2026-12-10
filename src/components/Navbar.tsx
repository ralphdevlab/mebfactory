import { useEffect, useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import SearchBar from './SearchBar'
import MobileDrawer from './MobileDrawer'
import { useCart } from '../context/CartContext'
import { useAuth } from '../context/AuthContext'
import { PRIMARY_LINKS } from '../data/nav'
import { AccountIcon, BagIcon, HeartIcon, MenuIcon, SearchIcon } from './icons'

const iconButton =
  'relative flex h-10 w-10 items-center justify-center rounded-full text-ink transition-colors hover:bg-hero'

function Logo({ className = '' }: { className?: string }) {
  return (
    <Link to="/" className={`font-serif font-bold italic tracking-[0.04em] text-gold ${className}`}>
      MEBFACTORY
    </Link>
  )
}

function CartBadge({ count }: { count: number }) {
  if (count <= 0) return null
  return (
    <span className="absolute right-0.5 top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-clay px-1 text-[10px] font-semibold leading-none text-white">
      {count > 99 ? '99+' : count}
    </span>
  )
}

export default function Navbar() {
  const { itemCount, openDrawer } = useCart()
  const { user, isAdmin } = useAuth()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const bagLabel = `Open bag, ${itemCount} ${itemCount === 1 ? 'item' : 'items'}`

  return (
    <header
      className={`sticky top-0 z-50 border-b bg-bg/90 backdrop-blur-md transition-shadow ${
        scrolled ? 'border-border shadow-[0_1px_12px_rgb(31_27_24/0.06)]' : 'border-transparent'
      }`}
    >
      {/* Desktop */}
      <div className="container-page hidden h-[68px] items-center md:flex">
        <Logo className="w-[220px] shrink-0 text-[22px]" />

        <nav className="mx-auto flex items-center gap-1" aria-label="Main">
          {PRIMARY_LINKS.map((link) => (
            <NavLink
              key={link.label}
              to={link.to}
              end
              className={({ isActive }) =>
                `rounded-full px-4 py-2 text-[13px] font-medium uppercase tracking-[0.08em] transition-colors ${
                  isActive && !link.to.includes('#') && !link.to.includes('?') ? 'bg-hero text-ink' : 'text-ink hover:bg-hero'
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex w-[220px] shrink-0 items-center justify-end gap-1">
          {isAdmin && (
            <Link
              to="/admin"
              className="mr-1 rounded-full border border-border px-3 py-1.5 text-[12px] font-medium uppercase tracking-[0.08em] text-ink hover:bg-hero"
            >
              Admin
            </Link>
          )}
          <button type="button" aria-label="Search" onClick={() => setSearchOpen((v) => !v)} className={iconButton}>
            <SearchIcon size={20} />
          </button>
          <Link to={user ? '/account?tab=wishlist' : '/login?redirect=%2Faccount%3Ftab%3Dwishlist'} aria-label="Wishlist" className={iconButton}>
            <HeartIcon size={20} />
          </Link>
          <Link to={user ? '/account' : '/login'} aria-label={user ? 'Your account' : 'Log in'} className={iconButton}>
            <AccountIcon size={20} />
          </Link>
          <button type="button" aria-label={bagLabel} onClick={openDrawer} className={iconButton}>
            <BagIcon size={20} />
            <CartBadge count={itemCount} />
          </button>
        </div>
      </div>

      {/* Mobile */}
      <div className="flex h-[56px] items-center justify-between px-2 md:hidden">
        <div className="flex w-[88px] items-center">
          <button type="button" aria-label="Open menu" onClick={() => setDrawerOpen(true)} className={iconButton}>
            <MenuIcon size={22} />
          </button>
          <button type="button" aria-label="Search" onClick={() => setSearchOpen((v) => !v)} className={iconButton}>
            <SearchIcon size={20} />
          </button>
        </div>
        <Logo className="text-[19px]" />
        <div className="flex w-[88px] items-center justify-end">
          <Link to={user ? '/account' : '/login'} aria-label={user ? 'Your account' : 'Log in'} className={iconButton}>
            <AccountIcon size={20} />
          </Link>
          <button type="button" aria-label={bagLabel} onClick={openDrawer} className={iconButton}>
            <BagIcon size={21} />
            <CartBadge count={itemCount} />
          </button>
        </div>
      </div>

      {searchOpen && <SearchBar onClose={() => setSearchOpen(false)} />}

      <MobileDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onOpenSearch={() => {
          setDrawerOpen(false)
          setSearchOpen(true)
        }}
      />
    </header>
  )
}
