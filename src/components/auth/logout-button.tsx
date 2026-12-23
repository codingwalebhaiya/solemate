"use client"

import { Loader2, LogOut } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { postAuthJson } from "@/features/auth/api/auth-client"

interface LogoutButtonProps {
  redirectTo?: string
  variant?: "default" | "outline" | "ghost"
  className?: string
}

export function LogoutButton({
  redirectTo = "/login",
  variant = "outline",
  className,
}: LogoutButtonProps) {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)

  async function handleLogout() {
    setIsLoading(true)
    try {
      await postAuthJson("/api/auth/logout")
      toast.success("Signed out.")
      router.push(redirectTo)
      router.refresh()
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to sign out."
      )
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Button
      type="button"
      variant={variant}
      disabled={isLoading}
      onClick={handleLogout}
      className={className}
    >
      {isLoading ? (
        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
      ) : (
        <LogOut className="mr-2 h-4 w-4" />
      )}
      Sign Out
    </Button>
  )
}
