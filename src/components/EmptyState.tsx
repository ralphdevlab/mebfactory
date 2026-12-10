import type { ReactNode } from 'react'
import Button, { LinkButton } from './Button'

interface EmptyStateProps {
  icon: ReactNode
  title: string
  description?: string
  actionLabel?: string
  actionTo?: string
  onAction?: () => void
  children?: ReactNode
}

export default function EmptyState({ icon, title, description, actionLabel, actionTo, onAction, children }: EmptyStateProps) {
  return (
    <div className="container-page flex animate-fade-up flex-col items-center justify-center py-24 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-hero text-ink">{icon}</div>
      <h1 className="mt-5 text-[30px] text-ink">{title}</h1>
      {description && <p className="mt-2 max-w-sm text-[15px] text-muted">{description}</p>}
      {actionLabel && actionTo && (
        <LinkButton to={actionTo} size="lg" className="mt-8 px-10">
          {actionLabel}
        </LinkButton>
      )}
      {actionLabel && onAction && !actionTo && (
        <Button size="lg" className="mt-8 px-10" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
      {children}
    </div>
  )
}
