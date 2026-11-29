import { Download, Loader2, Search } from "lucide-react"
import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import {
  flexRender,
  getCoreRowModel,
  useReactTable,
  type ColumnDef,
  type RowSelectionState,
} from "@tanstack/react-table"
import { toast } from "sonner"
import { listCatalog, type BacWorkOut } from "@/lib/api/catalog"
import { importBac } from "@/lib/api/tasks"
import { toParsedApiError } from "@/lib/api/errors"
import { addDaysISO, formatMinutes } from "@/lib/format"
import { queryKeys } from "@/lib/query/keys"
import { PageHeader } from "@/components/app/page-header"
import { EmptyState, ErrorState } from "@/components/app/state"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Icon } from "@/components/ui/icon"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

export function CatalogPage() {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState("")
  const [dueDate, setDueDate] = useState(addDaysISO(7))
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({})
  const [result, setResult] = useState<{ added: number; skipped: number } | null>(null)

  const catalogQuery = useQuery({
    queryKey: queryKeys.catalog,
    queryFn: listCatalog,
  })

  const importMutation = useMutation({
    mutationFn: ({ titles, due_date }: { titles: string[]; due_date: string }) =>
      importBac(titles, due_date),
    onSuccess: async (data) => {
      setResult(data)
      setRowSelection({})
      await queryClient.invalidateQueries({ queryKey: queryKeys.tasksAll })
      toast.success(
        `${data.added} ${data.added === 1 ? "operă adăugată" : "opere adăugate"}, ${data.skipped} ${data.skipped === 1 ? "sărită" : "sărite"}.`,
      )
    },
    onError: (error) => {
      setResult(null)
      toast.error(toParsedApiError(error).message)
    },
  })

  const works = catalogQuery.data ?? []
  const normalizedSearch = search.trim().toLowerCase()
  const filtered = normalizedSearch
    ? works.filter(
        (work) =>
          work.title.toLowerCase().includes(normalizedSearch) ||
          work.author.toLowerCase().includes(normalizedSearch),
      )
    : works

  const columns: ColumnDef<BacWorkOut>[] = [
    {
      id: "select",
      header: ({ table }) => (
        <Checkbox
          checked={
            table.getIsAllRowsSelected()
              ? true
              : table.getIsSomeRowsSelected()
                ? "indeterminate"
                : false
          }
          onCheckedChange={(value) => table.toggleAllRowsSelected(!!value)}
          aria-label="Selectează toate operele"
        />
      ),
      cell: ({ row }) => (
        <Checkbox
          checked={row.getIsSelected()}
          onCheckedChange={(value) => row.toggleSelected(!!value)}
          aria-label={`Selectează ${row.original.title}`}
        />
      ),
    },
    {
      accessorKey: "title",
      header: "Operă",
      cell: ({ row }) => (
        <div className="text-[0.92rem] font-bold">{row.original.title}</div>
      ),
    },
    {
      accessorKey: "author",
      header: "Autor",
      cell: ({ row }) => (
        <span className="text-[0.86rem] font-semibold text-muted">{row.original.author}</span>
      ),
    },
    {
      accessorKey: "minutes",
      header: "Durată",
      cell: ({ row }) => (
        <span className="tabular whitespace-nowrap font-bold">
          {formatMinutes(row.original.minutes)}
        </span>
      ),
    },
  ]

  const table = useReactTable({
    data: filtered,
    columns,
    state: { rowSelection },
    onRowSelectionChange: setRowSelection,
    getCoreRowModel: getCoreRowModel(),
    getRowId: (row) => row.id,
  })

  const selected = works.filter((work) => rowSelection[work.id])

  const handleImport = () => {
    setResult(null)
    importMutation.mutate({
      titles: selected.map((work) => work.title),
      due_date: dueDate,
    })
  }

  return (
    <section aria-labelledby="catalog-title">
      <PageHeader
        id="catalog-title"
        title="Opere pentru Bac"
        subtitle="Catalogul de opere canonice. Selectează ce vrei să recapitulezi, alege un termen comun și importă-le ca sarcini."
      />

      <div className="mb-5 flex flex-wrap items-end gap-3.5">
        <div className="relative min-w-[240px] flex-1">
          <Icon
            icon={Search}
            size={18}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2"
          />
          <Input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Caută operă sau autor…"
            aria-label="Caută în catalog"
            className="pl-10"
          />
        </div>
        <div className="w-full sm:w-[190px]">
          <Label htmlFor="catalog-due">Termen comun</Label>
          <Input
            id="catalog-due"
            type="date"
            value={dueDate}
            onChange={(event) => setDueDate(event.target.value)}
          />
        </div>
        <Button
          type="button"
          variant="primary"
          onClick={handleImport}
          disabled={importMutation.isPending || selected.length === 0}
        >
          <Icon
            icon={importMutation.isPending ? Loader2 : Download}
            size={18}
            className={importMutation.isPending ? "animate-spin" : undefined}
          />
          Importă selectate ({selected.length})
        </Button>
      </div>

      {result ? (
        <Alert variant="success" className="mb-5">
          <AlertDescription>
            Import finalizat: {result.added}{" "}
            {result.added === 1 ? "operă adăugată" : "opere adăugate"}, {result.skipped}{" "}
            {result.skipped === 1 ? "sărită" : "sărite"}.
          </AlertDescription>
        </Alert>
      ) : null}

      {catalogQuery.isError ? (
        <ErrorState
          message={toParsedApiError(catalogQuery.error).message}
          onRetry={() => void catalogQuery.refetch()}
        />
      ) : catalogQuery.isPending ? (
        <div className="flex flex-col gap-2 border-3 border-ink bg-surface p-3 shadow-brutal">
          {[0, 1, 2, 3, 4, 5].map((row) => (
            <Skeleton key={row} className="h-12 w-full border-0" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          title="Nicio operă găsită"
          hint="Încearcă alt termen de căutare sau golește câmpul."
        />
      ) : (
        <div className="border-3 border-ink bg-surface shadow-brutal">
          <Table className="min-w-[620px]">
            <TableHeader>
              <TableRow className="border-t-0 hover:bg-ink">
                {table.getHeaderGroups().map((headerGroup) =>
                  headerGroup.headers.map((header) => (
                    <TableHead
                      key={header.id}
                      className={header.column.id === "select" ? "w-12" : undefined}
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
              {table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  data-state={row.getIsSelected() ? "selected" : undefined}
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell
                      key={cell.id}
                      className={cell.column.id === "select" ? "w-12" : undefined}
                    >
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </section>
  )
}
