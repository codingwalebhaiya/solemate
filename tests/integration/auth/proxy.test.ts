import { NextRequest, NextResponse } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const { mockUpdateSession } = vi.hoisted(() => ({
  mockUpdateSession: vi.fn(),
}))

vi.mock("@/lib/supabase/proxy", () => ({
  updateSession: mockUpdateSession,
}))

import { proxy } from "@/proxy"

function makeSessionResult(
  user: { id: string } | null,
  role?: "USER" | "ADMIN"
) {
  return {
    response: NextResponse.next(),
    user,
    supabase: {
      from: () => ({
        select: () => ({
          eq: () => ({
            single: async () => ({
              data: role ? { role } : null,
              error: null,
            }),
          }),
        }),
      }),
    },
  }
}

describe("proxy route protection", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("redirects unauthenticated user from /account to /login", async () => {
    mockUpdateSession.mockResolvedValue(makeSessionResult(null))
    const res = await proxy(new NextRequest("http://localhost:3000/account"))
    expect(res.status).toBe(307)
    expect(res.headers.get("location")).toBe(
      "http://localhost:3000/login?redirectTo=%2Faccount"
    )
  })

  it("redirects unauthenticated user from /admin to /login", async () => {
    mockUpdateSession.mockResolvedValue(makeSessionResult(null))
    const res = await proxy(
      new NextRequest("http://localhost:3000/admin/products")
    )
    expect(res.status).toBe(307)
    expect(res.headers.get("location")).toBe(
      "http://localhost:3000/login?redirectTo=%2Fadmin%2Fproducts"
    )
  })

  it("redirects USER role from /admin to /unauthorized", async () => {
    mockUpdateSession.mockResolvedValue(
      makeSessionResult({ id: "u-1" }, "USER")
    )
    const res = await proxy(new NextRequest("http://localhost:3000/admin"))
    expect(res.status).toBe(307)
    expect(res.headers.get("location")).toBe(
      "http://localhost:3000/unauthorized"
    )
  })

  it("allows ADMIN role on /admin", async () => {
    mockUpdateSession.mockResolvedValue(
      makeSessionResult({ id: "admin-1" }, "ADMIN")
    )
    const res = await proxy(new NextRequest("http://localhost:3000/admin"))
    expect(res.status).toBe(200)
  })

  it("redirects authenticated user away from /login and /register", async () => {
    mockUpdateSession.mockResolvedValue(
      makeSessionResult({ id: "u-1" }, "USER")
    )
    const loginRes = await proxy(new NextRequest("http://localhost:3000/login"))
    expect(loginRes.status).toBe(307)
    expect(loginRes.headers.get("location")).toBe("http://localhost:3000/")

    const registerRes = await proxy(
      new NextRequest("http://localhost:3000/register")
    )
    expect(registerRes.status).toBe(307)
    expect(registerRes.headers.get("location")).toBe("http://localhost:3000/")
  })
})
