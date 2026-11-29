import { Link, useNavigate } from "@tanstack/react-router"
import { Loader2, RefreshCw, Trash2 } from "lucide-react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import {
  createPlan,
  deletePlan,
  listPlans,
  type PlanGenerateRequest,
  type PlanSummary,
} from "@/lib/api/plans"
import { toParsedApiError } from "@/lib/api/errors"
import { formatDate } from "@/lib/format"
import { queryKeys } from "@/lib/query/keys"
import { Panel } from "@/components/app/panel"
import { EmptyState, ErrorState } from "@/components/app/state"
import { Button } from "@/components/ui/button"
import { Icon } from "@/components/ui/icon"
import { Skeleton } from "@/components/ui/skeleton"

function summaryLabel(plan: PlanSummary) {
  const days = plan.days === 1 ? "1 zi" : `${plan.days} zile`
  const status = plan.feasible ? "fezabil" : "incomplet"
  const late =
    plan.late_count === 0
      ? "0 întârzieri"
      : plan.late_count === 1
        ? "1 întârziere"
        : `${plan.late_count} întârzieri`
  return `${days} · ${plan.daily_minutes} min/zi · ${status} · ${late}`
}

function regeneratePayload(plan: PlanSummary): PlanGenerateRequest {
  return {
    start_date: plan.start_date,
    days: plan.days,
    start_minute: plan.start_minute,
    daily_minutes: plan.daily_minutes,
    block_minutes: plan.block_minutes,
    break_minutes: plan.break_minutes,
  }
}

export function PlanHistory({ currentId }: { currentId?: string }) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  const plansQuery = useQuery({
    queryKey: queryKeys.plans,
    queryFn: () => listPlans(20),
  })

  const regenerateMutation = useMutation({
    mutationFn: (plan: PlanSummary) => createPlan(regeneratePayload(plan)),
    onSuccess: async (plan) => {
      queryClient.setQueryData(queryKeys.plan(plan.id), plan)
      await queryClient.invalidateQueries({ queryKey: queryKeys.plans })
      toast.success("Plan regenerat.")
      void navigate({ to: "/plans/$planId", params: { planId: plan.id } })
    },
    onError: (error) => toast.error(toParsedApiError(error).message),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deletePlan(id),
    onSuccess: async (_data, id) => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.plans })
      queryClient.removeQueries({ queryKey: queryKeys.plan(id) })
      toast.success("Plan șters.")
      if (currentId === id) {
        void navigate({ to: "/plans" })
      }
    },
    onError: (error) => toast.error(toParsedApiError(error).message),
  })

  const handleDelete = (plan: PlanSummary) => {
    if (window.confirm(`Ștergi planul din ${formatDate(plan.created_at)}?`)) {
      deleteMutation.mutate(plan.id)
    }
  }

  const plans = plansQuery.data ?? []

  return (
    <Panel
      title="Istoric planuri"
      bodyClassName="p-0"
      action={
        <span className="inline-flex items-center border-2 border-ink bg-soft px-1.5 py-0.5 text-[0.72rem] font-extrabold uppercase tracking-[0.06em] text-muted">
          {plans.length} {plans.length === 1 ? "plan" : "planuri"}
        </span>
      }
    >
      {plansQuery.isError ? (
        <div className="p-[18px]">
          <ErrorState
            message={toParsedApiError(plansQuery.error).message}
            onRetry={() => void plansQuery.refetch()}
          />
        </div>
      ) : plansQuery.isPending ? (
        <div className="flex flex-col gap-2 p-[18px]">
          {[0, 1, 2].map((row) => (
            <Skeleton key={row} className="h-14 w-full border-0" />
          ))}
        </div>
      ) : plans.length === 0 ? (
        <div className="p-[18px]">
          <EmptyState
            title="Niciun plan generat"
            hint="Setează sesiunea și generează primul plan de studiu."
          />
        </div>
      ) : (
        plans.map((plan) => (
          <div
            key={plan.id}
            className="flex flex-wrap items-center gap-3.5 border-t-3 border-ink px-[18px] py-[13px] transition-colors first:border-t-0 hover:bg-[#fff7cc]"
          >
            <div className="min-w-0 flex-1">
              <div className="text-[0.9rem] font-bold">
                Plan din {formatDate(plan.created_at)}
              </div>
              <div className="tabular mt-0.5 text-[0.78rem] font-semibold text-muted">
                {summaryLabel(plan)}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button asChild size="sm" variant="ghost">
                <Link to="/plans/$planId" params={{ planId: plan.id }}>
                  Reîncarcă
                </Link>
              </Button>
              <Button
                type="button"
                size="sm"
                variant="default"
                disabled={regenerateMutation.isPending}
                onClick={() => regenerateMutation.mutate(plan)}
              >
                <Icon
                  icon={regenerateMutation.isPending ? Loader2 : RefreshCw}
                  size={14}
                  className={regenerateMutation.isPending ? "animate-spin" : undefined}
                />
                Regenerează
              </Button>
              <Button
                type="button"
                size="iconSm"
                variant="danger"
                aria-label={`Șterge planul din ${formatDate(plan.created_at)}`}
                disabled={deleteMutation.isPending}
                onClick={() => handleDelete(plan)}
              >
                <Icon icon={Trash2} size={15} />
              </Button>
            </div>
          </div>
        ))
      )}
    </Panel>
  )
}
