import { Link, useNavigate, useRouterState } from "@tanstack/react-router"
import {
  BookOpen,
  CalendarDays,
  LayoutDashboard,
  ListChecks,
  LogOut,
} from "lucide-react"
import type { ReactNode } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { checkSession, logout } from "@/lib/api/auth"
import { toParsedApiError } from "@/lib/api/errors"
import { initials } from "@/lib/format"
import { queryKeys } from "@/lib/query/keys"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Icon } from "@/components/ui/icon"

const navItems = [
  { to: "/", label: "Panou", icon: LayoutDashboard, exact: true },
  { to: "/tasks", label: "Sarcini", icon: ListChecks, exact: false },
  { to: "/catalog", label: "Opere pentru Bac", icon: BookOpen, exact: false },
  { to: "/plans", label: "Plan de studiu", icon: CalendarDays, exact: false },
] as const

export function AppShell({ children }: { children: ReactNode }) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const pathname = useRouterState({ select: (state) => state.location.pathname })

  const meQuery = useQuery({
    queryKey: queryKeys.me,
    queryFn: checkSession,
    staleTime: Infinity,
  })

  const logoutMutation = useMutation({
    mutationFn: logout,
    onError: (error) => toast.error(toParsedApiError(error).message),
    onSettled: () => {
      queryClient.clear()
      toast.success("Te-ai delogat.")
      void navigate({ to: "/login" })
    },
  })

  const user = meQuery.data
  const displayName = user?.display_name?.trim() || user?.email || "Cont"
  const email = user?.email ?? ""

  const isActive = (to: string, exact: boolean) =>
    exact ? pathname === to : pathname === to || pathname.startsWith(`${to}/`)

  return (
    <div className="grid min-h-dvh grid-cols-[272px_minmax(0,1fr)] shell:grid-cols-1">
      <a
        href="#main"
        className="absolute left-[-999px] top-0 z-[100] border-3 border-ink bg-primary px-4 py-2.5 font-extrabold focus:left-3 focus:top-3"
      >
        Sari la conținut
      </a>
      <aside
        aria-label="Navigare principală"
        className="sidebar sticky top-0 flex h-dvh flex-col gap-[26px] border-r-3 border-ink bg-paper px-5 py-[22px] shell:static shell:h-auto shell:flex-row shell:items-center shell:gap-4 shell:overflow-x-auto shell:border-b-3 shell:border-r-0 shell:px-4 shell:py-3.5"
      >
        <div className="flex flex-none items-center gap-3.5">
          <div className="grid h-[54px] w-[54px] place-items-center border-3 border-ink bg-ink font-display text-xl tracking-[-0.03em] text-primary shadow-[4px_4px_0_var(--color-primary)]">
            SP
          </div>
          <div className="shell:hidden">
            <div className="font-display text-[1.32rem] tracking-[-0.03em]">StudyPlanner</div>
            <div className="mt-0.5 text-[0.75rem] font-semibold text-muted">
              Organizează-ți studiul
            </div>
          </div>
        </div>

        <nav aria-label="Secțiuni" className="flex flex-col gap-2.5 shell:flex-row shell:gap-2">
          <div
            aria-hidden="true"
            className="text-[0.68rem] font-extrabold uppercase tracking-[0.14em] text-muted shell:hidden"
          >
            Meniu
          </div>
          {navItems.map((item) => {
            const active = isActive(item.to, item.exact)
            return (
              <Link
                key={item.to}
                to={item.to}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "press flex items-center gap-3 border-3 px-[13px] py-[11px] text-[0.98rem] font-bold shell:whitespace-nowrap shell:px-[11px] shell:py-2 shell:text-[0.84rem]",
                  active
                    ? "border-ink bg-primary shadow-[5px_5px_0_var(--color-ink)]"
                    : "border-transparent hover:-translate-x-0.5 hover:-translate-y-0.5 hover:border-ink hover:bg-[#fff5c4] hover:shadow-[4px_4px_0_var(--color-ink)]",
                )}
              >
                <Icon icon={item.icon} size={20} />
                {item.label}
              </Link>
            )
          })}
        </nav>

        <div className="mt-auto border-t-3 border-ink pt-4 shell:hidden">
          <div className="flex items-center gap-3 border-3 border-ink bg-surface p-2.5 shadow-[4px_4px_0_var(--color-ink)]">
            <div
              aria-hidden="true"
              className="grid h-[38px] w-[38px] flex-none place-items-center border-3 border-ink bg-accent font-display text-[0.9rem]"
            >
              {initials(displayName)}
            </div>
            <div className="min-w-0">
              <div className="truncate text-[0.92rem] font-bold">{displayName}</div>
              <div className="truncate text-[0.75rem] font-semibold text-muted">{email}</div>
            </div>
            <Button
              type="button"
              size="iconSm"
              variant="default"
              className="ml-auto"
              aria-label="Ieșire din cont"
              disabled={logoutMutation.isPending}
              onClick={() => logoutMutation.mutate()}
            >
              <Icon icon={LogOut} size={15} />
            </Button>
          </div>
        </div>
      </aside>

      <main className="min-w-0" id="main">
        <div aria-hidden="true" className="grid h-2.5 grid-cols-4 border-b-3 border-ink">
          <span className="bg-primary" />
          <span className="bg-secondary" />
          <span className="bg-accent" />
          <span className="bg-highlight" />
        </div>
        <div className="mx-auto w-full max-w-content px-[34px] pb-16 pt-[26px] shell:px-[18px] shell:pb-14 shell:pt-[22px]">
          {children}
        </div>
      </main>
    </div>
  )
}
