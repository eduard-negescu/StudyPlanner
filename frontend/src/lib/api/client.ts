import createClient, { type Middleware } from "openapi-fetch"
import type { paths } from "./schema"

export class ApiRequestError extends Error {
  readonly status: number
  readonly body: unknown

  constructor(status: number, body: unknown) {
    super(`API request failed with status ${status}`)
    this.name = "ApiRequestError"
    this.status = status
    this.body = body
  }
}

function resolveBaseUrl(value: string) {
  try {
    if (value.startsWith("http")) {
      return new URL(value).origin
    }
  } catch {
    return ""
  }
  if (typeof window !== "undefined") {
    return window.location.origin
  }
  return ""
}

const configuredUrl =
  import.meta.env.VITE_API_URL ?? (import.meta.env.DEV ? "http://localhost:8000/api/v1" : "/api/v1")

const baseUrl = resolveBaseUrl(configuredUrl)

const fetchImpl = (input: RequestInfo | URL, init?: RequestInit) => globalThis.fetch(input, init)

const rawApi = createClient<paths>({ baseUrl, credentials: "include", fetch: fetchImpl })

let refreshPromise: Promise<boolean> | null = null

async function refreshSession() {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const { response } = await rawApi.POST("/api/v1/auth/refresh")
        return response.ok
      } catch {
        return false
      } finally {
        refreshPromise = null
      }
    })()
  }
  return refreshPromise
}

function redirectToLogin() {
  if (typeof window === "undefined") {
    return
  }
  if (window.location.pathname !== "/login" && window.location.pathname !== "/register") {
    window.location.assign("/login")
  }
}

const requestBackups = new WeakMap<Request, Request>()

const authMiddleware: Middleware = {
  onRequest({ request }) {
    requestBackups.set(request, request.clone())
    return request
  },
  async onResponse({ request, response }) {
    if (response.status !== 401) {
      return response
    }
    const pathname = new URL(request.url).pathname
    if (
      pathname.endsWith("/auth/login") ||
      pathname.endsWith("/auth/register") ||
      pathname.endsWith("/auth/refresh") ||
      pathname.endsWith("/auth/logout")
    ) {
      return response
    }
    const refreshed = await refreshSession()
    if (!refreshed) {
      if (!pathname.endsWith("/auth/me")) {
        redirectToLogin()
      }
      return response
    }
    const backup = requestBackups.get(request)
    if (!backup) {
      return response
    }
    return fetch(backup.clone())
  },
}

export const api = createClient<paths>({ baseUrl, credentials: "include", fetch: fetchImpl })
api.use(authMiddleware)
