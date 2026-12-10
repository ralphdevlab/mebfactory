// Matches the "Free shipping over $75" promise shown across the site.
export const FREE_SHIPPING_THRESHOLD = 75;
export const STANDARD_SHIPPING = 7.95;

export function shippingFor(subtotal: number): number {
  return subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING;
}

export function roundMoney(n: number): number {
  return Math.round(n * 100) / 100;
}
