import { api, ApiRequestError } from "./client"
import type { components } from "./schema"

export type BacWorkOut = components["schemas"]["BacWorkOut"]

export async function listCatalog() {
  const { data, error, response } = await api.GET("/api/v1/catalog")
  if (!response.ok || !data) {
    throw new ApiRequestError(response.status, error)
  }
  return data
}
