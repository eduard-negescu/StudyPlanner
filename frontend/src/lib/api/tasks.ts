import { api, ApiRequestError } from "./client"
import type { components } from "./schema"

export type TaskOut = components["schemas"]["TaskOut"]
export type TaskKind = components["schemas"]["TaskKind"]
export type TaskStatus = components["schemas"]["TaskStatus"]
export type TaskCreate = components["schemas"]["TaskCreate"]
export type TaskUpdate = components["schemas"]["TaskUpdate"]

export interface TaskFilters {
  status: TaskStatus
  kind?: TaskKind
  q?: string
}

export async function listTasks(filters: TaskFilters) {
  const { data, error, response } = await api.GET("/api/v1/tasks", {
    params: {
      query: {
        status: filters.status,
        kind: filters.kind,
        q: filters.q?.trim() ? filters.q.trim() : undefined,
      },
    },
  })
  if (!response.ok || !data) {
    throw new ApiRequestError(response.status, error)
  }
  return data
}

export async function createTask(payload: TaskCreate) {
  const { data, error, response } = await api.POST("/api/v1/tasks", { body: payload })
  if (!response.ok || !data) {
    throw new ApiRequestError(response.status, error)
  }
  return data
}

export async function updateTask(id: string, payload: TaskUpdate) {
  const { data, error, response } = await api.PATCH("/api/v1/tasks/{task_id}", {
    params: { path: { task_id: id } },
    body: payload,
  })
  if (!response.ok || !data) {
    throw new ApiRequestError(response.status, error)
  }
  return data
}

export async function deleteTask(id: string) {
  const { error, response } = await api.DELETE("/api/v1/tasks/{task_id}", {
    params: { path: { task_id: id } },
  })
  if (!response.ok) {
    throw new ApiRequestError(response.status, error)
  }
}

export async function importBac(titles: string[], dueDate: string) {
  const { data, error, response } = await api.POST("/api/v1/tasks/import-bac", {
    body: { titles, due_date: dueDate },
  })
  if (!response.ok || !data) {
    throw new ApiRequestError(response.status, error)
  }
  return data
}
