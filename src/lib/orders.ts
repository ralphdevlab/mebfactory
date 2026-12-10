import type { ApiProduct } from './products'

export interface ApiOrderItem {
  id: string
  productId: string
  size: string
  quantity: number
  price: number
  product: ApiProduct
}

export interface ApiOrder {
  id: string
  status: string
  total: number
  // Present on orders placed since checkout started collecting an address.
  subtotal?: number | null
  shippingCost?: number
  email?: string | null
  shippingName?: string | null
  shippingLine1?: string | null
  shippingLine2?: string | null
  shippingCity?: string | null
  shippingState?: string | null
  shippingPostalCode?: string | null
  createdAt: string
  items: ApiOrderItem[]
}

// "Jane Doe · 1 Main St, Apt 2 · Gainesville, FL 32601", or null if the
// order predates address collection.
export function formatShippingAddress(order: ApiOrder): string[] | null {
  if (!order.shippingLine1) return null
  return [
    order.shippingName,
    [order.shippingLine1, order.shippingLine2].filter(Boolean).join(', '),
    `${order.shippingCity ?? ''}, ${order.shippingState ?? ''} ${order.shippingPostalCode ?? ''}`.trim(),
  ].filter((l): l is string => Boolean(l))
}
