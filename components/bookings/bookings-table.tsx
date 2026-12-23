"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { cn } from "cn"
import {
  BookingActionsMenu,
  getBookingHref,
} from "@/components/bookings/booking-actions-menu"
import {
  BookingStatusBadge,
  PaymentStatusBadge,
} from "@/components/bookings/booking-status-badge"
import {
  BookingsFilters,
  EMPTY_BOOKING_FILTERS,
  hasActiveFilters,
} from "@/components/bookings/bookings-filters"
import { TablePagination } from "@/components/table-pagination"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  actionNeededRowClassName,
  TableError,
  TableMessageRow,
  TableSkeletonRows,
  tableHeadClassName,
} from "@/components/users/table-state"
import { SearchInput } from "@/components/users/table-toolbar"
import {
  BOOKING_REQUEST_STATUS,
  useBookingsList,
} from "@/hooks/use-booking-requests"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import { usePagination } from "@/hooks/use-pagination"
import {
  bookingLookupQueryKey,
  bookingQueryKey,
  fetchBookingDetails,
  lookupBooking,
  type BookingListFilters,
} from "@/lib/api/bookings"
import { getApiErrorStatus } from "@/lib/api/errors"
import { fetchUnits, unitsQueryKey } from "@/lib/api/units"
import { isPendingBooking, sortBookings } from "@/lib/bookings"
import { formatAmount, formatDate } from "@/lib/format"
import { hasPermission } from "@/lib/roles"
import { useAuth } from "@/providers/auth-provider"

/** Columns before the optional Actions column. */
const DATA_COLUMNS = 8

/** How long a hover-prefetched booking stays fresh before another hover refetches it. */
const PREFETCH_STALE_MS = 30_000

/**
 * Copy and behaviour that differ between the two surfaces this table
 * serves. `requests` pins the list to pending bookings — the requests
 * guests raise from the website — so its status filter is dropped and its
 * row menu offers the approve / reject decisions instead of the
 * lifecycle actions. `highlightPending` tints pending rows on `/bookings`
 * to flag the requests still waiting on a decision; on `/requests` every
 * row is pending, so it's off there. `actionPermission` limits who sees
 * the Actions column: on `/requests` it only holds approve / reject, so
 * users who can't decide don't get the column at all.
 */
const VARIANTS = {
  bookings: {
    lockedStatus: "",
    menu: "booking",
    highlightPending: true,
    actionPermission: null,
    noun: "booking",
    plural: "bookings",
    empty: "No bookings yet. Create the first one above.",
  },
  requests: {
    lockedStatus: BOOKING_REQUEST_STATUS,
    menu: "request",
    highlightPending: false,
    actionPermission: "bookings:manage",
    noun: "booking request",
    plural: "booking requests",
    empty: "No pending booking requests right now.",
  },
} as const

export type BookingsTableVariant = keyof typeof VARIANTS

function normalizeReference(value: string) {
  return value.trim().toUpperCase()
}

/**
 * Bookings list with server-side status / date filters and a reference
 * lookup. A typed reference calls `/bookings/lookup/{reference}` and shows
 * that one booking (filters are greyed out meanwhile); otherwise the
 * filtered list is shown. Filtering keeps the previous rows on screen
 * (dimmed) until the new page arrives so the table doesn't collapse to a
 * skeleton on every change. Rows are ordered by `sortBookings` and paged
 * client-side (the endpoint doesn't paginate yet).
 */
export function BookingsTable({
  variant = "bookings",
}: {
  variant?: BookingsTableVariant
}) {
  const config = VARIANTS[variant]
  const { user } = useAuth()
  const showActions =
    config.actionPermission === null ||
    hasPermission(user?.permissions, config.actionPermission)
  const columns = showActions ? DATA_COLUMNS + 1 : DATA_COLUMNS
  const [filters, setFilters] = useState(EMPTY_BOOKING_FILTERS)
  const [search, setSearch] = useState("")
  const router = useRouter()
  const queryClient = useQueryClient()
  const reference = normalizeReference(useDebouncedValue(search))
  const searching = reference !== ""

  // The requests view pins `status`, so the filter state only ever holds
  // its dates and `hasActiveFilters` stays truthful.
  const listFilters = config.lockedStatus
    ? { ...filters, status: config.lockedStatus }
    : filters

  // With no dates set, the requests variant resolves to exactly the query
  // `useBookingRequests` runs for the sidebar badge, so both share one fetch.
  const list = useBookingsList(listFilters, { enabled: !searching })

  const lookup = useQuery({
    queryKey: bookingLookupQueryKey(reference),
    queryFn: () => lookupBooking(reference),
    enabled: searching,
    // A miss is a normal outcome, not something to retry.
    retry: (count, error) => getApiErrorStatus(error) !== 404 && count < 2,
  })

  // Bookings only carry `room_id`; the units list (already warmed by the
  // create dialog) maps it to a room number.
  const units = useQuery({ queryKey: unitsQueryKey, queryFn: fetchUnits })
  const roomNumbers = useMemo(
    () => new Map(units.data?.map((unit) => [unit.room_id, unit.room_number])),
    [units.data]
  )

  /**
   * Warms the booking's details query and route chunk when the pointer (or
   * keyboard focus) lands on its row, so View opens instantly. Failures are
   * swallowed; the details page surfaces them itself.
   */
  function prefetchBooking(bookingId: string) {
    queryClient
      .query({
        queryKey: bookingQueryKey(bookingId),
        queryFn: () => fetchBookingDetails(bookingId),
        staleTime: PREFETCH_STALE_MS,
      })
      .catch(() => undefined)
    router.prefetch(getBookingHref(bookingId))
  }

  const active = searching ? lookup : list
  const rows = useMemo(() => {
    // Unpaid → deposit paid → fully paid → checked in → checked out →
    // cancelled → rejected, so what needs chasing sits at the top.
    if (!searching) return sortBookings(list.data ?? [])
    // Lookup ignores status, so a reference outside this view's status
    // (e.g. an already-approved booking on /requests) counts as a miss.
    if (!lookup.data) return []
    if (config.lockedStatus && lookup.data.status !== config.lockedStatus) {
      return []
    }
    return [lookup.data]
  }, [searching, lookup.data, list.data, config.lockedStatus])

  const pagination = usePagination(rows)
  const { setPage } = pagination

  function handleSearchChange(value: string) {
    setSearch(value)
    setPage(1)
  }

  function handleFiltersChange(value: BookingListFilters) {
    setFilters(value)
    setPage(1)
  }

  // Either the reference doesn't exist (404) or it resolved to a booking
  // this view doesn't list; both read as "no such reference here".
  const lookupMissed =
    searching &&
    !lookup.isPending &&
    rows.length === 0 &&
    (!lookup.isError || getApiErrorStatus(lookup.error) === 404)

  return (
    <div className="overflow-hidden rounded-xl bg-card shadow-sm ring-1 ring-foreground/10">
      {/* The search box takes whatever the filters leave, down to 12rem, so
          both stay on one row whether the sidebar is expanded or not; only
          a genuinely narrow screen wraps the filters below. */}
      <div className="flex flex-wrap items-end gap-3 p-4">
        <div className="flex min-w-48 flex-1">
          <SearchInput
            value={search}
            onChange={handleSearchChange}
            placeholder="Search by reference or number"
            label={`Search ${config.plural} by reference or number`}
          />
        </div>
        <BookingsFilters
          value={filters}
          onChange={handleFiltersChange}
          disabled={searching}
          showStatus={config.lockedStatus === ""}
        />
      </div>

      <Table
        className={cn(
          "mt-4 transition-opacity",
          list.isPlaceholderData && !searching && "opacity-60"
        )}
      >
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className={tableHeadClassName}>Ref</TableHead>
            <TableHead className={tableHeadClassName}>Guest</TableHead>
            <TableHead className={tableHeadClassName}>Room</TableHead>
            <TableHead className={tableHeadClassName}>Check in</TableHead>
            <TableHead className={tableHeadClassName}>Check out</TableHead>
            <TableHead className={tableHeadClassName}>Status</TableHead>
            <TableHead className={tableHeadClassName}>Total cost</TableHead>
            <TableHead className={tableHeadClassName}>Payment</TableHead>
            {showActions ? (
              <TableHead className={cn(tableHeadClassName, "w-24 text-center")}>
                Actions
              </TableHead>
            ) : null}
          </TableRow>
        </TableHeader>
        <TableBody>
          {active.isPending ? (
            <TableSkeletonRows columns={columns} />
          ) : lookupMissed ? (
            <TableMessageRow columns={columns}>
              No {config.noun} with reference &ldquo;{reference}&rdquo;.
            </TableMessageRow>
          ) : active.isError ? (
            <TableMessageRow columns={columns}>
              <TableError
                message={
                  searching
                    ? "We couldn't look up that booking."
                    : `We couldn't load ${config.plural}.`
                }
                onRetry={() => active.refetch()}
              />
            </TableMessageRow>
          ) : rows.length === 0 ? (
            <TableMessageRow columns={columns}>
              {hasActiveFilters(filters)
                ? `No ${config.plural} match the current filters.`
                : config.empty}
            </TableMessageRow>
          ) : (
            pagination.pageItems.map((booking) => (
              <TableRow
                key={booking.booking_id}
                className={cn(
                  "h-14",
                  config.highlightPending &&
                    isPendingBooking(booking) &&
                    actionNeededRowClassName
                )}
                onMouseEnter={() => prefetchBooking(booking.booking_id)}
                onFocus={() => prefetchBooking(booking.booking_id)}
              >
                <TableCell className="px-4 font-mono text-sm font-semibold text-foreground">
                  <div className="flex flex-col">
                    <span>{booking.reference}</span>
                    {booking.group_id && booking.group_reference ? (
                      <Link
                        href={`/bookings/groups/${booking.group_id}`}
                        className="font-sans text-xs font-normal text-brand-azure underline-offset-4 hover:underline"
                      >
                        Group {booking.group_reference}
                      </Link>
                    ) : null}
                  </div>
                </TableCell>
                <TableCell className="px-4">
                  <div className="flex flex-col">
                    <span className="font-semibold text-foreground">
                      {booking.guest_name}
                    </span>
                    {booking.guest_email || booking.guest_phone ? (
                      <span className="text-xs text-muted-foreground">
                        {booking.guest_email || booking.guest_phone}
                      </span>
                    ) : null}
                  </div>
                </TableCell>
                <TableCell className="px-4">
                  {roomNumbers.has(booking.room_id) ? (
                    <>
                      Room {roomNumbers.get(booking.room_id)}
                      {booking.child_room_id &&
                      roomNumbers.has(booking.child_room_id) ? (
                        <span className="block text-xs text-muted-foreground">
                          Child room {roomNumbers.get(booking.child_room_id)}
                        </span>
                      ) : null}
                    </>
                  ) : (
                    "—"
                  )}
                </TableCell>
                <TableCell className="px-4">
                  {formatDate(booking.check_in_date)}
                </TableCell>
                <TableCell className="px-4">
                  {formatDate(booking.check_out_date)}
                </TableCell>
                <TableCell className="px-4">
                  <BookingStatusBadge status={booking.status} />
                </TableCell>
                <TableCell className="px-4 font-mono">
                  {formatAmount(booking.total_amount, booking.currency)}
                </TableCell>
                <TableCell className="px-4">
                  <PaymentStatusBadge status={booking.payment_status} />
                </TableCell>
                {showActions ? (
                  <TableCell className="px-4 text-center">
                    <BookingActionsMenu
                      booking={booking}
                      variant={config.menu}
                    />
                  </TableCell>
                ) : null}
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>

      {active.isSuccess ? (
        <TablePagination
          page={pagination.page}
          pageCount={pagination.pageCount}
          pageSize={pagination.pageSize}
          total={pagination.total}
          onPageChange={setPage}
          itemLabel={config.plural}
        />
      ) : null}
    </div>
  )
}
