import {
  createRootRouteWithContext,
  createRoute,
  createRouter,
  redirect,
} from "@tanstack/react-router"
import type { QueryClient } from "@tanstack/react-query"
import { checkSession } from "@/lib/api/auth"
import { queryKeys } from "@/lib/query/keys"
import { queryClient } from "@/lib/query/client"
import { LoginPage } from "@/features/auth/login-page"
import { RegisterPage } from "@/features/auth/register-page"
import { DashboardPage } from "@/features/dashboard/dashboard-page"
import { TasksPage } from "@/features/tasks/tasks-page"
import { CatalogPage } from "@/features/catalog/catalog-page"
import { PlansPage } from "@/features/plans/plans-page"
import { PlanDetailPage } from "@/features/plans/plan-detail-page"
import { AuthenticatedLayout } from "@/routes/authenticated-layout"
import { NotFoundPage } from "@/routes/not-found-page"
import { RootLayout } from "@/routes/root-layout"

export interface RouterContext {
  queryClient: QueryClient
}

const rootRoute = createRootRouteWithContext<RouterContext>()({
  component: RootLayout,
  notFoundComponent: NotFoundPage,
})

const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/login",
  beforeLoad: async ({ context }) => {
    const user = await checkSession()
    if (user) {
      context.queryClient.setQueryData(queryKeys.me, user)
      throw redirect({ to: "/" })
    }
  },
  component: LoginPage,
})

const registerRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/register",
  beforeLoad: async ({ context }) => {
    const user = await checkSession()
    if (user) {
      context.queryClient.setQueryData(queryKeys.me, user)
      throw redirect({ to: "/" })
    }
  },
  component: RegisterPage,
})

const authenticatedRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: "_authenticated",
  beforeLoad: async ({ context }) => {
    const user = await checkSession()
    if (!user) {
      throw redirect({ to: "/login" })
    }
    context.queryClient.setQueryData(queryKeys.me, user)
  },
  component: AuthenticatedLayout,
})

const dashboardRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: "/",
  component: DashboardPage,
})

const tasksRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: "/tasks",
  component: TasksPage,
})

const catalogRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: "/catalog",
  component: CatalogPage,
})

const plansRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: "/plans",
  component: PlansPage,
})

const planDetailRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: "/plans/$planId",
  component: PlanDetailPage,
})

const routeTree = rootRoute.addChildren([
  loginRoute,
  registerRoute,
  authenticatedRoute.addChildren([
    dashboardRoute,
    tasksRoute,
    catalogRoute,
    plansRoute,
    planDetailRoute,
  ]),
])

export const router = createRouter({
  routeTree,
  context: { queryClient },
  defaultPreload: "intent",
  defaultPendingMs: 200,
  scrollRestoration: true,
})

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router
  }
}
