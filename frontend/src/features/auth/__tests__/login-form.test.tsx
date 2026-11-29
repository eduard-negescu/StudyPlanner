import { screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { http, HttpResponse } from "msw"
import { describe, expect, it, vi } from "vitest"
import { server } from "@/test/server"
import { renderWithProviders } from "@/test/utils"
import { LoginForm } from "../login-form"

describe("LoginForm", () => {
  it("afișează eroarea generică de autentificare returnată de backend", async () => {
    server.use(
      http.post("*/api/v1/auth/login", () =>
        HttpResponse.json({ detail: "Invalid email or password" }, { status: 401 }),
      ),
    )
    const onSuccess = vi.fn()
    const user = userEvent.setup()

    renderWithProviders(<LoginForm onSuccess={onSuccess} />)

    await user.type(screen.getByLabelText("Email"), "rebeca@example.com")
    await user.type(screen.getByLabelText("Parolă"), "parola123")
    await user.click(screen.getByRole("button", { name: /conectează-te/i }))

    expect(await screen.findByRole("alert")).toHaveTextContent("Email sau parolă greșită.")
    expect(onSuccess).not.toHaveBeenCalled()
  })

  it("afișează erorile de câmp returnate de backend pentru 422", async () => {
    server.use(
      http.post("*/api/v1/auth/login", () =>
        HttpResponse.json(
          {
            detail: [
              {
                loc: ["body", "email"],
                msg: "Adresa de email nu este validă.",
                type: "value_error",
              },
            ],
          },
          { status: 422 },
        ),
      ),
    )
    const user = userEvent.setup()

    renderWithProviders(<LoginForm onSuccess={vi.fn()} />)

    await user.type(screen.getByLabelText("Email"), "nu-e-email")
    await user.type(screen.getByLabelText("Parolă"), "parola123")
    await user.click(screen.getByRole("button", { name: /conectează-te/i }))

    expect(await screen.findByText("Adresa de email nu este validă.")).toBeInTheDocument()
  })
})
