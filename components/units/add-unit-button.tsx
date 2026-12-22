"use client"

import { Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { NewRoomDialog } from "@/components/units/add-unit-dialog"
import { RateCardsButton } from "@/components/units/rate-cards-dialog"
import { hasPermission } from "@/lib/roles"
import { useAuth } from "@/providers/auth-provider"

/** The Units action row: bulk rate cards plus Add Unit for permitted roles. */
export function AddUnitButton() {
  const { user } = useAuth()
  const canCreate = hasPermission(user?.permissions, "units:create")
  const canEditRates = hasPermission(user?.permissions, "units:update")

  if (!canCreate && !canEditRates) return null

  return (
    <div className="mb-4 flex flex-wrap justify-end gap-2">
      <RateCardsButton />
      {canCreate ? (
        <NewRoomDialog>
          <Button className="h-11 rounded-md bg-brand-azure px-5 text-white hover:bg-brand-azure/90 focus-visible:ring-brand-azure/30">
            <span className="text-base text-white">Add Unit</span>
            <Plus size={22} color="#ffffff" className="font-bold" />
          </Button>
        </NewRoomDialog>
      ) : null}
    </div>
  )
}
