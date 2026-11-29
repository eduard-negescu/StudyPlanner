import type { TaskFilters } from "@/lib/api/tasks"

export const queryKeys = {
  me: ["me"] as const,
  tasks: (filters: TaskFilters) => ["tasks", filters] as const,
  tasksAll: ["tasks"] as const,
  catalog: ["catalog"] as const,
  plans: ["plans"] as const,
  plan: (id: string) => ["plan", id] as const,
}
