import { Link, useNavigate } from "@tanstack/react-router"
import { useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import type { UserOut } from "@/lib/api/auth"
import { queryKeys } from "@/lib/query/keys"
import { AuthCard } from "./auth-card"
import { RegisterForm } from "./register-form"

export function RegisterPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const handleSuccess = (user: UserOut) => {
    queryClient.setQueryData(queryKeys.me, user)
    toast.success("Cont creat. Bine ai venit!")
    void navigate({ to: "/" })
  }

  return (
    <AuthCard
      title="Cont nou"
      subtitle="Creează un cont ca să-ți organizezi examenele, temele și operele pentru Bac."
    >
      <RegisterForm onSuccess={handleSuccess} />
      <p className="mt-5 text-[0.86rem] font-semibold">
        Ai deja cont?{" "}
        <Link to="/login" className="font-extrabold underline decoration-3 underline-offset-4">
          Autentifică-te
        </Link>
      </p>
    </AuthCard>
  )
}
