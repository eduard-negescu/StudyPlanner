import { Pencil, Trash2 } from "lucide-react"
import { useReactTable, getCoreRowModel, flexRender, type ColumnDef } from "@tanstack/react-table"
import type { TaskOut } from "@/lib/api/tasks"
import { formatDate, formatMinutes, isTaskLate } from "@/lib/format"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Icon } from "@/components/ui/icon"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { ImportanceBars } from "@/components/app/importance-bars"
import { KindChip } from "@/components/app/kind-chip"

interface TaskTableProps {
  tasks: TaskOut[]
  emptyMessage: string
  pendingTaskId?: string
  onToggleDone: (task: TaskOut) => void
  onEdit: (task: TaskOut) => void
  onDelete: (task: TaskOut) => void
}

export function TaskTable({
  tasks,
  emptyMessage,
  pendingTaskId,
  onToggleDone,
  onEdit,
  onDelete,
}: TaskTableProps) {
  const columns: ColumnDef<TaskOut>[] = [
    {
      id: "done",
      header: () => <span className="sr-only">Finalizat</span>,
      cell: ({ row }) => {
        const task = row.original
        return (
          <Checkbox
            checked={task.done}
            disabled={pendingTaskId === task.id}
            onCheckedChange={() => onToggleDone(task)}
            aria-label={task.done ? "Marchează nefinalizat" : "Marchează finalizat"}
          />
        )
      },
    },
    {
      id: "task",
      header: "Sarcină",
      cell: ({ row }) => {
        const task = row.original
        return (
          <div>
            <div
              className={cn(
                "text-[0.92rem] font-bold",
                task.done && "text-[#666] line-through",
              )}
            >
              {task.title}
            </div>
            <div className="mt-0.5 text-[0.78rem] font-semibold text-muted">
              Adăugat {formatDate(task.created_at)}
            </div>
          </div>
        )
      },
    },
    {
      id: "kind",
      header: "Tip",
      cell: ({ row }) => <KindChip kind={row.original.kind} />,
    },
    {
      id: "due_date",
      header: "Termen",
      cell: ({ row }) => {
        const task = row.original
        const late = isTaskLate(task.due_date, task.done)
        return (
          <span
            className={cn(
              "tabular whitespace-nowrap font-bold",
              late && "text-late",
            )}
          >
            {formatDate(task.due_date)}
            {late ? " · restant" : ""}
          </span>
        )
      },
    },
    {
      id: "importance",
      header: "Importanță",
      cell: ({ row }) => <ImportanceBars value={row.original.importance} />,
    },
    {
      id: "minutes",
      header: "Durată",
      cell: ({ row }) => (
        <span className="tabular whitespace-nowrap font-bold">
          {formatMinutes(row.original.minutes)}
        </span>
      ),
    },
    {
      id: "actions",
      header: "Acțiuni",
      cell: ({ row }) => {
        const task = row.original
        return (
          <div className="flex gap-2">
            <Button
              type="button"
              size="iconSm"
              variant="default"
              aria-label={`Editează ${task.title}`}
              onClick={() => onEdit(task)}
            >
              <Icon icon={Pencil} size={15} />
            </Button>
            <Button
              type="button"
              size="iconSm"
              variant="danger"
              aria-label={`Șterge ${task.title}`}
              onClick={() => onDelete(task)}
            >
              <Icon icon={Trash2} size={15} />
            </Button>
          </div>
        )
      },
    },
  ]

  const table = useReactTable({
    data: tasks,
    columns,
    getCoreRowModel: getCoreRowModel(),
  })

  return (
    <div className="border-3 border-ink bg-surface shadow-brutal">
      <Table className="min-w-[820px]">
        <TableHeader>
          <TableRow className="border-t-0 hover:bg-ink">
            {table.getHeaderGroups().map((headerGroup) =>
              headerGroup.headers.map((header) => (
                <TableHead
                  key={header.id}
                  className={cn(
                    header.column.id === "done" && "w-11",
                    header.column.id === "importance" && "compact:hidden",
                  )}
                >
                  {header.isPlaceholder
                    ? null
                    : flexRender(header.column.columnDef.header, header.getContext())}
                </TableHead>
              )),
            )}
          </TableRow>
        </TableHeader>
        <TableBody>
          {table.getRowModel().rows.length === 0 ? (
            <TableRow className="hover:bg-transparent">
              <TableCell
                colSpan={columns.length}
                className="py-9 text-center font-bold text-muted"
              >
                {emptyMessage}
              </TableCell>
            </TableRow>
          ) : (
            table.getRowModel().rows.map((row) => (
              <TableRow
                key={row.id}
                className={cn(row.original.done && "bg-[#faf8ef]")}
              >
                {row.getVisibleCells().map((cell) => (
                  <TableCell
                    key={cell.id}
                    className={cn(
                      cell.column.id === "done" && "w-11",
                      cell.column.id === "importance" && "compact:hidden",
                    )}
                  >
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                ))}
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  )
}
