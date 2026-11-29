import { Loader2, Save } from "lucide-react"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { updateTask, type TaskKind, type TaskOut } from "@/lib/api/tasks"
import { toParsedApiError } from "@/lib/api/errors"
import { kindSelectLabels } from "@/lib/format"
import { queryKeys } from "@/lib/query/keys"
import { Button } from "@/components/ui/button"
import { Icon } from "@/components/ui/icon"
import { Input } from "@/components/ui/input"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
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

interface EditTaskValues {
  title: string
  kind: TaskKind
  due_date: string
  importance: number
  minutes: number
}

const fieldNames: Array<keyof EditTaskValues> = [
  "title",
  "kind",
  "due_date",
  "importance",
  "minutes",
]

function EditTaskForm({
  task,
  onClose,
}: {
  task: TaskOut
  onClose: () => void
}) {
  const [formError, setFormError] = useState<string | null>(null)
  const queryClient = useQueryClient()
  const form = useForm<EditTaskValues>({
    defaultValues: {
      title: task.title,
      kind: task.kind,
      due_date: task.due_date,
      importance: task.importance,
      minutes: task.minutes,
    },
  })
  const mutation = useMutation({
    mutationFn: (values: EditTaskValues) => updateTask(task.id, values),
  })

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null)
    try {
      await mutation.mutateAsync(values)
      await queryClient.invalidateQueries({ queryKey: queryKeys.tasksAll })
      toast.success("Sarcină actualizată.")
      onClose()
    } catch (error) {
      const parsed = toParsedApiError(error)
      let hasFieldError = false
      for (const [field, message] of Object.entries(parsed.fieldErrors)) {
        if (fieldNames.includes(field as keyof EditTaskValues)) {
          form.setError(field as keyof EditTaskValues, { type: "server", message })
          hasFieldError = true
        }
      }
      if (!hasFieldError) {
        setFormError(parsed.message)
      }
    }
  })

  return (
    <Form {...form}>
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
        <FormField
          control={form.control}
          name="title"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Titlu</FormLabel>
              <FormControl>
                <Input {...field} autoFocus />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="grid grid-cols-2 gap-3 compact:grid-cols-1">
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
        </div>
        <div className="grid grid-cols-2 gap-3 compact:grid-cols-1">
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
            className="border-3 border-ink bg-secondary px-3 py-2 text-[0.82rem] font-bold"
          >
            {formError}
          </p>
        ) : null}
        <DialogFooter>
          <Button type="button" variant="ghost" onClick={onClose}>
            Anulează
          </Button>
          <Button type="submit" variant="primary" disabled={mutation.isPending}>
            <Icon
              icon={mutation.isPending ? Loader2 : Save}
              size={16}
              className={mutation.isPending ? "animate-spin" : undefined}
            />
            Salvează
          </Button>
        </DialogFooter>
      </form>
    </Form>
  )
}

export function EditTaskDialog({
  task,
  onOpenChange,
}: {
  task: TaskOut | null
  onOpenChange: (open: boolean) => void
}) {
  return (
    <Dialog open={task !== null} onOpenChange={onOpenChange}>
      {task ? (
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editează sarcina</DialogTitle>
            <DialogDescription>
              Ajustează termenul, importanța sau durata. Planurile deja generate rămân neschimbate.
            </DialogDescription>
          </DialogHeader>
          <EditTaskForm key={task.id} task={task} onClose={() => onOpenChange(false)} />
        </DialogContent>
      ) : null}
    </Dialog>
  )
}
