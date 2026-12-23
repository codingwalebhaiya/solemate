import { NextResponse, type NextRequest } from "next/server"

import { updateSession } from "@/lib/supabase/proxy"

const AUTH_GUEST_ONLY_PATHS = ["/login", "/register"]
const CUSTOMER_PROTECTED_PREFIXES = ["/account", "/checkout"]
const ADMIN_PROTECTED_PREFIX = "/admin"

function matchesPrefix(pathname: string, prefix: string) {
  return pathname === prefix || pathname.startsWith(`${prefix}/`)
}

function redirectWithCookies(
  url: URL,
  sessionResponse: NextResponse
): NextResponse {
  const redirectResponse = NextResponse.redirect(url)
  sessionResponse.cookies.getAll().forEach((cookie) => {
    redirectResponse.cookies.set(cookie)
  })
  return redirectResponse
}

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl
  const { response, user, supabase } = await updateSession(request)

  const isAuthGuestOnly = AUTH_GUEST_ONLY_PATHS.some((p) =>
    matchesPrefix(pathname, p)
  )
  if (isAuthGuestOnly && user) {
    return redirectWithCookies(new URL("/", request.url), response)
  }

  const isCustomerProtected = CUSTOMER_PROTECTED_PREFIXES.some((prefix) =>
    matchesPrefix(pathname, prefix)
  )
  const isAdminProtected = matchesPrefix(pathname, ADMIN_PROTECTED_PREFIX)

  if ((isCustomerProtected || isAdminProtected) && !user) {
    const loginUrl = new URL("/login", request.url)
    loginUrl.searchParams.set("redirectTo", `${pathname}${search}`)
    return redirectWithCookies(loginUrl, response)
  }

  if (isAdminProtected && user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single()

    if (profile?.role !== "ADMIN") {
      return redirectWithCookies(new URL("/unauthorized", request.url), response)
    }
  }

  return response
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
}
