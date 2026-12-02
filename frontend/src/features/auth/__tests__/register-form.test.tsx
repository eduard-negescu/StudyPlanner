import { screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { http, HttpResponse } from "msw"
import { describe, expect, it, vi } from "vitest"
import { server } from "@/test/server"
import { renderWithProviders } from "@/test/utils"
import { RegisterForm } from "../register-form"

describe("RegisterForm", () => {
  it("afișează conflictul 409 pentru email deja înregistrat", async () => {
    server.use(
      http.post("*/api/v1/auth/register", () =>
        HttpResponse.json({ detail: "Email already registered" }, { status: 409 }),
      ),
    )
    const onSuccess = vi.fn()
    const user = userEvent.setup()

    renderWithProviders(<RegisterForm onSuccess={onSuccess} />)

    await user.type(screen.getByLabelText("Nume afișat (opțional)"), "Test User")
    await user.type(screen.getByLabelText("Email"), "user@example.com")
    await user.type(screen.getByLabelText("Parolă"), "parola123")
    await user.click(screen.getByRole("button", { name: /creează contul/i }))

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Există deja un cont cu acest email.",
    )
    expect(onSuccess).not.toHaveBeenCalled()
  })

  it("trimite opțiunea de date de test către backend", async () => {
    let payload: Record<string, unknown> | null = null
    server.use(
      http.post("*/api/v1/auth/register", async ({ request }) => {
        payload = (await request.json()) as Record<string, unknown>
        return HttpResponse.json(
          {
            id: "11111111-1111-1111-1111-111111111111",
            email: "user@example.com",
            display_name: "Test User",
            created_at: "2026-11-25T10:00:00Z",
            updated_at: "2026-11-25T10:00:00Z",
          },
          { status: 201 },
        )
      }),
    )
    const onSuccess = vi.fn()
    const user = userEvent.setup()

    renderWithProviders(<RegisterForm onSuccess={onSuccess} />)

    await user.type(screen.getByLabelText("Nume afișat (opțional)"), "Test User")
    await user.type(screen.getByLabelText("Email"), "user@example.com")
    await user.type(screen.getByLabelText("Parolă"), "parola123")
    await user.click(screen.getByRole("checkbox", { name: /date de test/i }))
    await user.click(screen.getByRole("button", { name: /creează contul/i }))

    await vi.waitFor(() => expect(onSuccess).toHaveBeenCalled())
    expect(payload).toMatchObject({ seed_test_data: true })
  })
})
