import { screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import type { PlanDetail, PlanDayOut } from "@/lib/api/plans"
import { FeasibilityBanner } from "@/components/app/feasibility-banner"
import { PlanDay } from "@/components/app/plan-day"
import { renderWithProviders } from "@/test/utils"

const day: PlanDayOut = {
  id: "day-1",
  day: "2026-11-30",
  position: 0,
  study_minutes: 140,
  break_minutes: 20,
  blocks: [
    {
      id: "block-1",
      position: 0,
      start_minute: 540,
      minutes: 50,
      kind: "study",
      task_id: "task-1",
      title_snapshot: "Recapitulare „Luceafărul”",
      due_snapshot: "2026-11-30",
      late: false,
    },
    {
      id: "block-2",
      position: 1,
      start_minute: 590,
      minutes: 10,
      kind: "break",
      task_id: null,
      title_snapshot: null,
      due_snapshot: null,
      late: false,
    },
    {
      id: "block-3",
      position: 2,
      start_minute: 600,
      minutes: 50,
      kind: "study",
      task_id: "task-2",
      title_snapshot: "Recapitulare „Moara cu noroc”",
      due_snapshot: "2026-11-24",
      late: true,
    },
  ],
}

function makePlan(overrides: Partial<PlanDetail> = {}): PlanDetail {
  return {
    id: "plan-1",
    strategy: "ab",
    start_date: "2026-11-30",
    days: 7,
    start_minute: 540,
    daily_minutes: 180,
    block_minutes: 50,
    break_minutes: 10,
    feasible: true,
    feasibility: [
      { deadline: "2026-12-02", demand: 120, capacity: 540, deficit: 0, ok: true },
    ],
    pending: [],
    schedule: [day],
    total_study_minutes: 120,
    total_break_minutes: 10,
    late_count: 1,
    created_at: "2026-11-29T10:00:00Z",
    ...overrides,
  }
}

describe("PlanDay", () => {
  it("randează orele, pauzele, eticheta de întârziere și totalurile zilei", () => {
    renderWithProviders(<PlanDay day={day} index={0} />)

    expect(screen.getByText(/Ziua 1/)).toBeInTheDocument()
    expect(screen.getByText("09:00–09:50")).toBeInTheDocument()
    expect(screen.getByText("10:00–10:50")).toBeInTheDocument()
    expect(screen.getByText("Recapitulare „Luceafărul”")).toBeInTheDocument()
    expect(screen.getByText("Recapitulare „Moara cu noroc”")).toBeInTheDocument()
    expect(screen.getByText("După termen")).toBeInTheDocument()
    expect(screen.getByText(/140 min studiu · 20 min pauză/)).toBeInTheDocument()
    expect(screen.getAllByText("Pauză").length).toBeGreaterThan(0)
  })
})

describe("FeasibilityBanner", () => {
  it("afișează bannerul verde cu totaluri pentru un plan fezabil", () => {
    renderWithProviders(<FeasibilityBanner plan={makePlan()} />)

    expect(screen.getByText("Plan fezabil")).toBeInTheDocument()
    expect(
      screen.getByText(/2 sarcini încadrate în 7 zile\. 1 sarcină este programată după termen\./),
    ).toBeInTheDocument()
    expect(screen.getByText("Studiu")).toBeInTheDocument()
    expect(screen.getByText("120 min")).toBeInTheDocument()
    expect(screen.getByText("Pauze")).toBeInTheDocument()
  })

  it("afișează tabelul de deficit pe termene pentru un plan incomplet", () => {
    renderWithProviders(
      <FeasibilityBanner
        plan={makePlan({
          feasible: false,
          feasibility: [
            { deadline: "2026-12-02", demand: 300, capacity: 240, deficit: 60, ok: false },
          ],
        })}
      />,
    )

    expect(screen.getByText("Plan incomplet")).toBeInTheDocument()
    expect(screen.getByText("Termen")).toBeInTheDocument()
    expect(screen.getByText("Deficit")).toBeInTheDocument()
    expect(screen.getByText("2 dec")).toBeInTheDocument()
    expect(screen.getByText("60 min")).toBeInTheDocument()
  })
})
