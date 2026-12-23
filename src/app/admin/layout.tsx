import type { ReactNode } from "react"

import { requirePageAdmin } from "@/server/auth/page-guards"

export default async function AdminLayout({
  children,
}: {
  children: ReactNode
}) {
  await requirePageAdmin("/admin")
  return <>{children}</>
}
