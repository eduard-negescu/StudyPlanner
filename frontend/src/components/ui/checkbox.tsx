import * as CheckboxPrimitive from "@radix-ui/react-checkbox"
import { Check } from "lucide-react"
import type { ComponentProps } from "react"
import { cn } from "@/lib/utils"
import { Icon } from "./icon"

export function Checkbox({
  className,
  ...props
}: ComponentProps<typeof CheckboxPrimitive.Root>) {
  return (
    <CheckboxPrimitive.Root
      className={cn(
        "peer flex h-[22px] w-[22px] shrink-0 items-center justify-center border-3 border-ink bg-surface shadow-[2px_2px_0_var(--color-ink)] outline-none transition-colors focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-highlight",
        className,
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator className="text-ink">
        <Icon icon={Check} size={14} strokeWidth={3} />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  )
}
