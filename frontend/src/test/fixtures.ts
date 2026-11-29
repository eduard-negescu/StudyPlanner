import type { TaskOut } from "@/lib/api/tasks"

export function makeTask(overrides: Partial<TaskOut> = {}): TaskOut {
  return {
    id: "11111111-1111-1111-1111-111111111111",
    title: "Examen Matematică",
    kind: "exam",
    due_date: "2026-12-02",
    importance: 3,
    minutes: 120,
    done: false,
    created_at: "2026-11-25T10:00:00Z",
    updated_at: "2026-11-25T10:00:00Z",
    ...overrides,
  }
}
