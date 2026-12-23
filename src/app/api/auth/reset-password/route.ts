import type { NextRequest } from "next/server"

import { resetPasswordSchema } from "@/features/auth/schemas/auth.schema"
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

    const parsed = resetPasswordSchema.safeParse(body)
    if (!parsed.success) {
      throw new AuthError(
        "VALIDATION_ERROR",
        400,
        "Please check your new password.",
        zodDetails(parsed.error)
      )
    }

    const supabase = await createClient()
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser()

    if (userError || !user) {
      throw new AuthError(
        "UNAUTHENTICATED",
        401,
        "Your password reset session has expired or is invalid. Please request a new link."
      )
    }

    const { error } = await supabase.auth.updateUser({
      password: parsed.data.password,
    })

    if (error) {
      throw new AuthError(
        "BAD_REQUEST",
        400,
        "Unable to update password. Please try again."
      )
    }

    return ok({ success: true })
  } catch (error) {
    return handleAuthRouteError(error)
  }
}
