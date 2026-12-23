import { describe, expect, it } from "vitest"

import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from "@/features/auth/schemas/auth.schema"

describe("auth schemas", () => {
  it("validates a valid registration payload and normalizes email", () => {
    const result = registerSchema.safeParse({
      fullName: "  John Doe  ",
      email: "  John@Example.COM ",
      password: "Password123",
    })

    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data).toEqual({
        fullName: "John Doe",
        email: "john@example.com",
        password: "Password123",
      })
    }
  })

  it("rejects weak passwords and invalid emails on registration", () => {
    const weak = registerSchema.safeParse({
      fullName: "John Doe",
      email: "not-an-email",
      password: "weak",
    })

    expect(weak.success).toBe(false)
    if (!weak.success) {
      const fields = weak.error.issues.map((i) => i.path[0])
      expect(fields).toContain("email")
      expect(fields).toContain("password")
    }
  })

  it("validates login payload", () => {
    expect(
      loginSchema.safeParse({
        email: "user@example.com",
        password: "Password123",
      }).success
    ).toBe(true)

    expect(
      loginSchema.safeParse({
        email: "user@example.com",
        password: "",
      }).success
    ).toBe(false)
  })

  it("validates forgot password email", () => {
    expect(
      forgotPasswordSchema.safeParse({ email: "user@example.com" }).success
    ).toBe(true)
    expect(forgotPasswordSchema.safeParse({ email: "bad" }).success).toBe(false)
  })

  it("requires matching passwords on reset password", () => {
    const mismatch = resetPasswordSchema.safeParse({
      password: "Password123",
      confirmPassword: "Password456",
    })
    expect(mismatch.success).toBe(false)

    const match = resetPasswordSchema.safeParse({
      password: "Password123",
      confirmPassword: "Password123",
    })
    expect(match.success).toBe(true)
  })
})
