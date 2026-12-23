import { beforeEach, describe, expect, it, vi } from "vitest"

const mockGetUser = vi.fn()
const mockSingle = vi.fn()

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(async () => ({
    auth: {
      getUser: mockGetUser,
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

import { requireAdmin, requireUser } from "@/server/auth/auth.service"
import { AuthError } from "@/server/auth/responses"

describe("server auth guards", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("requireUser throws 401 UNAUTHENTICATED when no user session exists", async () => {
    mockGetUser.mockResolvedValue({
      data: { user: null },
      error: null,
    })

    await expect(requireUser()).rejects.toMatchObject({
      code: "UNAUTHENTICATED",
      status: 401,
    })
  })

  it("requireAdmin throws 403 FORBIDDEN when user role is USER", async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: "user-1", email: "user@example.com" } },
      error: null,
    })
    mockSingle.mockResolvedValue({
      data: {
        id: "user-1",
        full_name: "Normal User",
        email: "user@example.com",
        phone: null,
        avatar_url: null,
        role: "USER",
        created_at: "2026-01-01T00:00:00.000Z",
        updated_at: "2026-01-01T00:00:00.000Z",
      },
      error: null,
    })

    await expect(requireAdmin()).rejects.toBeInstanceOf(AuthError)
    await expect(requireAdmin()).rejects.toMatchObject({
      code: "FORBIDDEN",
      status: 403,
    })
  })

  it("requireAdmin returns user and profile when role is ADMIN", async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: "admin-1", email: "admin@example.com" } },
      error: null,
    })
    mockSingle.mockResolvedValue({
      data: {
        id: "admin-1",
        full_name: "Store Admin",
        email: "admin@example.com",
        phone: null,
        avatar_url: null,
        role: "ADMIN",
        created_at: "2026-01-01T00:00:00.000Z",
        updated_at: "2026-01-01T00:00:00.000Z",
      },
      error: null,
    })

    const result = await requireAdmin()
    expect(result.id).toBe("admin-1")
    expect(result.profile.role).toBe("ADMIN")
  })
})
