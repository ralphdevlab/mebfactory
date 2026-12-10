import type { Tag } from '../types'

export default function ProductTag({ tag }: { tag: Tag }) {
  if (!tag) return null

  const isSale = tag === 'sale'

  return (
    <span
      className={`absolute left-2.5 top-2.5 rounded-full px-2.5 py-1 text-[11px] font-medium uppercase tracking-[0.06em] ${
        isSale ? 'bg-clay text-white' : 'bg-white/95 text-ink shadow-sm'
      }`}
    >
      {isSale ? 'Sale' : 'New'}
    </span>
  )
}
