import Link from "next/link"
import { PackageX } from "lucide-react"
import { Button } from "@/components/ui/button"
import { EmptyState } from "@/components/app/animated"

export default function ActivoNoEncontrado() {
  return (
    <EmptyState
      icon={PackageX}
      title="Activo no encontrado"
      description="Puede que haya sido eliminado o que la etiqueta QR sea de otro sistema."
      action={
        <Button asChild>
          <Link href="/dashboard/inventario/tecnologico">Ir al inventario</Link>
        </Button>
      }
    />
  )
}
