import { Loader2, Zap } from "lucide-react"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"
import { toast } from "sonner"
import { createPlan, type PlanDetail, type PlanGenerateRequest } from "@/lib/api/plans"
import { toParsedApiError } from "@/lib/api/errors"
import { inputTimeToMinutes, minutesToInputTime, todayISO } from "@/lib/format"
import { queryKeys } from "@/lib/query/keys"
import { Button } from "@/components/ui/button"
import { Icon } from "@/components/ui/icon"
import { Input } from "@/components/ui/input"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Panel } from "@/components/app/panel"

interface PlanSettingsValues {
  start_date: string
  days: number
  start_time: string
  daily_minutes: number
  block_minutes: number
  break_minutes: number
}

type PlanSettings = PlanGenerateRequest

function toDefaults(initial?: PlanSettings): PlanSettingsValues {
  return {
    start_date: initial?.start_date ?? todayISO(),
    days: initial?.days ?? 7,
    start_time: initial ? minutesToInputTime(initial.start_minute) : "09:00",
    daily_minutes: initial?.daily_minutes ?? 180,
    block_minutes: initial?.block_minutes ?? 50,
    break_minutes: initial?.break_minutes ?? 10,
  }
}

const serverFieldMap: Record<string, keyof PlanSettingsValues> = {
  start_date: "start_date",
  days: "days",
  start_minute: "start_time",
  daily_minutes: "daily_minutes",
  block_minutes: "block_minutes",
  break_minutes: "break_minutes",
}

function safeNumber(value: number) {
  return Number.isFinite(value) ? value : 0
}

export function PlanSettingsPanel({
  initial,
  title = "Setări sesiune",
}: {
  initial?: PlanSettings
  title?: string
}) {
  const [formError, setFormError] = useState<string | null>(null)
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const form = useForm<PlanSettingsValues>({ defaultValues: toDefaults(initial) })

  const mutation = useMutation({
    mutationFn: (payload: PlanGenerateRequest) => createPlan(payload),
    onSuccess: async (plan: PlanDetail) => {
      queryClient.setQueryData(queryKeys.plan(plan.id), plan)
      await queryClient.invalidateQueries({ queryKey: queryKeys.plans })
      toast.success("Plan generat.")
      void navigate({ to: "/plans/$planId", params: { planId: plan.id } })
    },
  })

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null)
    const payload: PlanGenerateRequest = {
      start_date: values.start_date,
      days: safeNumber(values.days),
      start_minute: inputTimeToMinutes(values.start_time),
      daily_minutes: safeNumber(values.daily_minutes),
      block_minutes: safeNumber(values.block_minutes),
      break_minutes: safeNumber(values.break_minutes),
    }
    try {
      await mutation.mutateAsync(payload)
    } catch (error) {
      const parsed = toParsedApiError(error)
      let hasFieldError = false
      for (const [field, message] of Object.entries(parsed.fieldErrors)) {
        const formField = serverFieldMap[field]
        if (formField) {
          form.setError(formField, { type: "server", message })
          hasFieldError = true
        }
      }
      if (!hasFieldError) {
        setFormError(parsed.message)
      }
    }
  })

  return (
    <Panel title={title} className="static top-6 wide:sticky">
      <Form {...form}>
        <form noValidate onSubmit={onSubmit} className="flex flex-col gap-3.5">
          <div className="grid grid-cols-2 gap-3 compact:grid-cols-1">
            <FormField
              control={form.control}
              name="start_date"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Data început</FormLabel>
                  <FormControl>
                    <Input {...field} type="date" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="days"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Zile</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      name={field.name}
                      ref={field.ref}
                      onBlur={field.onBlur}
                      value={Number.isFinite(field.value) ? field.value : ""}
                      onChange={(event) => field.onChange(event.target.valueAsNumber)}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          <div className="grid grid-cols-2 gap-3 compact:grid-cols-1">
            <FormField
              control={form.control}
              name="start_time"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Ora începere</FormLabel>
                  <FormControl>
                    <Input {...field} type="time" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="daily_minutes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Minute pe zi</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      name={field.name}
                      ref={field.ref}
                      onBlur={field.onBlur}
                      value={Number.isFinite(field.value) ? field.value : ""}
                      onChange={(event) => field.onChange(event.target.valueAsNumber)}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          <div className="grid grid-cols-2 gap-3 compact:grid-cols-1">
            <FormField
              control={form.control}
              name="block_minutes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Bloc max (min)</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      name={field.name}
                      ref={field.ref}
                      onBlur={field.onBlur}
                      value={Number.isFinite(field.value) ? field.value : ""}
                      onChange={(event) => field.onChange(event.target.valueAsNumber)}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="break_minutes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Pauză (min)</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      name={field.name}
                      ref={field.ref}
                      onBlur={field.onBlur}
                      value={Number.isFinite(field.value) ? field.value : ""}
                      onChange={(event) => field.onChange(event.target.valueAsNumber)}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          {formError ? (
            <p
              role="alert"
              className="border-3 border-ink bg-secondary px-3 py-2 text-[0.82rem] font-bold"
            >
              {formError}
            </p>
          ) : null}
          <div className="mt-1 flex flex-col gap-2.5">
            <Button type="submit" variant="primary" className="w-full" disabled={mutation.isPending}>
              <Icon
                icon={mutation.isPending ? Loader2 : Zap}
                size={18}
                className={mutation.isPending ? "animate-spin" : undefined}
              />
              {mutation.isPending ? "Se generează…" : "Generează planul"}
            </Button>
            <p className="text-[0.78rem] font-semibold text-muted">
              Minutele pe zi includ și pauzele. Ultimele blocuri pot fi mai scurte pentru a încăpea.
            </p>
          </div>
        </form>
      </Form>
    </Panel>
  )
}
