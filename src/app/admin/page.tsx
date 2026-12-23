import { LogoutButton } from "@/components/auth/logout-button"
import { requirePageAdmin } from "@/server/auth/page-guards"

export default async function AdminPage() {
  const { profile } = await requirePageAdmin("/admin")

  return (
    <main className="mx-auto w-full max-w-[1280px] px-4 py-12 md:px-6 lg:px-10">
      <div className="flex flex-col gap-6 rounded-2xl border border-border bg-background p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-6">
          <div>
            <span className="inline-block rounded-full bg-[#D4FF3F] px-3 py-1 text-xs font-semibold text-[#111111]">
              ADMIN
            </span>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-foreground">
              Admin Dashboard
            </h1>
            <p className="text-sm text-muted-foreground">
              Signed in as {profile.fullName} ({profile.email})
            </p>
          </div>
          <LogoutButton className="h-11 rounded-full px-6" />
        </div>
      </div>
    </main>
  )
}
