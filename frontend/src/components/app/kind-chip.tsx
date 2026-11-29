import type { TaskKind } from "@/lib/format"
import { kindLabels } from "@/lib/format"
import { cn } from "@/lib/utils"

const kindClasses: Record<TaskKind, string> = {
  bac_work: "bg-primary",
  exam: "bg-secondary",
  homework: "bg-accent",
  other: "bg-highlight",
}

export function KindChip({ kind, className }: { kind: TaskKind; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center whitespace-nowrap border-2 border-ink px-1.5 py-0.5 font-body text-[0.72rem] font-extrabold uppercase tracking-[0.06em] text-ink",
        kindClasses[kind],
        className,
      )}
    >
      {kindLabels[kind]}
    </span>
  )
}

export function KindSwatch({ kind, className }: { kind: TaskKind; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn("h-3.5 w-3.5 shrink-0 border-2 border-ink", kindClasses[kind], className)}
    />
  )
}

export function LateChip({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center whitespace-nowrap border-2 border-ink bg-secondary px-1.5 py-0.5 font-body text-[0.72rem] font-extrabold uppercase tracking-[0.06em] text-ink",
        className,
      )}
    >
      După termen
    </span>
  )
}
