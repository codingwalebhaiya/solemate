import { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const mockSignUp = vi.fn()
const mockSignInWithPassword = vi.fn()

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(async () => ({
    auth: {
      signUp: mockSignUp,
      signInWithPassword: mockSignInWithPassword,
    },
  })),
}))

import { POST as loginPost } from "@/app/api/auth/login/route"
import { POST as registerPost } from "@/app/api/auth/register/route"

function makeJsonRequest(url: string, body: unknown) {
  return new NextRequest(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  })
}

describe("POST /api/auth/register", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("creates user and ignores any client-supplied role", async () => {
    mockSignUp.mockResolvedValue({
      data: {
        user: { id: "u-1", email: "alice@example.com" },
        session: { access_token: "token" },
      },
      error: null,
    })

    const res = await registerPost(
      makeJsonRequest("http://localhost:3000/api/auth/register", {
        fullName: "Alice",
        email: "alice@example.com",
        password: "Password123",
        role: "ADMIN",
      })
    )

    expect(res.status).toBe(201)
    expect(mockSignUp).toHaveBeenCalledWith({
      email: "alice@example.com",
      password: "Password123",
      options: {
        data: { full_name: "Alice" },
      },
    })
    const payload = await res.json()
    expect(payload.data.user).toEqual({
      id: "u-1",
      email: "alice@example.com",
      fullName: "Alice",
    })
    expect(payload.data.session).toBeUndefined()
  })

  it("returns 409 CONFLICT for duplicate email", async () => {
    mockSignUp.mockResolvedValue({
      data: { user: null, session: null },
      error: { message: "User already registered", code: "user_already_exists" },
    })

    const res = await registerPost(
      makeJsonRequest("http://localhost:3000/api/auth/register", {
        fullName: "Alice",
        email: "alice@example.com",
        password: "Password123",
      })
    )

    expect(res.status).toBe(409)
    const payload = await res.json()
    expect(payload.error.code).toBe("CONFLICT")
  })

  it("returns 400 VALIDATION_ERROR for invalid input", async () => {
    const res = await registerPost(
      makeJsonRequest("http://localhost:3000/api/auth/register", {
        fullName: "A",
        email: "bad-email",
        password: "123",
      })
    )

    expect(res.status).toBe(400)
    const payload = await res.json()
    expect(payload.error.code).toBe("VALIDATION_ERROR")
    expect(mockSignUp).not.toHaveBeenCalled()
  })
})

describe("POST /api/auth/login", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("logs in valid credentials", async () => {
    mockSignInWithPassword.mockResolvedValue({
      data: {
        user: { id: "u-1", email: "alice@example.com" },
        session: { access_token: "token" },
      },
      error: null,
    })

    const res = await loginPost(
      makeJsonRequest("http://localhost:3000/api/auth/login", {
        email: "alice@example.com",
        password: "Password123",
      })
    )

    expect(res.status).toBe(200)
    const payload = await res.json()
    expect(payload.data.user).toEqual({
      id: "u-1",
      email: "alice@example.com",
    })
  })

  it("returns generic 401 UNAUTHENTICATED for invalid credentials", async () => {
    mockSignInWithPassword.mockResolvedValue({
      data: { user: null, session: null },
      error: { message: "Invalid login credentials" },
    })

    const res = await loginPost(
      makeJsonRequest("http://localhost:3000/api/auth/login", {
        email: "alice@example.com",
        password: "WrongPassword1",
      })
    )

    expect(res.status).toBe(401)
    const payload = await res.json()
    expect(payload.error.code).toBe("UNAUTHENTICATED")
    expect(payload.error.message).toBe("Invalid email or password.")
  })
})
