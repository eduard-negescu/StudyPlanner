import { Plus, Search } from "lucide-react"
import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import {
  deleteTask,
  listTasks,
  updateTask,
  type TaskKind,
  type TaskOut,
  type TaskStatus,
} from "@/lib/api/tasks"
import { toParsedApiError } from "@/lib/api/errors"
import { kindSelectLabels } from "@/lib/format"
import { queryKeys } from "@/lib/query/keys"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import { PageHeader } from "@/components/app/page-header"
import { ErrorState } from "@/components/app/state"
import { Button } from "@/components/ui/button"
import { Icon } from "@/components/ui/icon"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { EditTaskDialog } from "./edit-task-dialog"
import { QuickAddTaskForm } from "./quick-add-task-form"
import { TaskTable } from "./task-table"

const statusLabels: Array<{ value: TaskStatus; label: string }> = [
  { value: "all", label: "Toate" },
  { value: "remaining", label: "Rămase" },
  { value: "done", label: "Finalizate" },
  { value: "late", label: "Restante" },
]

type KindFilter = TaskKind | "all"

export function TasksPage() {
  const queryClient = useQueryClient()
  const [status, setStatus] = useState<TaskStatus>("all")
  const [kind, setKind] = useState<KindFilter>("all")
  const [search, setSearch] = useState("")
  const [quickAddOpen, setQuickAddOpen] = useState(false)
  const [editing, setEditing] = useState<TaskOut | null>(null)
  const debouncedSearch = useDebouncedValue(search, 300)

  const filters = {
    status,
    kind: kind === "all" ? undefined : kind,
    q: debouncedSearch,
  }

  const tasksQuery = useQuery({
    queryKey: queryKeys.tasks(filters),
    queryFn: () => listTasks(filters),
  })

  const toggleMutation = useMutation({
    mutationFn: ({ id, done }: { id: string; done: boolean }) => updateTask(id, { done }),
    onMutate: async ({ id, done }) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.tasksAll })
      const previous = queryClient.getQueriesData<TaskOut[]>({ queryKey: queryKeys.tasksAll })
      queryClient.setQueriesData<TaskOut[]>({ queryKey: queryKeys.tasksAll }, (old) =>
        old?.map((task) => (task.id === id ? { ...task, done } : task)),
      )
      return { previous }
    },
    onError: (error, _variables, context) => {
      context?.previous.forEach(([key, data]) => queryClient.setQueryData(key, data))
      toast.error(toParsedApiError(error).message)
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: queryKeys.tasksAll }),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteTask(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.tasksAll })
      toast.success("Sarcină ștearsă.")
    },
    onError: (error) => toast.error(toParsedApiError(error).message),
  })

  const handleDelete = (task: TaskOut) => {
    if (window.confirm(`Ștergi sarcina „${task.title}”?`)) {
      deleteMutation.mutate(task.id)
    }
  }

  const tasks = tasksQuery.data ?? []
  const loading = tasksQuery.isPending
  const count = tasks.length

  return (
    <section aria-labelledby="tasks-title">
      <PageHeader
        id="tasks-title"
        title="Sarcini"
        subtitle="Examene, teme și opere pentru Bac. Ajustează termenul și importanța, apoi generează planul."
        actions={
          <Button
            type="button"
            variant="primary"
            aria-expanded={quickAddOpen}
            aria-controls="quick-add"
            onClick={() => setQuickAddOpen((open) => !open)}
          >
            <Icon icon={Plus} size={18} />
            Adaugă sarcină
          </Button>
        }
      />

      <Tabs value={status} onValueChange={(value) => setStatus(value as TaskStatus)}>
        <TabsList role="tablist" aria-label="Filtru sarcini">
          {statusLabels.map((item) => (
            <TabsTrigger key={item.value} value={item.value}>
              {item.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {quickAddOpen ? (
        <QuickAddTaskForm
          onDone={() => setQuickAddOpen(false)}
          onCancel={() => setQuickAddOpen(false)}
        />
      ) : null}

      <div className="mb-5 mt-5 flex flex-wrap items-center gap-3.5">
        <div className="relative min-w-[220px] flex-1">
          <Icon
            icon={Search}
            size={18}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2"
          />
          <Input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Caută o sarcină…"
            aria-label="Caută o sarcină"
            className="pl-10"
          />
        </div>
        <Select value={kind} onValueChange={(value) => setKind(value as KindFilter)}>
          <SelectTrigger aria-label="Filtru după tip" className="w-full sm:w-[190px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Toate tipurile</SelectItem>
            {(Object.keys(kindSelectLabels) as TaskKind[]).map((item) => (
              <SelectItem key={item} value={item}>
                {kindSelectLabels[item]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <span className="inline-flex items-center whitespace-nowrap border-2 border-ink bg-soft px-1.5 py-0.5 text-[0.72rem] font-extrabold uppercase tracking-[0.06em] text-muted">
          {loading ? "Se încarcă…" : `${count} ${count === 1 ? "sarcină" : "sarcini"}`}
        </span>
      </div>

      {tasksQuery.isError ? (
        <ErrorState
          message={toParsedApiError(tasksQuery.error).message}
          onRetry={() => void tasksQuery.refetch()}
        />
      ) : loading ? (
        <div className="flex flex-col gap-2 border-3 border-ink bg-surface p-3 shadow-brutal">
          {[0, 1, 2, 3, 4].map((row) => (
            <Skeleton key={row} className="h-12 w-full border-0" />
          ))}
        </div>
      ) : (
        <TaskTable
          tasks={tasks}
          emptyMessage="Nicio sarcină pentru filtrul ales."
          pendingTaskId={toggleMutation.isPending ? toggleMutation.variables?.id : undefined}
          onToggleDone={(task) => toggleMutation.mutate({ id: task.id, done: !task.done })}
          onEdit={(task) => setEditing(task)}
          onDelete={handleDelete}
        />
      )}

      <EditTaskDialog
        task={editing}
        onOpenChange={(open) => {
          if (!open) {
            setEditing(null)
          }
        }}
      />
    </section>
  )
}
