import Link from "next/link"

import { AuthCard } from "@/components/auth/auth-card"
import { ResetPasswordForm } from "@/components/auth/reset-password-form"
import { buttonVariants } from "@/components/ui/button"
import { createClient } from "@/lib/supabase/server"
import { cn } from "@/lib/utils"

export default async function ResetPasswordPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return (
      <AuthCard
        title="Reset link expired"
        subtitle="Your password recovery session is missing or has expired."
      >
        <Link
          href="/forgot-password"
          className={cn(
            buttonVariants({ variant: "default" }),
            "h-12 w-full rounded-full text-sm font-semibold"
          )}
        >
          Request a New Reset Link
        </Link>
      </AuthCard>
    )
  }

  return <ResetPasswordForm />
}
