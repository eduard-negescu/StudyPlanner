import type { PlanDayOut } from "@/lib/api/plans"
import { formatLongDate, formatMinutes } from "@/lib/format"
import { TimelineBlock } from "./timeline-block"

export function PlanDay({ day, index }: { day: PlanDayOut; index: number }) {
  return (
    <article className="mb-5 border-3 border-ink bg-surface shadow-brutal">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b-3 border-ink bg-primary px-4 py-3 compact:flex-col compact:items-start compact:gap-1">
        <span className="font-display text-[1.02rem] uppercase tracking-[0.01em]">
          Ziua {index + 1} · {formatLongDate(day.day)}
        </span>
        <span className="tabular text-[0.75rem] font-extrabold uppercase tracking-[0.04em]">
          {formatMinutes(day.study_minutes)} studiu · {formatMinutes(day.break_minutes)} pauză
        </span>
      </header>
      <div>
        {day.blocks.map((block, blockIndex) => (
          <TimelineBlock key={block.id} block={block} first={blockIndex === 0} />
        ))}
      </div>
    </article>
  )
}
