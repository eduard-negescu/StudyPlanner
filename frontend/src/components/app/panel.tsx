import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

const toneClasses = {
  surface: "bg-surface",
  accent: "bg-accent",
  highlight: "bg-highlight",
  primary: "bg-primary",
  secondary: "bg-secondary",
  soft: "bg-soft",
} as const

interface PanelProps {
  title: ReactNode
  action?: ReactNode
  children: ReactNode
  className?: string
  bodyClassName?: string
  tone?: keyof typeof toneClasses
}

export function Panel({
  title,
  action,
  children,
  className,
  bodyClassName,
  tone = "surface",
}: PanelProps) {
  return (
    <section className={cn("border-3 border-ink shadow-brutal", toneClasses[tone], className)}>
      <header className="flex flex-wrap items-center justify-between gap-3 border-b-3 border-ink px-[18px] py-4">
        <h2 className="font-display text-[1.02rem] uppercase tracking-[0.01em]">{title}</h2>
        {action}
      </header>
      <div className={cn("p-[18px]", bodyClassName)}>{children}</div>
    </section>
  )
}
