import { axiosInstance } from "@/lib/axios"
import { downloadExcel, type ExportFilters } from "@/lib/api/files"
import type {
  ApproveBookingPayload,
  BbList,
  Booking,
  BookingsOccupancyStats,
  BookingGroup,
  BookingGroupSummary,
  BookingQuote,
  BookingQuotePayload,
  CancelBookingPayload,
  CheckInBookingPayload,
  ChildPolicy,
  CreateBookingPayload,
  CreateGroupBookingPayload,
  ExtendBookingPayload,
  ExtendBookingResponse,
  ExtraPersonsPayload,
  ExtraPersonsResponse,
  GroupQuote,
  GroupQuotePayload,
  RejectBookingPayload,
} from "@/lib/types"

export const bookingsQueryKey = ["bookings"] as const
export const bookingsListQueryKey = (filters: BookingListFilters) =>
  ["bookings", "list", filters] as const

export interface BookingListFilters {
  /** Booking status slug; "" means every status. */
  status: string
  /** Inclusive bounds, "yyyy-MM-dd"; "" means unbounded. */
  date_from: string
  date_to: string
}

export const bookingLookupQueryKey = (reference: string) =>
  ["bookings", "lookup", reference] as const
export const bookingQueryKey = (bookingId: string) =>
  ["bookings", bookingId] as const
export const bookingQuoteQueryKey = (payload: BookingQuotePayload | null) =>
  ["bookings", "quote", payload] as const
export const childPolicyQueryKey = ["bookings", "child-policy"] as const

/** GET /bookings/child-policy → configurable child-room pricing policy. */
export async function fetchChildPolicy() {
  const response = await axiosInstance.get<ChildPolicy>(
    "/bookings/child-policy"
  )
  return response.data
}

// Under the bookings prefix so any booking change (create, cancel, check
// out, delete) refreshes the kitchen's list too.
export const bbListQueryKey = (date: string) =>
  ["bookings", "bb-list", date] as const

/** GET /bookings/bb-list?date= → the meal-plan list for a "yyyy-MM-dd" day. */
export async function fetchBbList(date: string) {
  const response = await axiosInstance.get<BbList>("/bookings/bb-list", {
    params: { date },
  })
  return response.data
}

/** GET /bookings/{id} → a single booking. */
export async function fetchBookingDetails(bookingId: string) {
  const response = await axiosInstance.get<Booking>(
    `/bookings/${encodeURIComponent(bookingId)}`
  )
  return response.data
}

/** GET /bookings/lookup/{reference} → the booking with that reference (404 if none). */
export async function lookupBooking(reference: string) {
  const response = await axiosInstance.get<Booking>(
    `/bookings/lookup/${encodeURIComponent(reference)}`
  )
  return response.data
}

/** GET /bookings/list → bookings matching the filters (empty ones are omitted). */
export async function fetchBookings(filters: BookingListFilters) {
  const params = Object.fromEntries(
    Object.entries(filters).filter(([, value]) => value !== "")
  )
  const response = await axiosInstance.get<Booking[]>("/bookings/list", {
    params,
  })
  return response.data
}

/**
 * GET /bookings/export/bookings → the bookings matching the filters as an Excel
 * file (every filter is optional; empty ones are omitted).
 */
export function exportBookings(filters: ExportFilters) {
  return downloadExcel("/bookings/export/bookings", filters, "bookings")
}

export const bookingStatsQueryKey = (range: OccupancyRange) =>
  ["bookings", "stats", range.from_date, range.to_date] as const

export interface OccupancyRange {
  /** Inclusive start, "yyyy-MM-dd". */
  from_date: string
  /** Inclusive end, "yyyy-MM-dd". */
  to_date: string
}

/** GET /bookings/occupancy → room, booking and revenue totals for a range. */
export async function fetchBookingsOccupancy(range: OccupancyRange) {
  const response = await axiosInstance.get<BookingsOccupancyStats>(
    "/bookings/occupancy",
    { params: range }
  )
  return response.data
}

/** POST /bookings/create → creates a booking and returns it. */
export async function createBooking(payload: CreateBookingPayload) {
  const response = await axiosInstance.post<Booking>(
    "/bookings/create",
    payload
  )
  return response.data
}

/** POST /bookings/quote → price breakdown without creating a booking. */
export async function quoteBooking(payload: BookingQuotePayload) {
  const response = await axiosInstance.post<BookingQuote>(
    "/bookings/quote",
    payload
  )
  return response.data
}

export const groupsQueryKey = ["bookings", "groups"] as const
export const groupsListQueryKey = (query: string) =>
  ["bookings", "groups", "list", query] as const
export const groupQueryKey = (groupId: string) =>
  ["bookings", "groups", groupId] as const
export const groupQuoteQueryKey = (payload: GroupQuotePayload | null) =>
  ["bookings", "group-quote", payload] as const

/** GET /bookings/groups/list → company/group bookings, newest first. */
export async function fetchGroupBookings(query = "") {
  const response = await axiosInstance.get<BookingGroupSummary[]>(
    "/bookings/groups/list",
    { params: query.trim() ? { query: query.trim() } : undefined }
  )
  return response.data
}

/** GET /bookings/groups/{id} → a group booking and its linked room bookings. */
export async function fetchGroupBooking(groupId: string) {
  const response = await axiosInstance.get<BookingGroup>(
    `/bookings/groups/${encodeURIComponent(groupId)}`
  )
  return response.data
}

/** POST /bookings/groups/quote → price breakdown for a multi-room group. */
export async function quoteGroupBooking(payload: GroupQuotePayload) {
  const response = await axiosInstance.post<GroupQuote>(
    "/bookings/groups/quote",
    payload
  )
  return response.data
}

/** POST /bookings/groups/create → creates a group booking and linked rooms. */
export async function createGroupBooking(payload: CreateGroupBookingPayload) {
  const response = await axiosInstance.post<BookingGroup>(
    "/bookings/groups/create",
    payload
  )
  return response.data
}

/** PATCH /bookings/{id}/approve → moves a pending request to approved. */
export async function approveBooking(
  bookingId: string,
  payload: ApproveBookingPayload
) {
  const response = await axiosInstance.patch<Booking>(
    `/bookings/${encodeURIComponent(bookingId)}/approve`,
    payload
  )
  return response.data
}

/** PATCH /bookings/{id}/reject → rejects a pending request with a reason. */
export async function rejectBooking(
  bookingId: string,
  payload: RejectBookingPayload
) {
  const response = await axiosInstance.patch<Booking>(
    `/bookings/${encodeURIComponent(bookingId)}/reject`,
    payload
  )
  return response.data
}

/**
 * PATCH /bookings/{id}/extend → moves a checked-in stay's check-out later and
 * returns the extension's charges. With `preview: true` it only quotes the
 * extension and changes nothing; record the payment, then call again with its
 * `payment_id` to apply it.
 */
export async function extendBooking(
  bookingId: string,
  payload: ExtendBookingPayload,
  { preview = false }: { preview?: boolean } = {}
) {
  const response = await axiosInstance.patch<ExtendBookingResponse>(
    `/bookings/${encodeURIComponent(bookingId)}/extend`,
    payload,
    { params: { preview } }
  )
  return response.data
}

/**
 * PATCH /bookings/{id}/extra-persons?preview= → adds adults / children to a
 * checked-in stay and returns the added people's charges. With
 * `preview: true` it only works out the charges and changes nothing; the
 * dialog previews first, then re-sends the same body with `preview: false`
 * to apply it.
 */
export async function addExtraPersons(
  bookingId: string,
  payload: ExtraPersonsPayload,
  { preview = false }: { preview?: boolean } = {}
) {
  const response = await axiosInstance.patch<ExtraPersonsResponse>(
    `/bookings/${encodeURIComponent(bookingId)}/extra-persons`,
    payload,
    { params: { preview } }
  )
  return response.data
}

/** PATCH /bookings/{id}/cancel → cancels the booking and frees the room. */
export async function cancelBooking(
  bookingId: string,
  payload: CancelBookingPayload
) {
  const response = await axiosInstance.patch<Booking>(
    `/bookings/${encodeURIComponent(bookingId)}/cancel`,
    payload
  )
  return response.data
}

/** PATCH /bookings/{id}/checkin → checks the named guest into their room. */
export async function checkInBooking(
  bookingId: string,
  payload: CheckInBookingPayload
) {
  const response = await axiosInstance.patch<Booking>(
    `/bookings/${encodeURIComponent(bookingId)}/checkin`,
    payload
  )
  return response.data
}

/** DELETE /bookings/{id} → permanently removes the booking. */
export async function deleteBooking(bookingId: string) {
  await axiosInstance.delete(`/bookings/${encodeURIComponent(bookingId)}`)
}

/** PATCH /bookings/{id}/checkout → checks the guest out and frees the room. */
export async function checkOutBooking(bookingId: string) {
  const response = await axiosInstance.patch<Booking>(
    `/bookings/${encodeURIComponent(bookingId)}/checkout`
  )
  return response.data
}
