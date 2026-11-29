import { AlertTriangle, Check } from "lucide-react"
import type { FeasibilityRow, PlanDetail } from "@/lib/api/plans"
import { formatDate, formatMinutes } from "@/lib/format"
import { cn } from "@/lib/utils"
import { Icon } from "@/components/ui/icon"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="text-right compact:text-left">
      <div className="text-[0.72rem] font-extrabold uppercase tracking-[0.08em]">{label}</div>
      <div className="tabular whitespace-nowrap font-display text-[1.45rem] tracking-[-0.03em]">
        {value}
      </div>
    </div>
  )
}

function taskSummary(plan: PlanDetail) {
  const keys = new Set<string>()
  plan.schedule.forEach((day) => {
    day.blocks.forEach((block) => {
      if (block.kind === "study") {
        const key = block.task_id ?? block.title_snapshot
        if (key) {
          keys.add(key)
        }
      }
    })
  })
  const count = keys.size
  const tasks = count === 1 ? "1 sarcină încadrată" : `${count} sarcini încadrate`
  const days = plan.days === 1 ? "1 zi" : `${plan.days} zile`
  const late =
    plan.late_count === 0
      ? "Nicio sarcină nu este programată după termen."
      : plan.late_count === 1
        ? "1 sarcină este programată după termen."
        : `${plan.late_count} sarcini sunt programate după termen.`
  return `${tasks} în ${days}. ${late}`
}

function DeficitTable({ rows }: { rows: FeasibilityRow[] }) {
  return (
    <div className="mt-4 border-3 border-ink bg-surface">
      <Table className="min-w-[520px]">
        <TableHeader>
          <TableRow className="border-t-0 hover:bg-ink">
            <TableHead>Termen</TableHead>
            <TableHead>Necesar</TableHead>
            <TableHead>Capacitate</TableHead>
            <TableHead>Deficit</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.deadline}>
              <TableCell className="tabular font-bold">{formatDate(row.deadline)}</TableCell>
              <TableCell className="tabular font-semibold">{formatMinutes(row.demand)}</TableCell>
              <TableCell className="tabular font-semibold">
                {formatMinutes(row.capacity)}
              </TableCell>
              <TableCell className="tabular font-bold text-late">
                {formatMinutes(row.deficit)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}

export function FeasibilityBanner({ plan }: { plan: PlanDetail }) {
  const deficits = plan.feasibility.filter((row) => !row.ok || row.deficit > 0)
  const rows = deficits.length > 0 ? deficits : plan.feasibility

  return (
    <section
      className={cn(
        "mb-[22px] border-3 border-ink px-[18px] py-4 shadow-brutal",
        plan.feasible ? "bg-highlight" : "bg-secondary",
      )}
    >
      <div className="flex flex-wrap items-center gap-3.5 compact:items-start">
        <div className="grid h-[46px] w-[46px] shrink-0 place-items-center border-3 border-ink bg-surface">
          <Icon icon={plan.feasible ? Check : AlertTriangle} size={26} strokeWidth={3} />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-[1.1rem] uppercase">
            {plan.feasible ? "Plan fezabil" : "Plan incomplet"}
          </h2>
          <p className="mt-[3px] text-[0.82rem] font-semibold">
            {plan.feasible
              ? taskSummary(plan)
              : "Capacitatea zilnică nu acoperă toate termenele. Vezi deficitul pe termene."}
          </p>
        </div>
        <div className="ml-auto flex gap-[18px] compact:ml-0 compact:w-full compact:justify-between">
          <Metric label="Studiu" value={formatMinutes(plan.total_study_minutes)} />
          <Metric label="Pauze" value={formatMinutes(plan.total_break_minutes)} />
          <Metric label="Întârzieri" value={String(plan.late_count)} />
        </div>
      </div>
      {!plan.feasible && rows.length > 0 ? <DeficitTable rows={rows} /> : null}
    </section>
  )
}
