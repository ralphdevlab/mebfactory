export default function ProductCardSkeleton() {
  return (
    <div className="animate-pulse" aria-hidden>
      <div className="aspect-[3/4] rounded-lg bg-paper" />
      <div className="pt-3">
        <div className="h-2.5 w-10 rounded-full bg-border" />
        <div className="mt-2 h-3 w-32 rounded-full bg-border" />
        <div className="mt-2 h-3 w-12 rounded-full bg-border" />
      </div>
    </div>
  )
}
