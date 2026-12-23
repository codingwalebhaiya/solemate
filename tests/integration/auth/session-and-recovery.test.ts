import { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const mockSignOut = vi.fn()
const mockGetUser = vi.fn()
const mockSingle = vi.fn()
const mockResetPasswordForEmail = vi.fn()
const mockExchangeCodeForSession = vi.fn()
const mockUpdateUser = vi.fn()

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(async () => ({
    auth: {
      signOut: mockSignOut,
      getUser: mockGetUser,
      resetPasswordForEmail: mockResetPasswordForEmail,
      exchangeCodeForSession: mockExchangeCodeForSession,
      updateUser: mockUpdateUser,
    },
    from: () => ({
      select: () => ({
        eq: () => ({
          single: mockSingle,
        }),
      }),
    }),
  })),
}))

import { POST as forgotPasswordPost } from "@/app/api/auth/forgot-password/route"
import { POST as logoutPost } from "@/app/api/auth/logout/route"
import { GET as meGet } from "@/app/api/auth/me/route"
import { POST as resetPasswordPost } from "@/app/api/auth/reset-password/route"
import { GET as callbackGet } from "@/app/auth/callback/route"

function makeJsonPost(url: string, body: unknown) {
  return new NextRequest(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  })
}

describe("session and password recovery routes", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("POST /api/auth/logout signs out and returns 200", async () => {
    mockSignOut.mockResolvedValue({ error: null })
    const res = await logoutPost()
    expect(res.status).toBe(200)
    expect(mockSignOut).toHaveBeenCalledTimes(1)
  })

  it("GET /api/auth/me returns 401 when unauthenticated", async () => {
    mockGetUser.mockResolvedValue({ data: { user: null }, error: null })
    const res = await meGet()
    expect(res.status).toBe(401)
  })

  it("GET /api/auth/me returns 200 with user and profile when authenticated", async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: "u-1", email: "user@example.com" } },
      error: null,
    })
    mockSingle.mockResolvedValue({
      data: {
        id: "u-1",
        full_name: "Test User",
        email: "user@example.com",
        phone: null,
        avatar_url: null,
        role: "USER",
        created_at: "2026-01-01T00:00:00.000Z",
        updated_at: "2026-01-01T00:00:00.000Z",
      },
      error: null,
    })

    const res = await meGet()
    expect(res.status).toBe(200)
    const json = await res.json()
    expect(json.data.user.profile.role).toBe("USER")
  })

  it("POST /api/auth/forgot-password sends recovery email with callback redirect", async () => {
    mockResetPasswordForEmail.mockResolvedValue({ data: {}, error: null })
    const res = await forgotPasswordPost(
      makeJsonPost("http://localhost:3000/api/auth/forgot-password", {
        email: "user@example.com",
      })
    )

    expect(res.status).toBe(200)
    expect(mockResetPasswordForEmail).toHaveBeenCalledWith(
      "user@example.com",
      expect.objectContaining({
        redirectTo: expect.stringContaining("/auth/callback?next=/reset-password"),
      })
    )
  })

  it("GET /auth/callback exchanges code and prevents open redirects", async () => {
    mockExchangeCodeForSession.mockResolvedValue({ error: null })

    const safeRes = await callbackGet(
      new NextRequest(
        "http://localhost:3000/auth/callback?code=abc&next=/reset-password"
      )
    )
    expect(safeRes.status).toBe(307)
    expect(safeRes.headers.get("location")).toBe(
      "http://localhost:3000/reset-password"
    )

    const evilRes = await callbackGet(
      new NextRequest(
        "http://localhost:3000/auth/callback?code=abc&next=//evil.com"
      )
    )
    expect(evilRes.status).toBe(307)
    expect(evilRes.headers.get("location")).toBe("http://localhost:3000/")
  })

  it("POST /api/auth/reset-password rejects unauthenticated requests", async () => {
    mockGetUser.mockResolvedValue({ data: { user: null }, error: null })

    const res = await resetPasswordPost(
      makeJsonPost("http://localhost:3000/api/auth/reset-password", {
        password: "NewPassword123",
        confirmPassword: "NewPassword123",
      })
    )
    expect(res.status).toBe(401)
    expect(mockUpdateUser).not.toHaveBeenCalled()
  })

  it("POST /api/auth/reset-password updates password for valid recovery session", async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: "u-1", email: "user@example.com" } },
      error: null,
    })
    mockUpdateUser.mockResolvedValue({ data: { user: {} }, error: null })

    const res = await resetPasswordPost(
      makeJsonPost("http://localhost:3000/api/auth/reset-password", {
        password: "NewPassword123",
        confirmPassword: "NewPassword123",
      })
    )
    expect(res.status).toBe(200)
    expect(mockUpdateUser).toHaveBeenCalledWith({
      password: "NewPassword123",
    })
  })
})
