import { CalendarDays } from "lucide-react"
import type { ReactNode } from "react"
import { Icon } from "@/components/ui/icon"
import { cn } from "@/lib/utils"

export function PageHeader({
  title,
  subtitle,
  actions,
  id,
}: {
  title: string
  subtitle?: string
  actions?: ReactNode
  id?: string
}) {
  return (
    <header className="mb-7 flex flex-wrap items-end justify-between gap-6">
      <div>
        <h1
          id={id}
          className="text-[clamp(2.1rem,3.4vw,3rem)] uppercase tracking-[-0.03em]"
        >
          {title}
        </h1>
        {subtitle ? (
          <p className="measure mt-2.5 font-medium text-[#333]">{subtitle}</p>
        ) : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-3">{actions}</div> : null}
    </header>
  )
}

export function DateChip({ label, className }: { label: string; className?: string }) {
  return (
    <span
      className={cn(
        "tabular inline-flex items-center gap-2 border-3 border-ink bg-surface px-[13px] py-[9px] text-[0.82rem] font-bold shadow-brutal-sm",
        className,
      )}
    >
      <Icon icon={CalendarDays} size={16} />
      {label}
    </span>
  )
}
