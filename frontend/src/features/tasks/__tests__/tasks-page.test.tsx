import { screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { http, HttpResponse } from "msw"
import { describe, expect, it } from "vitest"
import type { TaskOut } from "@/lib/api/tasks"
import { server } from "@/test/server"
import { makeTask } from "@/test/fixtures"
import { renderWithProviders } from "@/test/utils"
import { TasksPage } from "../tasks-page"

const tasks: TaskOut[] = [
  makeTask({
    id: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
    title: "Examen Matematică",
    kind: "exam",
  }),
  makeTask({
    id: "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb",
    title: "Temă sortare",
    kind: "homework",
    importance: 2,
    minutes: 60,
  }),
  makeTask({
    id: "cccccccc-cccc-cccc-cccc-cccccccccccc",
    title: "Recapitulare Ion",
    kind: "bac_work",
    done: true,
    importance: 2,
    minutes: 120,
  }),
]

function useTasksHandler() {
  server.use(
    http.get("*/api/v1/tasks", ({ request }) => {
      const url = new URL(request.url)
      const status = url.searchParams.get("status") ?? "all"
      const kind = url.searchParams.get("kind")
      const q = url.searchParams.get("q")?.toLowerCase()
      let data = tasks
      if (status === "remaining") {
        data = data.filter((task) => !task.done)
      } else if (status === "done") {
        data = data.filter((task) => task.done)
      } else if (status === "late") {
        data = data.filter((task) => !task.done && task.due_date < "2026-11-29")
      }
      if (kind) {
        data = data.filter((task) => task.kind === kind)
      }
      if (q) {
        data = data.filter((task) => task.title.toLowerCase().includes(q))
      }
      return HttpResponse.json(data)
    }),
  )
}

describe("TasksPage", () => {
  it("filtrează după status și caută în timp real", async () => {
    useTasksHandler()
    const user = userEvent.setup()

    renderWithProviders(<TasksPage />)

    expect(await screen.findByText("Examen Matematică")).toBeInTheDocument()
    expect(screen.getByText("Recapitulare Ion")).toBeInTheDocument()

    await user.click(screen.getByRole("tab", { name: "Rămase" }))

    await waitFor(() =>
      expect(screen.queryByText("Recapitulare Ion")).not.toBeInTheDocument(),
    )
    expect(await screen.findByText("2 sarcini")).toBeInTheDocument()

    await user.type(screen.getByLabelText("Caută o sarcină"), "sortare")

    await waitFor(() =>
      expect(screen.queryByText("Examen Matematică")).not.toBeInTheDocument(),
    )
    expect(await screen.findByText("Temă sortare")).toBeInTheDocument()
  })

  it("marchează o sarcină finalizată prin PATCH", async () => {
    useTasksHandler()
    let patchedBody: unknown = null
    server.use(
      http.patch("*/api/v1/tasks/:taskId", async ({ request }) => {
        patchedBody = await request.json()
        return HttpResponse.json({ ...tasks[0], done: true })
      }),
    )
    const user = userEvent.setup()

    renderWithProviders(<TasksPage />)

    await screen.findByText("Examen Matematică")
    const checkboxes = screen.getAllByRole("checkbox", { name: "Marchează finalizat" })
    await user.click(checkboxes[0])

    await waitFor(() => expect(patchedBody).toEqual({ done: true }))
  })
})
