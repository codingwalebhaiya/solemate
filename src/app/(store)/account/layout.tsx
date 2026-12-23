import type { ReactNode } from "react"

import { requirePageUser } from "@/server/auth/page-guards"

export default async function AccountLayout({
  children,
}: {
  children: ReactNode
}) {
  await requirePageUser("/account")
  return <>{children}</>
}
