import { GroupBookingDetails } from "@/components/bookings/group-booking-details"

interface GroupBookingPageProps {
  params: Promise<{ id: string }>
}

export default async function GroupBookingPage({ params }: GroupBookingPageProps) {
  const { id } = await params
  return <GroupBookingDetails groupId={decodeURIComponent(id)} />
}
