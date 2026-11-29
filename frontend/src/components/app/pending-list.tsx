import type { PendingTask } from "@/lib/api/plans"
import { formatMinutes, plural } from "@/lib/format"
import { Panel } from "./panel"

export function PendingList({ pending }: { pending: PendingTask[] }) {
  return (
    <Panel
      title="Neprogramate"
      action={
        <span className="inline-flex items-center border-2 border-ink bg-soft px-1.5 py-0.5 text-[0.72rem] font-extrabold uppercase tracking-[0.06em] text-muted">
          {plural(pending.length, "sarcină", "sarcini")}
        </span>
      }
      bodyClassName="flex flex-col gap-2.5"
      className="mt-2"
    >
      {pending.length === 0 ? (
        <p className="text-[0.86rem] font-semibold text-muted">
          Toate sarcinile au fost programate.
        </p>
      ) : (
        pending.map((task) => (
          <div
            key={`${task.id ?? task.title}-${task.due_date}`}
            className="flex items-center gap-2.5 text-[0.86rem] font-semibold"
          >
            <span aria-hidden="true" className="h-3 w-3 shrink-0 border-2 border-ink bg-secondary" />
            <span className="min-w-0 flex-1">
              {task.title} — {formatMinutes(task.remaining)} rămase
            </span>
          </div>
        ))
      )}
    </Panel>
  )
}
