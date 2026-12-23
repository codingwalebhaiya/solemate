export interface ApiErrorPayload {
  error?: {
    code?: string
    message?: string
    details?: Array<{ field?: string; message: string }>
  }
}

export async function postAuthJson<TResponse>(
  url: string,
  payload?: unknown
): Promise<TResponse> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: payload !== undefined ? JSON.stringify(payload) : undefined,
  })

  const json = (await response.json().catch(() => ({}))) as
    | ({ data?: TResponse } & ApiErrorPayload)
    | undefined

  if (!response.ok) {
    throw new Error(
      json?.error?.message ?? "Request failed. Please try again."
    )
  }

  return json?.data as TResponse
}

export function getSafeRedirectPath(
  redirectTo?: string | null,
  fallback = "/"
): string {
  if (!redirectTo) return fallback
  if (redirectTo.startsWith("/") && !redirectTo.startsWith("//")) {
    return redirectTo
  }
  return fallback
}
