import * as TabsPrimitive from "@radix-ui/react-tabs"
import type { ComponentProps } from "react"
import { cn } from "@/lib/utils"

export const Tabs = TabsPrimitive.Root

export function TabsList({ className, ...props }: ComponentProps<typeof TabsPrimitive.List>) {
  return (
    <TabsPrimitive.List
      className={cn(
        "inline-flex border-3 border-ink bg-surface shadow-brutal",
        className,
      )}
      {...props}
    />
  )
}

export function TabsTrigger({
  className,
  ...props
}: ComponentProps<typeof TabsPrimitive.Trigger>) {
  return (
    <TabsPrimitive.Trigger
      className={cn(
        "border-r-3 border-ink px-[15px] py-[9px] font-body text-[0.74rem] font-extrabold uppercase tracking-[0.05em] text-ink transition-colors last:border-r-0 hover:bg-[#fff5c4] data-[state=active]:bg-ink data-[state=active]:text-paper focus-visible:outline-3 focus-visible:outline-offset-[-3px] focus-visible:outline-ink disabled:pointer-events-none disabled:opacity-50",
        className,
      )}
      {...props}
    />
  )
}

export function TabsContent({
  className,
  ...props
}: ComponentProps<typeof TabsPrimitive.Content>) {
  return <TabsPrimitive.Content className={cn("mt-4", className)} {...props} />
}
