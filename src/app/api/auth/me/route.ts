import { requireUser } from "@/server/auth/auth.service"
import { handleAuthRouteError, ok } from "@/server/auth/responses"

export async function GET() {
  try {
    const user = await requireUser()
    return ok({ user })
  } catch (error) {
    return handleAuthRouteError(error)
  }
}
