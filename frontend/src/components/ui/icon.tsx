import type { ComponentType } from "react"
import type { LucideProps } from "lucide-react"

type LucideComponent = ComponentType<LucideProps>

interface IconProps extends LucideProps {
  icon: LucideComponent
}

export function Icon({ icon: IconComponent, size = 20, ...props }: IconProps) {
  return (
    <IconComponent
      size={size}
      strokeWidth={2.5}
      strokeLinecap="round"
      aria-hidden="true"
      {...props}
    />
  )
}
