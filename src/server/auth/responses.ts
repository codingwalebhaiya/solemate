import { NextResponse } from "next/server"
import type { ZodError } from "zod"

export type ErrorCode =
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "VALIDATION_ERROR"
  | "CONFLICT"
  | "BAD_REQUEST"
  | "INTERNAL_ERROR"

export interface ErrorDetail {
  field?: string
  message: string
}

export class AuthError extends Error {
  readonly code: ErrorCode
  readonly status: number
  readonly details?: ErrorDetail[]

  constructor(
    code: ErrorCode,
    status: number,
    message: string,
    details?: ErrorDetail[]
  ) {
    super(message)
    this.name = "AuthError"
    this.code = code
    this.status = status
    this.details = details
  }
}

export function ok<T>(data: T, status = 200) {
  return NextResponse.json({ data }, { status })
}

export function fail(
  code: ErrorCode,
  status: number,
  message: string,
  details?: ErrorDetail[]
) {
  return NextResponse.json(
    {
      error: {
        code,
        message,
        ...(details && details.length > 0 ? { details } : {}),
      },
    },
    { status }
  )
}

export function zodDetails(error: ZodError): ErrorDetail[] {
  return error.issues.map((issue) => ({
    field: issue.path.length > 0 ? issue.path.join(".") : undefined,
    message: issue.message,
  }))
}

export function handleAuthRouteError(error: unknown) {
  if (error instanceof AuthError) {
    return fail(error.code, error.status, error.message, error.details)
  }
  return fail("INTERNAL_ERROR", 500, "An unexpected error occurred.")
}
