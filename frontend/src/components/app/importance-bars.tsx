import { importanceLabels } from "@/lib/format"
import { cn } from "@/lib/utils"

export function ImportanceBars({ value, className }: { value: number; className?: string }) {
  return (
    <span
      role="img"
      aria-label={`Importanță ${importanceLabels[value] ?? "medie"}`}
      className={cn("inline-flex items-center gap-[3px]", className)}
    >
      {[1, 2, 3].map((step) => (
        <i
          key={step}
          className={cn(
            "h-[17px] w-[7px] border-2 border-ink",
            step <= value ? "bg-ink" : "bg-transparent",
          )}
        />
      ))}
    </span>
  )
}
