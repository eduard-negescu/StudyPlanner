import * as LabelPrimitive from "@radix-ui/react-label"
import type { ComponentProps } from "react"
import { cn } from "@/lib/utils"

export function Label({ className, ...props }: ComponentProps<typeof LabelPrimitive.Root>) {
  return (
    <LabelPrimitive.Root
      className={cn(
        "mb-1.5 block font-body text-[0.72rem] font-extrabold uppercase tracking-[0.08em] text-ink",
        className,
      )}
      {...props}
    />
  )
}
