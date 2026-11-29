import type { ReactNode } from "react"

export function AuthCard({
  title,
  subtitle,
  children,
}: {
  title: string
  subtitle: string
  children: ReactNode
}) {
  return (
    <div className="relative flex min-h-dvh items-center justify-center bg-paper px-4 py-10">
      <div aria-hidden="true" className="absolute inset-x-0 top-0 grid h-2.5 grid-cols-4 border-b-3 border-ink">
        <span className="bg-primary" />
        <span className="bg-secondary" />
        <span className="bg-accent" />
        <span className="bg-highlight" />
      </div>
      <div className="w-full max-w-[460px]">
        <div className="mb-[26px] flex items-center justify-center gap-3.5">
          <div className="grid h-[54px] w-[54px] place-items-center border-3 border-ink bg-ink font-display text-xl tracking-[-0.03em] text-primary shadow-[4px_4px_0_var(--color-primary)]">
            SP
          </div>
          <div>
            <div className="font-display text-[1.32rem] tracking-[-0.03em]">StudyPlanner</div>
            <div className="text-[0.75rem] font-semibold text-muted">Organizează-ți studiul</div>
          </div>
        </div>
        <div className="border-3 border-ink bg-surface p-6 shadow-brutal sm:p-8">
          <h1 className="text-[clamp(1.8rem,4vw,2.35rem)] uppercase tracking-[-0.03em]">
            {title}
          </h1>
          <p className="measure mt-2 text-[0.9rem] font-medium text-[#333]">{subtitle}</p>
          <div className="mt-6">{children}</div>
        </div>
      </div>
    </div>
  )
}
