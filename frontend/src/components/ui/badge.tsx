import { cva, type VariantProps } from "class-variance-authority"
import type { ComponentProps } from "react"
import { cn } from "@/lib/utils"

const badgeVariants = cva(
  "inline-flex items-center gap-1 whitespace-nowrap border-2 border-ink px-1.5 py-0.5 font-body text-[0.72rem] font-extrabold uppercase tracking-[0.06em] text-ink",
  {
    variants: {
      variant: {
        default: "bg-surface",
        primary: "bg-primary",
        secondary: "bg-secondary",
        accent: "bg-accent",
        highlight: "bg-highlight",
        soft: "bg-soft",
        muted: "bg-soft text-muted",
        late: "bg-secondary",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
)

export function Badge({
  className,
  variant,
  ...props
}: ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />
}
