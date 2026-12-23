import type { NextRequest } from "next/server"

import { forgotPasswordSchema } from "@/features/auth/schemas/auth.schema"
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

    const parsed = forgotPasswordSchema.safeParse(body)
    if (!parsed.success) {
      throw new AuthError(
        "VALIDATION_ERROR",
        400,
        "Please enter a valid email address.",
        zodDetails(parsed.error)
      )
    }

    const origin = process.env.NEXT_PUBLIC_APP_URL ?? request.nextUrl.origin
    const redirectTo = `${origin.replace(/\/$/, "")}/auth/callback?next=/reset-password`

    const supabase = await createClient()
    await supabase.auth.resetPasswordForEmail(parsed.data.email, {
      redirectTo,
    })

    return ok({
      message:
        "If an account exists for that email, a password reset link has been sent.",
    })
  } catch (error) {
    return handleAuthRouteError(error)
  }
}
