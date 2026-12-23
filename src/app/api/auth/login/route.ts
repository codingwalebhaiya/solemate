import type { NextRequest } from "next/server"

import { loginSchema } from "@/features/auth/schemas/auth.schema"
import { createClient } from "@/lib/supabase/server"
import {
  AuthError,
  handleAuthRouteError,
  ok,
  zodDetails,
} from "@/server/auth/responses"

export async function POST(request: NextRequest) {
  try {
    let body: unknown
    try {
      body = await request.json()
    } catch {
      throw new AuthError("BAD_REQUEST", 400, "Invalid JSON request body.")
    }

    const parsed = loginSchema.safeParse(body)
    if (!parsed.success) {
      throw new AuthError(
        "VALIDATION_ERROR",
        400,
        "Please enter a valid email and password.",
        zodDetails(parsed.error)
      )
    }

    const { email, password } = parsed.data
    const supabase = await createClient()

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (error || !data.user || !data.session) {
      throw new AuthError(
        "UNAUTHENTICATED",
        401,
        "Invalid email or password."
      )
    }

    return ok({
      user: {
        id: data.user.id,
        email: data.user.email ?? email,
      },
    })
  } catch (error) {
    return handleAuthRouteError(error)
  }
}
