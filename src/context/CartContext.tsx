import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { api } from '../lib/api'
import { mapApiProduct, type ApiProduct } from '../lib/products'
import { useAuth } from './AuthContext'
import type { CartLine, Product } from '../types'

interface ApiCartItem {
  id: string
  productId: string
  size: string
  quantity: number
  product: ApiProduct
}

function mapApiCartItem(item: ApiCartItem): CartLine {
  return {
    id: item.id,
    productId: item.productId,
    size: item.size,
    quantity: item.quantity,
    product: mapApiProduct(item.product),
  }
}

interface CartContextValue {
  lines: CartLine[]
  addToCart: (product: Product, size: string, quantity?: number) => Promise<void>
  removeFromCart: (id: string) => Promise<void>
  updateQuantity: (id: string, quantity: number) => Promise<void>
  clearCart: () => Promise<void>
  // False while the cart is still loading (e.g. right after login).
  ready: boolean
  // The slide-out mini cart. addToCart opens it so shoppers see what they
  // added and can go straight to checkout.
  drawerOpen: boolean
  openDrawer: () => void
  closeDrawer: () => void
  itemCount: number
  subtotal: number
}

const CartContext = createContext<CartContextValue | undefined>(undefined)

const GUEST_CART_KEY = 'guestCart'

function loadGuestCart(): CartLine[] {
  try {
    const raw = localStorage.getItem(GUEST_CART_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const { user, loading: authLoading } = useAuth()
  // Guests start from whatever they had saved in this browser, so a page
  // refresh (or opening the site again later) doesn't empty their bag.
  const [lines, setLines] = useState<CartLine[]>(loadGuestCart)
  const [ready, setReady] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)
  // Stable identities so effects that depend on them don't re-run each render.
  const openDrawer = useCallback(() => setDrawerOpen(true), [])
  const closeDrawer = useCallback(() => setDrawerOpen(false), [])

  // Re-sync whenever login state changes. On login, any guest lines saved in
  // this browser are added to the account's cart (the backend merges
  // repeated product+size adds into one line) before the account cart is
  // loaded, so shoppers who log in at checkout keep what they picked.
  // Logging out goes back to an empty guest cart.
  useEffect(() => {
    if (authLoading) return
    let cancelled = false

    if (!user) {
      setLines(loadGuestCart())
      setReady(true)
      return
    }

    async function syncAccountCart() {
      const guestLines = loadGuestCart()
      for (const line of guestLines) {
        try {
          await api.post('/api/cart', { productId: line.productId, size: line.size, quantity: line.quantity })
        } catch {
          // A product that was deleted since it was added just gets dropped.
        }
      }
      localStorage.removeItem(GUEST_CART_KEY)
      const items = await api.get<ApiCartItem[]>('/api/cart')
      if (!cancelled) {
        setLines(items.map(mapApiCartItem))
        setReady(true)
      }
    }

    setReady(false)
    syncAccountCart().catch(() => {
      if (!cancelled) setReady(true)
    })
    return () => {
      cancelled = true
    }
  }, [user, authLoading])

  // Keep the saved guest cart in step with what's on screen.
  useEffect(() => {
    if (!user && ready) {
      localStorage.setItem(GUEST_CART_KEY, JSON.stringify(lines))
    }
  }, [lines, user, ready])

  const addToCart = async (product: Product, size: string, quantity = 1) => {
    setDrawerOpen(true)
    if (user) {
      const item = mapApiCartItem(await api.post<ApiCartItem>('/api/cart', { productId: product.id, size, quantity }))
      setLines((prev) =>
        prev.some((l) => l.id === item.id) ? prev.map((l) => (l.id === item.id ? item : l)) : [...prev, item],
      )
      return
    }

    // Guest cart: merge into an existing line for the same product+size
    // instead of adding a duplicate row, matching how the backend cart
    // already behaves for repeated adds.
    setLines((prev) => {
      const existing = prev.find((l) => l.productId === product.id && l.size === size)
      if (existing) {
        return prev.map((l) =>
          l.productId === product.id && l.size === size ? { ...l, quantity: l.quantity + quantity } : l,
        )
      }
      return [...prev, { id: crypto.randomUUID(), productId: product.id, size, quantity, product }]
    })
  }

  const removeFromCart = async (id: string) => {
    if (user) {
      await api.delete(`/api/cart/${id}`)
    }
    setLines((prev) => prev.filter((l) => l.id !== id))
  }

  const updateQuantity = async (id: string, quantity: number) => {
    if (quantity <= 0) {
      await removeFromCart(id)
      return
    }
    if (user) {
      await api.patch(`/api/cart/${id}`, { quantity })
    }
    setLines((prev) => prev.map((l) => (l.id === id ? { ...l, quantity } : l)))
  }

  const clearCart = async () => {
    if (user) {
      await api.delete('/api/cart')
    }
    setLines([])
  }

  const itemCount = useMemo(() => lines.reduce((sum, l) => sum + l.quantity, 0), [lines])

  const subtotal = useMemo(
    () => lines.reduce((sum, l) => sum + (l.product.salePrice ?? l.product.price) * l.quantity, 0),
    [lines],
  )

  const value: CartContextValue = {
    lines,
    addToCart,
    removeFromCart,
    updateQuantity,
    clearCart,
    ready,
    drawerOpen,
    openDrawer,
    closeDrawer,
    itemCount,
    subtotal,
  }

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used within a CartProvider')
  return ctx
}
