export type UserRole = "USER" | "ADMIN"

export interface UserProfile {
  id: string
  fullName: string
  email: string
  phone: string | null
  avatarUrl: string | null
  role: UserRole
  createdAt: string
  updatedAt: string
}

export interface AuthSessionUser {
  id: string
  email: string
  profile: UserProfile
}
