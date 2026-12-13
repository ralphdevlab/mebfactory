import { CATEGORY_PILLS } from '../data/homeSections'
import { useSchool } from '../context/SchoolContext'

// "Shop by school" row of two-color school circles below the hero. Picking one
// sets selectedSchool in SchoolContext (persisted to localStorage), which
// filters the homepage sections in place; picking it again, or "All",
// clears it.
export default function CategoryPills() {
  const { selectedSchool, setSelectedSchool } = useSchool()

  const item = (active: boolean) =>
    `group flex w-[76px] shrink-0 flex-col items-center gap-2 rounded-lg py-1 focus-visible:outline-offset-4 ${
      active ? '' : 'opacity-90 hover:opacity-100'
    }`
  const ring = (active: boolean) =>
    `flex h-[68px] w-[68px] items-center justify-center rounded-full p-[3px] ring-2 transition-[box-shadow] duration-200 ease-snappy ${
      active ? 'ring-ink' : 'ring-transparent group-hover:ring-border'
    }`

  return (
    <div className="scrollbar-hide -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:justify-between md:px-0">
      <button
        type="button"
        onClick={() => setSelectedSchool(null)}
        aria-pressed={!selectedSchool}
        className={item(!selectedSchool)}
      >
        <span className={ring(!selectedSchool)}>
          <span className="flex h-full w-full items-center justify-center rounded-full bg-surface text-[12px] font-semibold uppercase tracking-[0.06em] text-ink shadow-[inset_0_0_0_1px_var(--color-border)]">
            All
          </span>
        </span>
        <span className="text-[12px] font-medium text-ink">All</span>
      </button>
      {CATEGORY_PILLS.map((pill) => {
        const isActive = selectedSchool === pill.collection
        return (
          <button
            key={pill.collection}
            type="button"
            onClick={() => setSelectedSchool(isActive ? null : pill.collection)}
            aria-pressed={isActive}
            aria-label={pill.name}
            title={pill.name}
            className={item(isActive)}
          >
            <span className={ring(isActive)}>
              <span
                className="block h-full w-full rounded-full shadow-inner"
                style={{ background: `linear-gradient(135deg, ${pill.color} 50%, ${pill.secondaryColor} 50%)` }}
              />
            </span>
            <span className="text-[12px] font-medium text-ink" aria-hidden>
              {pill.label}
            </span>
          </button>
        )
      })}
    </div>
  )
}
