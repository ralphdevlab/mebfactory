import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

// Consistent section heading: optional small kicker, serif title, and an
// optional "View all" link on the right.
export default function SectionHeader({
  kicker,
  title,
  viewAllTo,
  viewAllLabel = 'View all',
  children,
}: {
  kicker?: string
  title: string
  viewAllTo?: string
  viewAllLabel?: string
  children?: ReactNode
}) {
  return (
    <div className="mb-5 flex items-end justify-between gap-4 md:mb-7">
      <div>
        {kicker && <p className="label mb-1.5 text-clay">{kicker}</p>}
        <h2 className="text-[28px] text-ink md:text-[36px]">{title}</h2>
        {children}
      </div>
      {viewAllTo && (
        <Link
          to={viewAllTo}
          className="shrink-0 pb-1 text-[13px] font-medium text-ink underline decoration-border underline-offset-4 transition-colors hover:decoration-ink"
        >
          {viewAllLabel} →
        </Link>
      )}
    </div>
  )
}
