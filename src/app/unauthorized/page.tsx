import Link from "next/link"

import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export default function UnauthorizedPage() {
  return (
    <main className="flex min-h-svh items-center justify-center bg-background px-4">
      <div className="flex max-w-md flex-col items-center gap-4 text-center">
        <span className="rounded-full border border-border px-3 py-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          403 Forbidden
        </span>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Access Denied
        </h1>
        <p className="text-sm text-muted-foreground">
          You do not have permission to view this page.
        </p>
        <Link
          href="/"
          className={cn(
            buttonVariants({ variant: "default" }),
            "mt-2 h-11 rounded-full px-6 text-sm font-semibold"
          )}
        >
          Back to Storefront
        </Link>
      </div>
    </main>
  )
}
