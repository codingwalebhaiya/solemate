import { redirect } from "next/navigation"

import type { AuthSessionUser } from "@/features/auth/types/auth.types"
import { getCurrentUser } from "@/server/auth/auth.service"

export async function requirePageUser(
  redirectTo = "/account"
): Promise<AuthSessionUser> {
  const user = await getCurrentUser()
  if (!user) {
    redirect(`/login?redirectTo=${encodeURIComponent(redirectTo)}`)
  }
  return user
}

export async function requirePageAdmin(
  redirectTo = "/admin"
): Promise<AuthSessionUser> {
  const user = await requirePageUser(redirectTo)
  if (user.profile.role !== "ADMIN") {
    redirect("/unauthorized")
  }
  return user
}
