import type { TaskOut } from "@/lib/api/tasks"
import { dueLabel, formatDate, isTaskLate } from "@/lib/format"
import { cn } from "@/lib/utils"
import { ImportanceBars } from "./importance-bars"
import { KindChip, KindSwatch } from "./kind-chip"

export function TaskRow({ task }: { task: TaskOut }) {
  const late = isTaskLate(task.due_date, task.done)
  return (
    <div className="flex items-center gap-3.5 border-t-3 border-ink px-[18px] py-3.5 transition-colors first:border-t-0 hover:bg-[#fff7cc]">
      <KindSwatch kind={task.kind} />
      <div className="min-w-0 flex-1">
        <div
          className={cn(
            "text-[0.95rem] font-bold",
            task.done && "text-[#666] line-through",
          )}
        >
          {task.title}
        </div>
        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[0.76rem] font-semibold text-[#1f1f1f]">
          <KindChip kind={task.kind} />
          <span>Adăugat {formatDate(task.created_at)}</span>
        </div>
      </div>
      <ImportanceBars value={task.importance} />
      <span
        className={cn(
          "tabular whitespace-nowrap text-[0.8rem] font-bold",
          late && "text-late",
        )}
      >
        {dueLabel(task.due_date, task.done)}
      </span>
    </div>
  )
}
