import { Loader2, Plus } from "lucide-react"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { createTask, type TaskKind } from "@/lib/api/tasks"
import { toParsedApiError } from "@/lib/api/errors"
import { addDaysISO, kindSelectLabels } from "@/lib/format"
import { queryKeys } from "@/lib/query/keys"
import { Button } from "@/components/ui/button"
import { Icon } from "@/components/ui/icon"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"

interface QuickAddValues {
  title: string
  kind: TaskKind
  due_date: string
  importance: number
  minutes: number
}

const fieldNames: Array<keyof QuickAddValues> = [
  "title",
  "kind",
  "due_date",
  "importance",
  "minutes",
]

export function QuickAddTaskForm({
  onDone,
  onCancel,
}: {
  onDone: () => void
  onCancel: () => void
}) {
  const [formError, setFormError] = useState<string | null>(null)
  const queryClient = useQueryClient()
  const form = useForm<QuickAddValues>({
    defaultValues: {
      title: "",
      kind: "homework",
      due_date: addDaysISO(7),
      importance: 2,
      minutes: 90,
    },
  })
  const mutation = useMutation({ mutationFn: createTask })

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null)
    try {
      await mutation.mutateAsync({
        title: values.title,
        kind: values.kind,
        due_date: values.due_date,
        importance: values.importance,
        minutes: values.minutes,
      })
      form.reset()
      await queryClient.invalidateQueries({ queryKey: queryKeys.tasksAll })
      toast.success("Sarcină adăugată.")
      onDone()
    } catch (error) {
      const parsed = toParsedApiError(error)
      let hasFieldError = false
      for (const [field, message] of Object.entries(parsed.fieldErrors)) {
        if (fieldNames.includes(field as keyof QuickAddValues)) {
          form.setError(field as keyof QuickAddValues, { type: "server", message })
          hasFieldError = true
        }
      }
      if (!hasFieldError) {
        setFormError(parsed.message)
      }
    }
  })

  return (
    <div id="quick-add" className="mb-5 border-3 border-ink bg-soft p-4 shadow-brutal">
      <h2 className="sr-only">Adaugă sarcină</h2>
      <Form {...form}>
        <form noValidate onSubmit={onSubmit}>
          <div className="grid grid-cols-[1.6fr_1fr_1fr_1fr_0.8fr] items-end gap-3 plan:grid-cols-3 compact:grid-cols-2">
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Titlu</FormLabel>
                  <FormControl>
                    <Input {...field} autoFocus placeholder="Ex. Recapitulare „Moromeții”" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="kind"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Tip</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger aria-label="Tip sarcină">
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {(Object.keys(kindSelectLabels) as TaskKind[]).map((kind) => (
                        <SelectItem key={kind} value={kind}>
                          {kindSelectLabels[kind]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="due_date"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Termen</FormLabel>
                  <FormControl>
                    <Input {...field} type="date" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="importance"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Importanță</FormLabel>
                  <Select
                    value={String(field.value)}
                    onValueChange={(value) => field.onChange(Number(value))}
                  >
                    <FormControl>
                      <SelectTrigger aria-label="Importanță">
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="3">Ridicată</SelectItem>
                      <SelectItem value="2">Medie</SelectItem>
                      <SelectItem value="1">Scăzută</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="minutes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Minute</FormLabel>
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
              className="mt-3 border-3 border-ink bg-secondary px-3 py-2 text-[0.82rem] font-bold"
            >
              {formError}
            </p>
          ) : null}
          <div className="mt-3.5 flex justify-end gap-2.5">
            <Button type="button" size="sm" variant="ghost" onClick={onCancel}>
              Anulează
            </Button>
            <Button type="submit" size="sm" variant="primary" disabled={mutation.isPending}>
              <Icon
                icon={mutation.isPending ? Loader2 : Plus}
                size={15}
                className={mutation.isPending ? "animate-spin" : undefined}
              />
              Salvează
            </Button>
          </div>
        </form>
      </Form>
    </div>
  )
}
