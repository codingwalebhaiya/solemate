import { LogoutButton } from "@/components/auth/logout-button"
import { requirePageUser } from "@/server/auth/page-guards"

export default async function AccountPage() {
  const { profile } = await requirePageUser("/account")

  return (
    <main className="mx-auto w-full max-w-[1280px] px-4 py-12 md:px-6 lg:px-10">
      <div className="flex flex-col gap-6 rounded-2xl border border-border bg-background p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-6">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              My Account
            </h1>
            <p className="text-sm text-muted-foreground">
              Manage your profile and view your orders.
            </p>
          </div>
          <LogoutButton className="h-11 rounded-full px-6" />
        </div>

        <dl className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl bg-[#F6F6F6] p-4">
            <dt className="text-xs font-medium text-muted-foreground">Name</dt>
            <dd className="mt-1 text-sm font-semibold text-foreground">
              {profile.fullName}
            </dd>
          </div>
          <div className="rounded-xl bg-[#F6F6F6] p-4">
            <dt className="text-xs font-medium text-muted-foreground">Email</dt>
            <dd className="mt-1 text-sm font-semibold text-foreground">
              {profile.email}
            </dd>
          </div>
          <div className="rounded-xl bg-[#F6F6F6] p-4">
            <dt className="text-xs font-medium text-muted-foreground">Role</dt>
            <dd className="mt-1 text-sm font-semibold text-foreground">
              {profile.role}
            </dd>
          </div>
        </dl>
      </div>
    </main>
  )
}
