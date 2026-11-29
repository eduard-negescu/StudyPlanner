import { cn } from "@/lib/utils"

const grounds = {
  primary: "bg-primary",
  secondary: "bg-secondary",
  accent: "bg-accent",
  highlight: "bg-highlight",
} as const

interface StatTileProps {
  value: number
  label: string
  sub: string
  ground: keyof typeof grounds
}

export function StatTile({ value, label, sub, ground }: StatTileProps) {
  return (
    <div className={cn("border-3 border-ink px-5 pb-[18px] pt-5 shadow-brutal", grounds[ground])}>
      <div className="tabular font-display text-[clamp(2.6rem,4.6vw,3.9rem)] leading-[0.86] tracking-[-0.04em]">
        {value}
      </div>
      <div className="mt-3.5 font-body text-[0.8rem] font-extrabold uppercase tracking-[0.08em]">
        {label}
      </div>
      <div className="mt-[3px] text-[0.78rem] font-semibold text-[#2b2b2b]">{sub}</div>
    </div>
  )
}
