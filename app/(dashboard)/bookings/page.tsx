import Link from "next/link"
import { UsersRound } from "lucide-react"
import { BookingStatsCards } from "@/components/bookings/booking-stats-cards"
import { BookingsTable } from "@/components/bookings/bookings-table"
import { CreateBookingDialog } from "@/components/bookings/create-booking-dialog"
import { CreateGroupBookingDialog } from "@/components/bookings/create-group-booking-dialog"
import { ExportBookingsDialog } from "@/components/bookings/export-bookings-dialog"
import { Button } from "@/components/ui/button"

export default function Bookings() {
  return (
    <section>
      {/* Export + create booking CTAs */}
      <div className="mb-4 flex flex-wrap justify-end gap-2">
        <Button asChild variant="outline" className="h-11 rounded-md px-5 text-base">
          <Link href="/bookings/groups">
            <UsersRound aria-hidden="true" className="size-5" />
            Group bookings
          </Link>
        </Button>
        <ExportBookingsDialog />
        <CreateGroupBookingDialog />
        <CreateBookingDialog />
      </div>

      {/* Month-to-date booking statistics (hidden from receptionists);
          carries its own gap */}
      <BookingStatsCards />

      {/* Booking listings */}
      <BookingsTable />
    </section>
  )
}
