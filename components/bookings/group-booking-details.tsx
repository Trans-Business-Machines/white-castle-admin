"use client"

import Link from "next/link"
import type { ComponentType, ReactNode } from "react"
import { useQuery } from "@tanstack/react-query"
import {
  ArrowLeft,
  CalendarDays,
  Mail,
  NotebookPen,
  Phone,
  UserRound,
  Wallet,
} from "lucide-react"
import {
  BookingStatusBadge,
  PaymentStatusBadge,
} from "@/components/bookings/booking-status-badge"
import { GroupPaymentsSection } from "@/components/bookings/group-payments-section"
import { StatCard } from "@/components/stat-card"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { tableHeadClassName } from "@/components/users/table-state"
import { fetchGroupBooking, groupQueryKey } from "@/lib/api/bookings"
import { getApiErrorStatus } from "@/lib/api/errors"
import { getMealPlanLabel } from "@/lib/bookings"
import { formatAmount, formatDate, formatTimestamp } from "@/lib/format"
import type { BookingGroup } from "@/lib/types"
import { getRoomTypeLabel } from "@/lib/units"

function BackToGroups() {
  return (
    <Button
      asChild
      variant="ghost"
      size="sm"
      className="-ml-2 w-fit text-muted-foreground hover:text-foreground"
    >
      <Link href="/bookings/groups">
        <ArrowLeft aria-hidden="true" />
        All group bookings
      </Link>
    </Button>
  )
}

function GroupDetailItem({
  icon: Icon,
  label,
  value,
}: {
  icon: ComponentType<{ className?: string; "aria-hidden"?: boolean }>
  label: string
  value: ReactNode
}) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md bg-brand-azure/10 text-brand-navy dark:bg-brand-azure/20 dark:text-sky-200">
        <Icon aria-hidden className="size-4" />
      </span>
      <div className="grid min-w-0 gap-0.5">
        <dt className="font-ibm-plex text-xs font-semibold tracking-wide text-muted-foreground uppercase">
          {label}
        </dt>
        <dd className="wrap-break-words text-base font-medium text-foreground">
          {value}
        </dd>
      </div>
    </div>
  )
}

function GroupDetailsSkeleton() {
  return (
    <div className="grid gap-6" aria-busy="true" aria-label="Loading group booking">
      <BackToGroups />
      <Card className="border-iron/30 shadow-md">
        <CardContent className="space-y-3">
          <Skeleton className="h-3 w-24 rounded" />
          <Skeleton className="h-8 w-72 rounded" />
          <Skeleton className="h-5 w-44 rounded-full" />
        </CardContent>
      </Card>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(180px,100%),1fr))] gap-4">
        {Array.from({ length: 4 }, (_, index) => (
          <Card key={index} className="border-iron shadow-md">
            <CardContent className="space-y-3">
              <Skeleton className="h-4 w-20 rounded" />
              <Skeleton className="h-8 w-24 rounded" />
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}

export function GroupBookingDetails({ groupId }: { groupId: string }) {
  const query = useQuery({
    queryKey: groupQueryKey(groupId),
    queryFn: () => fetchGroupBooking(groupId),
    retry: (count, error) => getApiErrorStatus(error) !== 404 && count < 2,
  })

  if (query.isPending) return <GroupDetailsSkeleton />

  if (query.isError) {
    const notFound = getApiErrorStatus(query.error) === 404
    return (
      <div className="grid gap-6">
        <BackToGroups />
        <Card className="border-iron/30 shadow-md">
          <CardHeader>
            <CardTitle className="text-lg font-bold">
              {notFound
                ? "Group booking not found"
                : "We couldn't load this group booking"}
            </CardTitle>
            <CardDescription>
              {notFound
                ? "This group booking may have been removed."
                : "Try again in a moment."}
            </CardDescription>
          </CardHeader>
          {notFound ? null : (
            <CardContent>
              <Button variant="outline" onClick={() => query.refetch()}>
                Retry
              </Button>
            </CardContent>
          )}
        </Card>
      </div>
    )
  }

  const group: BookingGroup = query.data
  const currency = group.currency || "KES"

  return (
    <div className="grid gap-6">
      <BackToGroups />

      <Card className="border-iron/30 shadow-md">
        <CardContent className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="font-ibm-plex text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              Group booking
            </p>
            <h1 className="font-mono text-2xl font-bold tracking-tight md:text-3xl">
              {group.reference}
            </h1>
            <p className="mt-1 text-lg font-semibold">{group.company_name}</p>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              <PaymentStatusBadge status={group.payment_status} />
              <span>
                {formatDate(group.check_in_date)} to{" "}
                {formatDate(group.check_out_date)} · {group.nights} night
                {group.nights === 1 ? "" : "s"}
              </span>
              <span>· {group.room_count} room{group.room_count === 1 ? "" : "s"}</span>
            </div>
          </div>
          <Button asChild variant="outline" className="rounded-full">
            <Link href="/bookings">All bookings</Link>
          </Button>
        </CardContent>
      </Card>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(180px,100%),1fr))] gap-4">
        <StatCard
          title="Group total"
          titleClassName="text-emerald-700 dark:text-emerald-300"
          text={formatAmount(group.total_amount, currency)}
          label="Across all rooms"
        />
        <StatCard
          title="Deposit"
          titleClassName="text-amber-700 dark:text-amber-300"
          text={formatAmount(group.deposit_amount, currency)}
          label="Due to confirm"
        />
        <StatCard
          title="Paid"
          titleClassName="text-brand-navy dark:text-sky-200"
          text={formatAmount(group.paid_amount, currency)}
          label="Verified payments"
        />
        <StatCard
          title="Balance"
          titleClassName="text-rose-700 dark:text-rose-300"
          text={formatAmount(group.balance_amount, currency)}
          label="Outstanding"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border-iron/30 shadow-md">
          <CardHeader>
            <CardTitle className="text-lg font-bold">Organizer</CardTitle>
            <CardDescription>
              Company contact for this group booking.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <dl className="grid gap-5">
              <GroupDetailItem
                icon={UserRound}
                label="Contact person"
                value={group.contact_name}
              />
              <GroupDetailItem
                icon={Phone}
                label="Phone"
                value={
                  <a
                    href={`tel:${group.contact_phone}`}
                    className="underline-offset-4 hover:underline"
                  >
                    {group.contact_phone}
                  </a>
                }
              />
              <GroupDetailItem
                icon={Mail}
                label="Email"
                value={
                  group.contact_email ? (
                    <a
                      href={`mailto:${group.contact_email}`}
                      className="underline-offset-4 hover:underline"
                    >
                      {group.contact_email}
                    </a>
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )
                }
              />
              <GroupDetailItem
                icon={CalendarDays}
                label="Meal plan"
                value={getMealPlanLabel(String(group.meal_plan))}
              />
              <GroupDetailItem
                icon={Wallet}
                label="Created"
                value={
                  <span>
                    {formatTimestamp(group.created_at)}
                    {group.created_by ? ` by ${group.created_by}` : ""}
                  </span>
                }
              />
              <GroupDetailItem
                icon={NotebookPen}
                label="Notes"
                value={
                  group.special_requests?.trim() ? (
                    <span className="whitespace-pre-line">
                      {group.special_requests.trim()}
                    </span>
                  ) : (
                    <span className="text-muted-foreground">None</span>
                  )
                }
              />
            </dl>
          </CardContent>
        </Card>

        <Card className="border-iron/30 shadow-md">
          <CardHeader>
            <CardTitle className="text-lg font-bold">Rooms</CardTitle>
            <CardDescription>
              Each linked room stays a normal booking for check-in, housekeeping,
              extensions and reports.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className={tableHeadClassName}>Room</TableHead>
                  <TableHead className={tableHeadClassName}>Guest</TableHead>
                  <TableHead className={tableHeadClassName}>Guests</TableHead>
                  <TableHead className={tableHeadClassName}>Total</TableHead>
                  <TableHead className={tableHeadClassName}>Status</TableHead>
                  <TableHead className={tableHeadClassName}>Payment</TableHead>
                  <TableHead className={tableHeadClassName} />
                </TableRow>
              </TableHeader>
              <TableBody>
                {group.bookings.map((booking) => (
                  <TableRow key={booking.booking_id} className="h-14">
                    <TableCell className="px-3 font-mono text-sm font-semibold">
                      {booking.room_number ?? "—"}
                      <span className="block text-xs font-normal text-muted-foreground">
                        {booking.room_type
                          ? getRoomTypeLabel(booking.room_type)
                          : ""}
                      </span>
                    </TableCell>
                    <TableCell className="px-3">
                      <span className="font-medium">{booking.guest_name}</span>
                      <span className="block font-mono text-xs text-muted-foreground">
                        {booking.reference}
                      </span>
                    </TableCell>
                    <TableCell className="px-3 text-sm">
                      {booking.adults + booking.children}
                    </TableCell>
                    <TableCell className="px-3 font-mono text-sm">
                      {formatAmount(booking.total_amount, currency)}
                    </TableCell>
                    <TableCell className="px-3">
                      <BookingStatusBadge status={booking.status} />
                    </TableCell>
                    <TableCell className="px-3">
                      <PaymentStatusBadge status={booking.payment_status} />
                    </TableCell>
                    <TableCell className="px-3 text-right">
                      <Button asChild size="sm" variant="outline" className="rounded-full">
                        <Link href={`/bookings/${booking.booking_id}`}>View</Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      <Card className="border-iron/30 shadow-md">
        <CardContent className="pt-6">
          <GroupPaymentsSection group={group} />
        </CardContent>
      </Card>
    </div>
  )
}
