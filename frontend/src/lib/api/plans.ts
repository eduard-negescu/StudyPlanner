import { api, ApiRequestError } from "./client"
import type { components } from "./schema"

export type PlanDetail = components["schemas"]["PlanDetail"]
export type PlanSummary = components["schemas"]["PlanSummary"]
export type PlanGenerateRequest = components["schemas"]["PlanGenerateRequest"]
export type PlanDayOut = components["schemas"]["PlanDayOut"]
export type PlanBlockOut = components["schemas"]["PlanBlockOut"]
export type FeasibilityRow = components["schemas"]["FeasibilityRow"]
export type PendingTask = components["schemas"]["PendingTask"]

export async function listPlans(limit = 20, offset = 0) {
  const { data, error, response } = await api.GET("/api/v1/plans", {
    params: { query: { limit, offset } },
  })
  if (!response.ok || !data) {
    throw new ApiRequestError(response.status, error)
  }
  return data
}

export async function createPlan(payload: PlanGenerateRequest) {
  const { data, error, response } = await api.POST("/api/v1/plans", { body: payload })
  if (!response.ok || !data) {
    throw new ApiRequestError(response.status, error)
  }
  return data
}

export async function getPlan(id: string) {
  const { data, error, response } = await api.GET("/api/v1/plans/{plan_id}", {
    params: { path: { plan_id: id } },
  })
  if (!response.ok || !data) {
    throw new ApiRequestError(response.status, error)
  }
  return data
}

export async function deletePlan(id: string) {
  const { error, response } = await api.DELETE("/api/v1/plans/{plan_id}", {
    params: { path: { plan_id: id } },
  })
  if (!response.ok) {
    throw new ApiRequestError(response.status, error)
  }
}
