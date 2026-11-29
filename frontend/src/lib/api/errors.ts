import type { components } from "./schema"
import { ApiRequestError } from "./client"

export interface ParsedApiError {
  status: number
  message: string
  fieldErrors: Record<string, string>
}

const messageTranslations: Record<string, string> = {
  "Invalid email or password": "Email sau parolă greșită.",
  "Email already registered": "Există deja un cont cu acest email.",
  "Registration is disabled": "Înregistrarea este dezactivată.",
  "Invalid or expired refresh token": "Sesiunea a expirat. Autentifică-te din nou.",
  "Task not found": "Sarcina nu a fost găsită.",
  "Plan not found": "Planul nu a fost găsit.",
}

const statusMessages: Record<number, string> = {
  400: "Cererea nu a putut fi procesată.",
  401: "Sesiunea a expirat. Autentifică-te din nou.",
  403: "Nu ai permisiunea pentru această acțiune.",
  404: "Resursa nu a fost găsită.",
  409: "Conflict la salvare. Verifică datele.",
  422: "Verifică datele introduse.",
}

function translate(message: string) {
  return messageTranslations[message] ?? message
}

export function parseApiError(status: number, body: unknown): ParsedApiError {
  const fieldErrors: Record<string, string> = {}
  let message = statusMessages[status] ?? "A apărut o eroare. Încearcă din nou."

  if (body && typeof body === "object" && "detail" in body) {
    const detail = (body as { detail: unknown }).detail
    if (Array.isArray(detail)) {
      const validation = body as components["schemas"]["HTTPValidationError"]
      for (const item of validation.detail ?? []) {
        const field = [...(item.loc ?? [])]
          .reverse()
          .find((part): part is string => typeof part === "string")
        const text = translate(item.msg)
        if (field) {
          fieldErrors[field] = text
        }
        if (message === (statusMessages[status] ?? "") || !message) {
          message = text
        }
      }
    } else if (typeof detail === "string") {
      message = translate(detail)
    }
  }

  return { status, message, fieldErrors }
}

export function toParsedApiError(error: unknown): ParsedApiError {
  if (error instanceof ApiRequestError) {
    return parseApiError(error.status, error.body)
  }
  return {
    status: 0,
    message: "Conexiunea la server a eșuat. Încearcă din nou.",
    fieldErrors: {},
  }
}
