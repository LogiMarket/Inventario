import { Suspense } from "react"
import { redirect } from "next/navigation"
import { getCurrentUser } from "@/lib/auth"
import { listInventario } from "@/app/actions/inventario"
import DashboardContent from "@/components/dashboard/dashboard-content"
import DashboardSkeleton from "@/components/dashboard/dashboard-skeleton"

export const dynamic = "force-dynamic"

export default async function DashboardPage() {
  const user = await getCurrentUser()

  if (!user) {
    redirect("/login")
  }

  // Obtener datos iniciales del inventario
  const inventario = await listInventario()

  return (
    <div className="min-h-screen bg-slate-50">
      <Suspense fallback={<DashboardSkeleton />}>
        <DashboardContent initialData={inventario as any[]} userEmail={user.email} />
      </Suspense>
    </div>
  )
}
