import { cva, type VariantProps } from "class-variance-authority"
import type { ComponentProps } from "react"
import { cn } from "@/lib/utils"

const alertVariants = cva(
  "flex items-start gap-3 border-3 border-ink bg-surface px-4 py-3 shadow-brutal-sm",
  {
    variants: {
      variant: {
        default: "bg-surface",
        info: "bg-accent",
        success: "bg-highlight",
        danger: "bg-secondary",
        warning: "bg-primary",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
)

export function Alert({
  className,
  variant,
  ...props
}: ComponentProps<"div"> & VariantProps<typeof alertVariants>) {
  return (
    <div
      role="alert"
      className={cn(alertVariants({ variant }), className)}
      {...props}
    />
  )
}

export function AlertTitle({ className, ...props }: ComponentProps<"h3">) {
  return (
    <h3
      className={cn("font-display text-[0.95rem] uppercase tracking-[0.01em]", className)}
      {...props}
    />
  )
}

export function AlertDescription({ className, ...props }: ComponentProps<"div">) {
  return (
    <div className={cn("text-[0.84rem] font-semibold text-ink", className)} {...props} />
  )
}
