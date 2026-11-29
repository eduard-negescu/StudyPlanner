import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"
import type { ComponentProps } from "react"
import { cn } from "@/lib/utils"

export const buttonVariants = cva(
  "press inline-flex items-center justify-center gap-[9px] whitespace-nowrap border-3 border-ink bg-surface px-[18px] py-[11px] font-body text-[0.82rem] font-extrabold uppercase tracking-[0.05em] shadow-brutal-btn hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-brutal-xs active:translate-x-[5px] active:translate-y-[5px] active:shadow-none disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-surface text-ink",
        primary: "bg-primary text-ink",
        danger: "bg-secondary text-ink",
        dark: "bg-ink text-paper",
        ghost:
          "border-ink bg-transparent shadow-none hover:translate-x-0 hover:translate-y-0 hover:shadow-brutal-sm active:translate-x-[2px] active:translate-y-[2px]",
        outline: "bg-surface text-ink",
      },
      size: {
        default: "",
        sm: "px-3 py-2 text-[0.72rem] shadow-brutal-btn-sm hover:shadow-[2px_2px_0_var(--color-ink)]",
        icon: "h-9 w-9 p-0 shadow-brutal-xs hover:shadow-[1px_1px_0_var(--color-ink)]",
        iconSm:
          "h-8 w-8 border-2 p-0 text-ink shadow-[2px_2px_0_var(--color-ink)] hover:shadow-none",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
)

interface ButtonProps extends ComponentProps<"button">, VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

export function Button({ className, variant, size, asChild = false, ...props }: ButtonProps) {
  const Component = asChild ? Slot : "button"
  return (
    <Component className={cn(buttonVariants({ variant, size }), className)} {...props} />
  )
}
