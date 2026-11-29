import { Link, useParams } from "@tanstack/react-router"
import { useQuery } from "@tanstack/react-query"
import { getPlan } from "@/lib/api/plans"
import { toParsedApiError } from "@/lib/api/errors"
import { formatDateTime } from "@/lib/format"
import { queryKeys } from "@/lib/query/keys"
import { DateChip, PageHeader } from "@/components/app/page-header"
import { FeasibilityBanner } from "@/components/app/feasibility-banner"
import { PendingList } from "@/components/app/pending-list"
import { PlanDay } from "@/components/app/plan-day"
import { EmptyState, ErrorState } from "@/components/app/state"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { PlanHistory } from "./plan-history"
import { PlanSettingsPanel } from "./plan-settings-panel"

export function PlanDetailPage() {
  const params = useParams({ strict: false }) as { planId?: string }
  const planId = params.planId ?? ""

  const planQuery = useQuery({
    queryKey: queryKeys.plan(planId),
    queryFn: () => getPlan(planId),
    enabled: Boolean(planId),
  })

  if (planQuery.isPending) {
    return (
      <section>
        <PageHeader title="Plan de studiu" subtitle="Se încarcă snapshotul planului…" />
        <div className="grid grid-cols-[344px_minmax(0,1fr)] items-start gap-6 plan:grid-cols-1">
          <Skeleton className="h-[420px] w-full border-3" />
          <div className="flex flex-col gap-4">
            <Skeleton className="h-24 w-full border-3" />
            <Skeleton className="h-[360px] w-full border-3" />
          </div>
        </div>
      </section>
    )
  }

  if (planQuery.isError || !planQuery.data) {
    return (
      <section>
        <PageHeader title="Plan de studiu" subtitle="Snapshotul nu a putut fi încărcat." />
        <ErrorState
          message={toParsedApiError(planQuery.error).message}
          onRetry={() => void planQuery.refetch()}
        />
      </section>
    )
  }

  const plan = planQuery.data

  return (
    <section aria-labelledby="plan-detail-title">
      <PageHeader
        id="plan-detail-title"
        title="Plan de studiu"
        subtitle="Programul generat respectă termenele, importanța și capacitatea zilnică, cu pauze între blocuri."
        actions={
          <>
            <DateChip label={`Generat ${formatDateTime(plan.created_at)}`} />
            <Button asChild size="sm" variant="ghost">
              <Link to="/plans">Toate planurile</Link>
            </Button>
          </>
        }
      />
      <div className="grid grid-cols-[344px_minmax(0,1fr)] items-start gap-6 plan:grid-cols-1">
        <PlanSettingsPanel key={plan.id} initial={plan} />
        <div className="flex min-w-0 flex-col gap-6">
          <FeasibilityBanner plan={plan} />
          <div>
            {plan.schedule.length === 0 ? (
              <EmptyState
                title="Plan fără blocuri"
                hint="Nu există sarcini active de programat pentru setările alese."
              />
            ) : (
              plan.schedule.map((day, index) => (
                <PlanDay key={day.id} day={day} index={index} />
              ))
            )}
          </div>
          <PendingList pending={plan.pending} />
          <PlanHistory currentId={plan.id} />
        </div>
      </div>
    </section>
  )
}
