import { Coffee } from "lucide-react"
import type { PlanBlockOut } from "@/lib/api/plans"
import { formatDate, formatMinutes, timeRange } from "@/lib/format"
import { cn } from "@/lib/utils"
import { Icon } from "@/components/ui/icon"
import { LateChip } from "./kind-chip"

export function TimelineBlock({ block, first }: { block: PlanBlockOut; first: boolean }) {
  const isBreak = block.kind === "break"
  return (
    <div
      className={cn(
        "grid grid-cols-[116px_minmax(0,1fr)_auto] items-center gap-3.5 px-4 py-[11px] compact:grid-cols-[96px_minmax(0,1fr)]",
        !first && "border-t-2 border-ink",
        isBreak && "bg-[#faf8ef]",
        block.late && "bg-[#fff0f5]",
      )}
    >
      <span className="tabular text-[0.78rem] font-extrabold tracking-[0.01em]">
        {timeRange(block.start_minute, block.minutes)}
      </span>
      <div className="min-w-0">
        <div
          className={cn(
            "flex flex-wrap items-center gap-2.5 text-[0.9rem] font-bold",
            isBreak && "font-semibold italic text-[#4a4a4a]",
          )}
        >
          {isBreak ? <Icon icon={Coffee} size={15} /> : null}
          <span className={cn(isBreak && "not-italic")}>
            {isBreak ? "Pauză" : block.title_snapshot ?? "Sarcină ștearsă"}
          </span>
          <span
            className={cn(
              "border-2 border-ink px-1.5 py-px font-body text-[0.72rem] font-extrabold uppercase tracking-[0.05em]",
              isBreak ? "bg-soft text-[#4a4a4a]" : "bg-primary text-ink",
            )}
          >
            {isBreak ? "Pauză" : "Studiu"}
          </span>
        </div>
      </div>
      <div className="flex items-center justify-end gap-2 compact:col-start-2 compact:justify-start">
        {block.late ? <LateChip /> : null}
        {!block.late && !isBreak && block.due_snapshot ? (
          <span className="tabular inline-flex items-center whitespace-nowrap border-2 border-ink bg-soft px-1.5 py-0.5 text-[0.72rem] font-extrabold uppercase tracking-[0.06em] text-muted">
            Termen {formatDate(block.due_snapshot)}
          </span>
        ) : null}
        {isBreak ? (
          <span className="tabular inline-flex items-center whitespace-nowrap border-2 border-ink bg-soft px-1.5 py-0.5 text-[0.72rem] font-extrabold uppercase tracking-[0.06em] text-muted">
            {formatMinutes(block.minutes)}
          </span>
        ) : null}
      </div>
    </div>
  )
}
