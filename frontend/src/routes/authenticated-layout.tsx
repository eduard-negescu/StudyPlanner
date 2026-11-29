import { Outlet } from "@tanstack/react-router"
import { AppShell } from "@/components/app/app-shell"

export function AuthenticatedLayout() {
  return (
    <AppShell>
      <Outlet />
    </AppShell>
  )
}
