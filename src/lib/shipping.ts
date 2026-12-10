// Mirrors backend/src/lib/shipping.ts. The backend's numbers are what's
// actually charged; these only drive what the shopper sees before paying.
export const FREE_SHIPPING_THRESHOLD = 75
export const STANDARD_SHIPPING = 7.95

export function shippingFor(subtotal: number): number {
  return subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING
}
