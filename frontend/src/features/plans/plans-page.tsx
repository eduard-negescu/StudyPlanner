import { Link } from "@tanstack/react-router"
import { useQuery } from "@tanstack/react-query"
import { listPlans } from "@/lib/api/plans"
import { formatMinutes } from "@/lib/format"
import { queryKeys } from "@/lib/query/keys"
import { PageHeader } from "@/components/app/page-header"
import { Panel } from "@/components/app/panel"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { PlanHistory } from "./plan-history"
import { PlanSettingsPanel } from "./plan-settings-panel"

export function PlansPage() {
  const plansQuery = useQuery({
    queryKey: queryKeys.plans,
    queryFn: () => listPlans(20),
  })
  const latest = plansQuery.data?.[0]

  return (
    <section aria-labelledby="plans-title">
      <PageHeader
        id="plans-title"
        title="Plan de studiu"
        subtitle="Setează perioada și capacitatea zilnică, apoi generează un program cu blocuri de studiu și pauze, în funcție de termene și importanță."
      />
      <div className="grid grid-cols-[344px_minmax(0,1fr)] items-start gap-6 plan:grid-cols-1">
        <PlanSettingsPanel />
        <div className="flex min-w-0 flex-col gap-6">
          {plansQuery.isPending ? (
            <Skeleton className="h-40 w-full border-3" />
          ) : latest ? (
            <Panel
              title="Ultimul plan"
              tone="accent"
              action={
                <span className={`inline-flex items-center border-2 border-ink px-1.5 py-0.5 text-[0.72rem] font-extrabold uppercase tracking-[0.06em] ${latest.feasible ? "bg-highlight" : "bg-secondary"}`}>
                  {latest.feasible ? "Fezabil" : "Incomplet"}
                </span>
              }
            >
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div className="flex flex-wrap gap-5">
                  <div>
                    <div className="text-[0.72rem] font-extrabold uppercase tracking-[0.08em]">
                      Studiu
                    </div>
                    <div className="tabular whitespace-nowrap font-display text-[1.45rem] tracking-[-0.03em]">
                      {formatMinutes(latest.total_study_minutes)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[0.72rem] font-extrabold uppercase tracking-[0.08em]">
                      Pauze
                    </div>
                    <div className="tabular whitespace-nowrap font-display text-[1.45rem] tracking-[-0.03em]">
                      {formatMinutes(latest.total_break_minutes)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[0.72rem] font-extrabold uppercase tracking-[0.08em]">
                      Zile
                    </div>
                    <div className="tabular whitespace-nowrap font-display text-[1.45rem] tracking-[-0.03em]">
                      {latest.days}
                    </div>
                  </div>
                </div>
                <Button asChild size="sm" variant="dark">
                  <Link to="/plans/$planId" params={{ planId: latest.id }}>
                    Vezi planul
                  </Link>
                </Button>
              </div>
            </Panel>
          ) : null}
          <PlanHistory />
        </div>
      </div>
    </section>
  )
}
