import { createClient } from "@/lib/supabase/server"
import { handleAuthRouteError, ok } from "@/server/auth/responses"

export async function POST() {
  try {
    const supabase = await createClient()
    await supabase.auth.signOut()
    return ok({ success: true })
  } catch (error) {
    return handleAuthRouteError(error)
  }
}
