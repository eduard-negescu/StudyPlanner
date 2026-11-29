import { Link, useNavigate } from "@tanstack/react-router"
import { useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import type { UserOut } from "@/lib/api/auth"
import { queryKeys } from "@/lib/query/keys"
import { AuthCard } from "./auth-card"
import { LoginForm } from "./login-form"

export function LoginPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const handleSuccess = (user: UserOut) => {
    queryClient.setQueryData(queryKeys.me, user)
    toast.success("Bine ai revenit!")
    void navigate({ to: "/" })
  }

  return (
    <AuthCard
      title="Autentificare"
      subtitle="Intră în cont ca să vezi sarcinile, planurile și ce urmează să studiezi."
    >
      <LoginForm onSuccess={handleSuccess} />
      <p className="mt-5 text-[0.86rem] font-semibold">
        Nu ai cont?{" "}
        <Link to="/register" className="font-extrabold underline decoration-3 underline-offset-4">
          Creează unul
        </Link>
      </p>
    </AuthCard>
  )
}
