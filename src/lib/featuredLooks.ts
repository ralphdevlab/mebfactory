import type { Look } from '../components/RunwayLookbook'
import { CATEGORY_PILLS } from '../data/homeSections'
import { LOOKS } from '../data/lookbook'
import type { Product } from '../types'

export const schoolNameOf = (collection?: string) => CATEGORY_PILLS.find((p) => p.collection === collection)?.name

// The curated outfits from data/lookbook.ts, matched to products by name
// (ids differ between the local and live databases). Looks whose pieces
// are all missing are left out.
export function buildFeaturedLooks(products: Product[]): Look[] {
  const byName = new Map(products.map((p) => [p.name, p]))
  return LOOKS.flatMap((cfg) => {
    const pieces = cfg.pieces.map((n) => byName.get(n)).filter((p): p is Product => Boolean(p))
    if (pieces.length === 0) return []
    return [
      {
        id: cfg.title,
        title: cfg.title,
        school: schoolNameOf(cfg.collection),
        image: cfg.image ?? pieces[0].images?.[0],
        alt: `${cfg.title}: ${pieces.map((p) => p.name).join(' and ')}`,
        pieces,
      },
    ]
  })
}
