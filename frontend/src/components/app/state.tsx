import { AlertTriangle, Inbox, RotateCcw } from "lucide-react"
import type { ReactNode } from "react"
import { Button } from "@/components/ui/button"
import { Icon } from "@/components/ui/icon"
import { cn } from "@/lib/utils"

export function EmptyState({
  title,
  hint,
  action,
  className,
}: {
  title: string
  hint?: string
  action?: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center gap-2 border-3 border-dashed border-ink bg-soft px-6 py-9 text-center",
        className,
      )}
    >
      <Icon icon={Inbox} size={26} />
      <p className="font-display text-[0.95rem] uppercase">{title}</p>
      {hint ? <p className="max-w-[46ch] text-[0.84rem] font-semibold text-muted">{hint}</p> : null}
      {action}
    </div>
  )
}

export function ErrorState({
  message,
  onRetry,
  className,
}: {
  message: string
  onRetry?: () => void
  className?: string
}) {
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-wrap items-center gap-3 border-3 border-ink bg-secondary px-4 py-3",
        className,
      )}
    >
      <Icon icon={AlertTriangle} size={20} />
      <p className="flex-1 text-[0.86rem] font-bold">{message}</p>
      {onRetry ? (
        <Button type="button" size="sm" variant="dark" onClick={onRetry}>
          <Icon icon={RotateCcw} size={15} />
          Reîncearcă
        </Button>
      ) : null}
    </div>
  )
}
