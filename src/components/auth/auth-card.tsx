import Link from "next/link"
import type { ReactNode } from "react"

interface AuthCardProps {
  title: string
  subtitle: string
  children: ReactNode
  footer?: ReactNode
}

export function AuthCard({ title, subtitle, children, footer }: AuthCardProps) {
  return (
    <div className="w-full max-w-[420px] rounded-2xl border border-border bg-background p-6 sm:p-8">
      <div className="mb-8 flex flex-col gap-2">
        <Link
          href="/"
          className="text-lg font-extrabold tracking-tight text-foreground"
        >
          SOLEMATE
        </Link>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          {title}
        </h1>
        <p className="text-sm text-muted-foreground">{subtitle}</p>
      </div>

      {children}

      {footer ? (
        <div className="mt-6 border-t border-border pt-6 text-center text-sm text-muted-foreground">
          {footer}
        </div>
      ) : null}
    </div>
  )
}
