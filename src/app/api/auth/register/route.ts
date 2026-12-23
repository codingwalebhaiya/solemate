import type { NextRequest } from "next/server"

import { registerSchema } from "@/features/auth/schemas/auth.schema"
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

    const parsed = registerSchema.safeParse(body)
    if (!parsed.success) {
      throw new AuthError(
        "VALIDATION_ERROR",
        400,
        "Please check your registration details.",
        zodDetails(parsed.error)
      )
    }

    const { fullName, email, password } = parsed.data
    const supabase = await createClient()

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
        },
      },
    })

    if (error) {
      const msg = error.message.toLowerCase()
      if (
        error.code === "user_already_exists" ||
        msg.includes("already registered") ||
        msg.includes("already exists")
      ) {
        throw new AuthError(
          "CONFLICT",
          409,
          "An account with this email already exists."
        )
      }
      throw new AuthError(
        "BAD_REQUEST",
        400,
        "Unable to create account. Please try again."
      )
    }

    if (!data.user || !data.session) {
      throw new AuthError(
        "INTERNAL_ERROR",
        500,
        "Registration succeeded but an active session could not be created."
      )
    }

    return ok(
      {
        user: {
          id: data.user.id,
          email: data.user.email ?? email,
          fullName,
        },
      },
      201
    )
  } catch (error) {
    return handleAuthRouteError(error)
  }
}
