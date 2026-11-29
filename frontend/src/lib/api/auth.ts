import { api, ApiRequestError } from "./client"
import type { components } from "./schema"

export type UserOut = components["schemas"]["UserOut"]
export type LoginRequest = components["schemas"]["LoginRequest"]
export type RegisterRequest = components["schemas"]["RegisterRequest"]

export async function checkSession(): Promise<UserOut | null> {
  try {
    const { data, response } = await api.GET("/api/v1/auth/me")
    if (response.ok && data) {
      return data
    }
    return null
  } catch {
    return null
  }
}

export async function login(payload: LoginRequest) {
  const { data, error, response } = await api.POST("/api/v1/auth/login", { body: payload })
  if (!response.ok || !data) {
    throw new ApiRequestError(response.status, error)
  }
  return data
}

export async function register(payload: RegisterRequest) {
  const { data, error, response } = await api.POST("/api/v1/auth/register", { body: payload })
  if (!response.ok || !data) {
    throw new ApiRequestError(response.status, error)
  }
  return data
}

export async function logout() {
  const { error, response } = await api.POST("/api/v1/auth/logout")
  if (!response.ok) {
    throw new ApiRequestError(response.status, error)
  }
}
