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

    await user.type(screen.getByLabelText("Nume afișat (opțional)"), "Rebeca P.")
    await user.type(screen.getByLabelText("Email"), "rebeca@example.com")
    await user.type(screen.getByLabelText("Parolă"), "parola123")
    await user.click(screen.getByRole("button", { name: /creează contul/i }))

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Există deja un cont cu acest email.",
    )
    expect(onSuccess).not.toHaveBeenCalled()
  })
})
