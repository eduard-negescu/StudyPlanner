import { Link, useNavigate } from "@tanstack/react-router"
import {
  addDays,
  differenceInCalendarDays,
  format,
  parseISO,
  startOfToday,
} from "date-fns"
import { ro } from "date-fns/locale"
import { ArrowRight, Loader2, Play, RefreshCw, Zap } from "lucide-react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { checkSession } from "@/lib/api/auth"
import { createPlan, getPlan, listPlans, type PlanSummary } from "@/lib/api/plans"
import { listTasks } from "@/lib/api/tasks"
import { toParsedApiError } from "@/lib/api/errors"
import {
  formatMinutes,
  formatTodayChip,
  formatWeekday,
  isTaskLate,
  kindSelectLabels,
  plural,
} from "@/lib/format"
import { queryKeys } from "@/lib/query/keys"
import { cn } from "@/lib/utils"
import { DateChip, PageHeader } from "@/components/app/page-header"
import { Panel } from "@/components/app/panel"
import { StatTile } from "@/components/app/stat-tile"
import { TaskRow } from "@/components/app/task-row"
import { EmptyState, ErrorState } from "@/components/app/state"
import { KindChip } from "@/components/app/kind-chip"
import { Button } from "@/components/ui/button"
import { Icon } from "@/components/ui/icon"
import { Skeleton } from "@/components/ui/skeleton"

function deadlineWhen(dueDate: string) {
  const days = differenceInCalendarDays(parseISO(dueDate), startOfToday())
  const date = format(parseISO(dueDate), "d MMMM", { locale: ro })
  if (days < 0) {
    return `Restant din ${date}`
  }
  if (days === 0) {
    return `Astăzi · ${date}`
  }
  if (days === 1) {
    return `Mâine · ${date}`
  }
  return `În ${days} zile · ${date}`
}

function WeeklyBars({
  startDate,
  days,
}: {
  startDate: string
  days: Array<{ day: string; study_minutes: number }>
}) {
  const minutesByDay = new Map(days.map((day) => [day.day, day.study_minutes]))
  const visible = Array.from({ length: 7 }, (_, index) => {
    const day = format(addDays(parseISO(startDate), index), "yyyy-MM-dd")
    return { day, study_minutes: minutesByDay.get(day) ?? 0 }
  })
  const max = Math.max(...visible.map((day) => day.study_minutes), 1)
  return (
    <div>
      <div
        role="img"
        aria-label={`Studiu pe zile: ${visible
          .map((day) => `${formatWeekday(day.day)} ${day.study_minutes} min`)
          .join(", ")}`}
        className="flex h-[84px] items-end gap-2 border-b-3 border-ink"
      >
        {visible.map((day) => (
          <div key={day.day} className="flex h-full flex-1 flex-col justify-end">
            <div
              className={cn(
                day.study_minutes > 0 &&
                  "border-3 border-ink bg-surface shadow-[2px_2px_0_var(--color-ink)]",
              )}
              style={{
                height: `${day.study_minutes > 0 ? Math.max((day.study_minutes / max) * 100, 6) : 0}%`,
              }}
            />
          </div>
        ))}
      </div>
      <div aria-hidden="true" className="mt-1.5 flex gap-2">
        {visible.map((day) => (
          <span
            key={day.day}
            className="flex-1 text-center text-[0.7rem] font-extrabold tracking-[0.04em]"
          >
            {formatWeekday(day.day)}
          </span>
        ))}
      </div>
    </div>
  )
}

export function DashboardPage() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  const meQuery = useQuery({
    queryKey: queryKeys.me,
    queryFn: checkSession,
    staleTime: Infinity,
  })
  const tasksQuery = useQuery({
    queryKey: queryKeys.tasks({ status: "all" }),
    queryFn: () => listTasks({ status: "all" }),
  })
  const plansQuery = useQuery({
    queryKey: queryKeys.plans,
    queryFn: () => listPlans(1),
  })

  const latestPlan = plansQuery.data?.[0]
  const latestPlanId = latestPlan?.id
  const planDetailQuery = useQuery({
    queryKey: queryKeys.plan(latestPlanId ?? ""),
    queryFn: () => getPlan(latestPlanId ?? ""),
    enabled: Boolean(latestPlanId),
  })

  const regenerateMutation = useMutation({
    mutationFn: (plan: PlanSummary) =>
      createPlan({
        start_date: plan.start_date,
        days: plan.days,
        start_minute: plan.start_minute,
        daily_minutes: plan.daily_minutes,
        block_minutes: plan.block_minutes,
        break_minutes: plan.break_minutes,
      }),
    onSuccess: async (plan) => {
      queryClient.setQueryData(queryKeys.plan(plan.id), plan)
      await queryClient.invalidateQueries({ queryKey: queryKeys.plans })
      toast.success("Plan regenerat.")
      void navigate({ to: "/plans/$planId", params: { planId: plan.id } })
    },
    onError: (error) => toast.error(toParsedApiError(error).message),
  })

  const tasks = tasksQuery.data ?? []
  const total = tasks.length
  const remaining = tasks.filter((task) => !task.done).length
  const done = tasks.filter((task) => task.done).length
  const late = tasks.filter((task) => isTaskLate(task.due_date, task.done)).length
  const upcoming = tasks.filter((task) => !task.done).slice(0, 5)
  const nextTask = tasks.find((task) => !task.done)
  const firstName = meQuery.data?.display_name?.trim().split(/\s+/)[0]

  const subtitle =
    tasksQuery.isSuccess && total > 0
      ? `Bună${firstName ? `, ${firstName}` : ""}. Ai ${plural(remaining, "sarcină de terminat", "sarcini de terminat")} și un plan care respectă termenele. Vezi mai jos ce urmează.`
      : `Bună${firstName ? `, ${firstName}` : ""}. Adaugă sarcini, importă opere pentru Bac și generează primul tău plan.`

  return (
    <section aria-labelledby="dashboard-title">
      <PageHeader
        id="dashboard-title"
        title="Panou"
        subtitle={subtitle}
        actions={
          <>
            <DateChip label={formatTodayChip()} />
            <Button asChild variant="primary">
              <Link to="/plans">
                <Icon icon={Zap} size={18} />
                Generează plan
              </Link>
            </Button>
          </>
        }
      />

      {tasksQuery.isError ? (
        <ErrorState
          message={toParsedApiError(tasksQuery.error).message}
          onRetry={() => void tasksQuery.refetch()}
          className="mb-7"
        />
      ) : tasksQuery.isPending ? (
        <div className="mb-7 grid grid-cols-3 gap-5 compact:grid-cols-1">
          {[0, 1, 2].map((tile) => (
            <Skeleton key={tile} className="h-[150px] w-full border-3" />
          ))}
        </div>
      ) : (
        <div className="mb-7 grid grid-cols-3 gap-5 compact:grid-cols-1">
          <StatTile
            ground="primary"
            value={remaining}
            label="Rămase"
            sub={`din ${plural(total, "sarcină", "sarcini")}`}
          />
          <StatTile
            ground="highlight"
            value={done}
            label="Finalizate"
            sub="recapitulează ritmul"
          />
          <StatTile
            ground="secondary"
            value={late}
            label="Restante"
            sub="au depășit termenul"
          />
        </div>
      )}

      <div className="grid grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] items-start gap-6 plan:grid-cols-1">
        <Panel
          title="Sarcini apropiate"
          bodyClassName="p-0"
          action={
            <Button asChild size="sm" variant="ghost">
              <Link to="/tasks">
                Vezi toate
                <Icon icon={ArrowRight} size={15} />
              </Link>
            </Button>
          }
        >
          {tasksQuery.isPending ? (
            <div className="flex flex-col gap-2 p-3">
              {[0, 1, 2, 3].map((row) => (
                <Skeleton key={row} className="h-14 w-full border-0" />
              ))}
            </div>
          ) : upcoming.length === 0 ? (
            <div className="p-[18px]">
              <EmptyState
                title="Nicio sarcină activă"
                hint="Adaugă o sarcină sau importă opere pentru Bac."
                action={
                  <Button asChild size="sm" variant="primary">
                    <Link to="/tasks">Adaugă sarcină</Link>
                  </Button>
                }
              />
            </div>
          ) : (
            upcoming.map((task) => <TaskRow key={task.id} task={task} />)
          )}
        </Panel>

        <div className="flex flex-col gap-6">
          <Panel
            title="Cel mai recent plan"
            tone="accent"
            action={
              latestPlan ? (
                <span className={`inline-flex items-center border-2 border-ink px-1.5 py-0.5 text-[0.72rem] font-extrabold uppercase tracking-[0.06em] ${latestPlan.feasible ? "bg-highlight" : "bg-secondary"}`}>
                  {latestPlan.feasible ? "Fezabil" : "Incomplet"}
                </span>
              ) : null
            }
          >
            {plansQuery.isPending ? (
              <div className="flex flex-col gap-3">
                <Skeleton className="h-10 w-full border-0" />
                <Skeleton className="h-[84px] w-full border-0" />
              </div>
            ) : plansQuery.isError ? (
              <ErrorState
                message={toParsedApiError(plansQuery.error).message}
                onRetry={() => void plansQuery.refetch()}
              />
            ) : latestPlan ? (
              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap gap-5">
                  <div>
                    <div className="text-[0.72rem] font-extrabold uppercase tracking-[0.08em]">
                      Studiu
                    </div>
                    <div className="tabular whitespace-nowrap font-display text-[1.45rem] tracking-[-0.03em]">
                      {formatMinutes(latestPlan.total_study_minutes)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[0.72rem] font-extrabold uppercase tracking-[0.08em]">
                      Pauze
                    </div>
                    <div className="tabular whitespace-nowrap font-display text-[1.45rem] tracking-[-0.03em]">
                      {formatMinutes(latestPlan.total_break_minutes)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[0.72rem] font-extrabold uppercase tracking-[0.08em]">
                      Zile
                    </div>
                    <div className="tabular whitespace-nowrap font-display text-[1.45rem] tracking-[-0.03em]">
                      {latestPlan.days}
                    </div>
                  </div>
                </div>
                {planDetailQuery.data ? (
                  <WeeklyBars startDate={planDetailQuery.data.start_date} days={planDetailQuery.data.schedule} />
                ) : planDetailQuery.isError ? (
                  <ErrorState
                    message={toParsedApiError(planDetailQuery.error).message}
                    onRetry={() => void planDetailQuery.refetch()}
                  />
                ) : (
                  <Skeleton className="h-[84px] w-full border-0" />
                )}
                <div className="flex flex-wrap gap-2.5">
                  <Button asChild size="sm" variant="dark">
                    <Link to="/plans/$planId" params={{ planId: latestPlan.id }}>
                      Vezi planul
                    </Link>
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="default"
                    disabled={regenerateMutation.isPending}
                    onClick={() => regenerateMutation.mutate(latestPlan)}
                  >
                    <Icon
                      icon={regenerateMutation.isPending ? Loader2 : RefreshCw}
                      size={14}
                      className={regenerateMutation.isPending ? "animate-spin" : undefined}
                    />
                    Regenerează
                  </Button>
                </div>
              </div>
            ) : (
              <EmptyState
                title="Niciun plan generat"
                hint="Setează sesiunea și generează primul plan."
                action={
                  <Button asChild size="sm" variant="dark">
                    <Link to="/plans">Generează plan</Link>
                  </Button>
                }
              />
            )}
          </Panel>

          <Panel title="Următorul termen">
            {tasksQuery.isPending ? (
              <Skeleton className="h-24 w-full border-0" />
            ) : nextTask ? (
              <div className="flex flex-col gap-3.5">
                <div
                  className={`text-[0.72rem] font-extrabold uppercase tracking-[0.1em] ${
                    isTaskLate(nextTask.due_date, nextTask.done) ? "text-late" : ""
                  }`}
                >
                  {deadlineWhen(nextTask.due_date)}
                </div>
                <div className="font-display text-[1.18rem] leading-[1.05] tracking-[-0.02em]">
                  {nextTask.title}
                </div>
                <div className="flex flex-wrap items-center gap-2 text-[0.8rem] font-semibold text-[#2b2b2b]">
                  <KindChip kind={nextTask.kind} />
                  <span>
                    {formatMinutes(nextTask.minutes)} · importanță{" "}
                    {nextTask.importance === 3
                      ? "ridicată"
                      : nextTask.importance === 2
                        ? "medie"
                        : "scăzută"}
                  </span>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="primary"
                  className="self-start"
                  onClick={() => toast.success(`Sesiune pornită: ${nextTask.title}`)}
                >
                  <Icon icon={Play} size={16} />
                  Începe studiul
                </Button>
              </div>
            ) : (
              <EmptyState
                title="Niciun termen apropiat"
                hint={`Adaugă o sarcină de tip ${kindSelectLabels.homework.toLowerCase()} sau importă opere pentru Bac.`}
              />
            )}
          </Panel>
        </div>
      </div>
    </section>
  )
}
