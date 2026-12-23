import type {
  AuthSessionUser,
  UserProfile,
  UserRole,
} from "@/features/auth/types/auth.types"
import { createClient } from "@/lib/supabase/server"

import { AuthError } from "./responses"

interface ProfileRow {
  id: string
  full_name: string
  email: string
  phone: string | null
  avatar_url: string | null
  role: UserRole
  created_at: string
  updated_at: string
}

function mapProfileRow(row: ProfileRow): UserProfile {
  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    phone: row.phone,
    avatarUrl: row.avatar_url,
    role: row.role,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export async function getCurrentUser(): Promise<AuthSessionUser | null> {
  const supabase = await createClient()

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser()

  if (error || !user) {
    return null
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select(
      "id, full_name, email, phone, avatar_url, role, created_at, updated_at"
    )
    .eq("id", user.id)
    .single<ProfileRow>()

  if (profileError || !profile) {
    return null
  }

  return {
    id: user.id,
    email: user.email ?? profile.email,
    profile: mapProfileRow(profile),
  }
}

export async function requireUser(): Promise<AuthSessionUser> {
  const currentUser = await getCurrentUser()
  if (!currentUser) {
    throw new AuthError("UNAUTHENTICATED", 401, "Authentication required.")
  }
  return currentUser
}

export async function requireAdmin(): Promise<AuthSessionUser> {
  const currentUser = await requireUser()
  if (currentUser.profile.role !== "ADMIN") {
    throw new AuthError("FORBIDDEN", 403, "Admin access required.")
  }
  return currentUser
}
