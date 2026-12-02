import { Loader2, UserPlus } from "lucide-react"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { useMutation } from "@tanstack/react-query"
import { register as registerUser, type UserOut } from "@/lib/api/auth"
import { toParsedApiError } from "@/lib/api/errors"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Icon } from "@/components/ui/icon"
import { Input } from "@/components/ui/input"
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"

interface RegisterValues {
  display_name: string
  email: string
  password: string
  seed_test_data: boolean
}

export function RegisterForm({ onSuccess }: { onSuccess: (user: UserOut) => void }) {
  const [formError, setFormError] = useState<string | null>(null)
  const form = useForm<RegisterValues>({
    defaultValues: { display_name: "", email: "", password: "", seed_test_data: false },
  })
  const mutation = useMutation({
    mutationFn: (values: RegisterValues) =>
      registerUser({
        email: values.email,
        password: values.password,
        display_name: values.display_name.trim() ? values.display_name.trim() : null,
        seed_test_data: values.seed_test_data,
      }),
  })

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null)
    try {
      const user = await mutation.mutateAsync(values)
      form.reset()
      onSuccess(user)
    } catch (error) {
      const parsed = toParsedApiError(error)
      let hasFieldError = false
      for (const [field, message] of Object.entries(parsed.fieldErrors)) {
        if (field === "email" || field === "password" || field === "display_name") {
          form.setError(field, { type: "server", message })
          hasFieldError = true
        }
      }
      if (!hasFieldError) {
        setFormError(parsed.message)
      }
    }
  })

  return (
    <Form {...form}>
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
        <FormField
          control={form.control}
          name="display_name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Nume afișat (opțional)</FormLabel>
              <FormControl>
                <Input {...field} autoComplete="name" placeholder="Numele tău" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email</FormLabel>
              <FormControl>
                <Input
                  {...field}
                  type="email"
                  autoComplete="email"
                  placeholder="nume@exemplu.ro"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Parolă</FormLabel>
              <FormControl>
                <Input
                  {...field}
                  type="password"
                  autoComplete="new-password"
                  placeholder="Minim 8 caractere"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="seed_test_data"
          render={({ field }) => (
            <FormItem className="flex items-start gap-3 space-y-0 border-3 border-ink bg-paper px-3 py-3">
              <FormControl>
                <Checkbox
                  checked={field.value}
                  onCheckedChange={(value) => field.onChange(value === true)}
                />
              </FormControl>
              <div className="space-y-0.5">
                <FormLabel className="text-[0.86rem] font-extrabold leading-tight">
                  Creează contul cu date de test
                </FormLabel>
                <FormDescription className="text-[0.78rem] leading-tight">
                  Adaugă sarcini și un plan demonstrativ ca să poți explora aplicația imediat.
                </FormDescription>
              </div>
            </FormItem>
          )}
        />
        {formError ? (
          <p
            role="alert"
            className="border-3 border-ink bg-secondary px-3 py-2 text-[0.82rem] font-bold"
          >
            {formError}
          </p>
        ) : null}
        <Button type="submit" variant="primary" className="w-full" disabled={mutation.isPending}>
          <Icon icon={mutation.isPending ? Loader2 : UserPlus} size={18} className={mutation.isPending ? "animate-spin" : undefined} />
          {mutation.isPending ? "Se creează contul…" : "Creează contul"}
        </Button>
      </form>
    </Form>
  )
}
