import type { ReactNode } from "react"

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="flex min-h-svh w-full items-center justify-center bg-[#F6F6F6] px-4 py-12">
      {children}
    </main>
  )
}
