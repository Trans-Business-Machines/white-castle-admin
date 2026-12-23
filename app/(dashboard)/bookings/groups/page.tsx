import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { CreateGroupBookingDialog } from "@/components/bookings/create-group-booking-dialog"
import { GroupBookingsList } from "@/components/bookings/group-bookings-list"
import { Button } from "@/components/ui/button"

export default function GroupBookingsPage() {
  return (
    <section className="grid gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="grid gap-1">
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="-ml-2 w-fit text-muted-foreground hover:text-foreground"
          >
            <Link href="/bookings">
              <ArrowLeft aria-hidden="true" />
              All bookings
            </Link>
          </Button>
          <h1 className="font-heading text-2xl font-bold">Group bookings</h1>
          <p className="text-sm text-muted-foreground">
            Company and group reservations with one organizer record, group
            reference and linked room bookings.
          </p>
        </div>
        <CreateGroupBookingDialog />
      </div>
      <GroupBookingsList />
    </section>
  )
}
