import type { RoleName } from "@/lib/roles"

export interface UserOperator {
  operator_id: string
  user_id: string
  username: string
  full_name: string
  active: boolean
  must_change_pin: boolean
  last_used_at: string | null
  created_at: string
}

export interface AuthUser {
  user_id: string
  username: string
  email: string
  full_name: string
  /** Primary role, kept for display and legacy sorting. */
  role: RoleName
  /** Every role held by the account; access is the union of their permissions. */
  roles: string[]
  /** Effective permission slugs resolved by the backend. */
  permissions: string[]
  active: boolean
  must_change_password: boolean
  last_login_at: string
  /** Failed sign-ins since the last success; the account locks at 5. */
  failed_login_attempts: number
  /** ISO timestamp the lock lifts; null when the account isn't locked. */
  locked_until: string | null
  is_locked: boolean
  /** Named people attached to this shared account. */
  operators?: UserOperator[]
  created_at: string
  updated_at: string
}

export interface Role {
  name: RoleName
  label: string
  description: string | null
  created_at: string
  is_system_default: boolean
  permission_count: number
}

export interface Permission {
  permission_id: string
  module: string
  slug: string
  description: string | null
}

export interface Unit {
  room_id: string
  room_number: string
  room_type: string
  description: string
  max_occupancy: number
  /** Bed Only rate (KES). */
  base_rate: number
  /** Bed & Breakfast rate (KES). */
  bb_rate: number | null
  /** Half Board rate (KES). */
  hb_rate: number | null
  /** Full Board rate (KES). */
  fb_rate: number | null
  /** Bed Only rate (USD). */
  base_rate_usd: number | null
  /** Bed & Breakfast rate (USD). */
  bb_rate_usd: number | null
  /** Half Board rate (USD). */
  hb_rate_usd: number | null
  /** Full Board rate (USD). */
  fb_rate_usd: number | null
  status: string
  /** Listed on the public website. Hidden rooms are still bookable by staff. */
  published: boolean
  amenities: string[]
  photos: string[]
  created_at: string
  updated_at: string
}

/**
 * A short-lived signed link to an uploaded file, as returned by `GET
 * /guests/documents/{file_id}` and `GET /payments/evidence/{file_id}`.
 */
export interface SignedFile {
  /** Presigned storage URL, valid for `expires_in` seconds. */
  url: string
  expires_in: number
  filename: string
}

export interface Guest {
  guest_id: string
  full_name: string
  email: string | null
  phone: string | null
  national_id: string | null
  id_type: string
  nationality: string | null
  total_stays: number
  /** Null when the caller may not see lifetime spend. */
  total_spent: number | null
  blacklisted: boolean
  blacklist_reason: string | null
  blacklist_recommended: boolean
  blacklist_recommendation_reason: string | null
  blacklist_recommended_by: string | null
  blacklist_recommended_at: string | null
  /** True when the API masked phone, email, ID number and date of birth. */
  pii_masked: boolean
  notes: string | null
  created_at: string
  updated_at: string
  id_documents: string[]
}

export interface GuestsStats {
  total_guests: number
  active: number
  blacklisted: number
}

/**
 * `bed_and_breakfast` / `half_board` / `full_board` puts the guest on the
 * breakfast list (and costs extra); `room_only` leaves them off it.
 */
export type MealPlan =
  "room_only" | "bed_and_breakfast" | "half_board" | "full_board"

/** Currency for a booking: KES = resident, USD = non-resident. */
export type BookingCurrency = "KES" | "USD"

/** One booking on the meal-plan list (`GET /bookings/bb-list`). */
export interface BbListBooking {
  booking_id: string
  reference: string
  guest_name: string
  guest_phone: string
  /** `""` when the guest gave none. */
  guest_email: string
  adults: number
  children: number
  check_in_date: string
  check_out_date: string
  nights: number
  room_id: string
  room_number: string
  room_type: string
  meal_plan: MealPlan
  /** Per-person nightly breakfast rate. */
  bb_rate: number
  /** Breakfast charge for the whole stay. */
  bb_total: number
  /** `""` when there are none. */
  special_requests: string
}

/** `GET /bookings/bb-list?date=` → meal-plan guests in-house on `date`. */
export interface BbList {
  date: string
  total_guests: number
  total_adults: number
  total_children: number
  bookings: BbListBooking[]
}

/** Body `POST /bookings/create` expects. Dates are "yyyy-MM-dd". */
export interface CreateBookingPayload {
  room_id: string
  check_in_date: string
  check_out_date: string
  adults: number
  children_under_5: number
  children_6_to_12: number
  child_room_id: string | null
  child_room_children_6_to_12: number
  special_requests: string
  guest_name: string
  guest_email: string
  guest_phone: string
  meal_plan: MealPlan
  /** KES = resident rates, USD = non-resident rates. Default KES. */
  currency: BookingCurrency
}

/** Body `POST /bookings/quote` expects (no guest details, creates nothing). */
export interface BookingQuotePayload {
  room_id: string
  check_in_date: string
  check_out_date: string
  adults: number
  children_under_5: number
  children_6_to_12: number
  child_room_id: string | null
  child_room_children_6_to_12: number
  meal_plan: MealPlan
  currency: BookingCurrency
}

/** One room allocation in a company/group booking. */
export interface GroupRoomInput {
  room_id: string
  adults: number
  children_under_5: number
  children_6_to_12: number
  guest_name?: string
}

/** Body for `POST /bookings/groups/quote` (no company details, creates nothing). */
export interface GroupQuotePayload {
  check_in_date: string
  check_out_date: string
  meal_plan: MealPlan
  currency: BookingCurrency
  rooms: GroupRoomInput[]
}

/** Body for `POST /bookings/groups/create`. */
export interface CreateGroupBookingPayload extends GroupQuotePayload {
  company_name: string
  contact_name: string
  contact_phone: string
  contact_email?: string
  special_requests?: string
}

/** One room's price breakdown inside a group quote. */
export interface GroupRoomQuote extends BookingQuote {
  guest_name?: string
}

/** Response of `POST /bookings/groups/quote`. */
export interface GroupQuote {
  check_in_date: string
  check_out_date: string
  nights: number
  meal_plan: MealPlan | string
  currency: BookingCurrency | string
  room_count: number
  total_adults: number
  total_children: number
  total_guests: number
  rooms: GroupRoomQuote[]
  deposit_percentage: number
  total_amount: number
  deposit_amount: number
  balance_amount: number
}

/** A group/company booking summary row (`GET /bookings/groups/list`). */
export interface BookingGroupSummary {
  group_id: string
  reference: string
  company_name: string
  contact_name: string
  contact_email: string | null
  contact_phone: string
  check_in_date: string
  check_out_date: string
  nights: number
  meal_plan: MealPlan | string
  currency: BookingCurrency | string
  special_requests?: string | null
  total_amount: number
  deposit_amount: number
  paid_amount: number
  balance_amount: number
  payment_status: string
  room_count: number
  created_by?: string | null
  created_at: string
  updated_at?: string
}

/** A group booking with its linked room bookings (`GET /bookings/groups/{id}`). */
export interface BookingGroup extends BookingGroupSummary {
  bookings: Array<Booking & { room_number?: string; room_type?: string; paid_amount?: number }>
}

/** Body for `POST /payments/group/{group_id}`. */
export interface CreateGroupPaymentPayload {
  amount: number
  method: PaymentMethod
  reference?: string
  payment_type: "deposit" | "full_payment"
  notes?: string
}

/** Response of a group payment create/verify/reject action. */
export interface GroupPaymentActionResponse {
  group_payment_id: string
  group_id?: string
  group_ref?: string
  amount?: number
  currency?: string
  method?: string
  reference?: string | null
  payment_type?: string
  notes?: string | null
  status: string
  payments: Payment[]
}

/** Configurable child-room pricing policy from `GET /bookings/child-policy`. */
export interface ChildPolicy {
  child_room_rate_percentage: number
  child_room_max_children: number
}

/** Price breakdown returned by `POST /bookings/quote`. */
export interface BookingQuote {
  room_id: string
  room_number: string
  room_type: string
  max_occupancy: number
  check_in_date: string
  check_out_date: string
  nights: number
  adults: number
  children_under_5: number
  children_6_to_12: number
  children: number
  meal_plan: MealPlan | string
  currency: BookingCurrency | string
  base_rate_per_night: number
  plan_rate_per_night: number
  plan_total: number
  meal_plan_surcharge: number
  children_sharing_total: number
  children_total: number
  extra_adults: number
  extra_adult_rate_per_night: number
  extra_adults_total: number
  extra_charges: number
  child_room_id: string | null
  child_room_number: string | null
  child_room_type: string | null
  child_room_max_children: number
  child_room_children_6_to_12: number
  child_room_rate_percentage: number
  child_room_plan_rate_per_night: number
  child_room_meal_plan_surcharge: number
  child_room_total: number
  total_amount: number
  deposit_percentage: number
  deposit_amount: number
  balance_amount: number
}

/** Body for `PATCH /bookings/{id}/checkin`. */
export interface CheckInBookingPayload {
  /** The guest record being checked in. */
  guest_id: string
  /**
   * Desk override: check in even though no payment is recorded yet. Requires
   * `override_reason`; the backend audits it as `BOOKING_CHECKIN_OVERRIDE`.
   */
  allow_unpaid?: boolean
  override_reason?: string | null
}

/** Body for `PATCH /bookings/{id}/approve`. */
export interface ApproveBookingPayload {
  /** `user_id` of the staff member approving the request. */
  approved_by: string
  deposit_required: boolean
}

/** Body for `PATCH /bookings/{id}/cancel`. */
export interface CancelBookingPayload {
  cancellation_reason: string
  /** `user_id` of the staff member cancelling the booking. */
  cancelled_by: string
}

/** Body for `PATCH /bookings/{id}/extend`. */
export interface ExtendBookingPayload {
  /** The later check-out day, "yyyy-MM-dd". */
  new_check_out_date: string
  /** `user_id` of the staff member extending the stay. */
  extended_by: string
  /**
   * The recorded payment that covers the added nights. Required when the
   * extension is chargeable; take it from `POST /payments/create` first.
   */
  payment_id?: string
}

/** What `PATCH /bookings/{id}/extend` charged for the added nights. */
export interface BookingExtension {
  extra_nights: number
  plan_rate_per_night: number
  meal_plan: MealPlan | string
  main_room_extra_charge?: number
  child_room_extra_charge?: number
  total_extra_charge: number
  /** Whether the guest owes money for the extension. */
  payment_required: boolean
  /** The booking's total after the extension. */
  new_total: number
  booking_ref: string
  /** The booking's currency, "KES" when missing. */
  currency?: string
  /** The recorded payment applied with the extension, if any. */
  payment_id?: string | null
  payment_recorded?: boolean
}

/** Booking fields returned by the stay-changing endpoints (extend, extra people). */
export interface BookingChangeResponse {
  booking_id: string
  reference: string
  room_number: string
  room_type: string
  check_in_date: string
  check_out_date: string
  nights: number
  adults: number
  children: number
  meal_plan: string
  status: string
  payment_status: string
  total_amount: number
}

/** Response of `PATCH /bookings/{id}/extend`: the updated stay plus the extension's charges. */
export interface ExtendBookingResponse extends BookingChangeResponse {
  extension: BookingExtension
}

/** What `PATCH /bookings/{id}/extra-persons` charged for the added people. */
export interface BookingExtraPersons {
  previous_adults: number
  new_adults: number
  previous_children_under_5?: number
  new_children_under_5?: number
  previous_children_6_to_12?: number
  new_children_6_to_12?: number
  children: number
  extra_adults: number
  extra_children_under_5?: number
  extra_children_6_to_12?: number
  extra_children_charge?: number
  /** Flat nightly surcharge per extra person (meal plan included). */
  rate_per_extra_adult: number
  /** Nights the surcharge applies to. */
  nights: number
  room_charge: number
  /** Meal plan surcharge for the added people, 0 when room_only. */
  meal_plan_charge: number
  meal_plan: MealPlan | string
  total_extra_charge: number
  /** Whether the guest owes money for the added people. */
  payment_required: boolean
  /** The booking's total after the change. */
  new_total: number
  booking_ref: string
}

/** Response of `PATCH /bookings/{id}/extra-persons`: the updated stay plus the added people's charges. */
export interface ExtraPersonsResponse extends BookingChangeResponse {
  extra_persons: BookingExtraPersons
}

/** Body for `PATCH /bookings/{id}/extra-persons`. */
export interface ExtraPersonsPayload {
  /** Adults joining the stay, on top of those already booked. */
  add_adults: number
  /** Children 0–5 joining the stay (free when sharing). */
  add_children_under_5: number
  /** Children 6–12 joining the stay (flat extra-person rate). */
  add_children_6_to_12: number
}

/** Body for `PATCH /bookings/{id}/reject`. */
export interface RejectBookingPayload {
  rejection_reason: string
  /** `user_id` of the staff member rejecting the request. */
  rejected_by: string
}

export type BookingStatus =
  | "pending"
  | "approved"
  | "checked_in"
  | "checked_out"
  | "confirmed"
  | "cancelled"
  | "rejected"

/**
 * A booking as returned by `POST /bookings/create`, `GET /bookings/list` and
 * `GET /bookings/lookup/{reference}`. Only `room_id` is included, so the room
 * number is resolved from the units query.
 */
export interface Booking {
  booking_id: string
  /** Human-readable reference shown to guests, e.g. "WCM-26-0001". */
  reference: string
  guest_id: string | null
  room_id: string
  check_in_date: string
  check_out_date: string
  nights: number
  adults: number
  children: number
  children_under_5: number
  children_6_to_12: number
  /** Charges for children: shared 6–12 extra-person charge + child room. */
  children_total: number
  /** Separate child room linked to this booking, and how many 6–12 children. */
  child_room_id?: string | null
  child_room_children_6_to_12?: number
  child_room_total?: number
  child_room_number?: string | null
  child_room_type?: string | null
  /** Company/group booking this room belongs to, if any. */
  group_id?: string | null
  group_reference?: string | null
  group_company_name?: string | null
  /** Room number/type and verified paid amount returned by group detail. */
  room_number?: string
  room_type?: string
  paid_amount?: number
  special_requests: string | null
  status: BookingStatus | string
  payment_status: string
  payment_deadline: string | null
  total_amount: number
  deposit_amount: number
  guest_name: string
  guest_email: string | null
  guest_phone: string | null
  /** Meal plan chosen for this booking. */
  meal_plan?: MealPlan | string
  /** Meal plan surcharge for the whole stay (0 for room_only). */
  bb_total?: number | null
  /** Currency the booking was priced in: KES (resident) or USD (non-resident). */
  currency?: BookingCurrency | string
  approved_by: string | null
  approved_at: string | null
  rejection_reason: string | null
  cancelled_at: string | null
  cancelled_by: string | null
  cancellation_reason: string | null
  check_in_at: string | null
  check_out_at: string | null
  /** Data URI of the booking's QR code image. */
  qr_code: string | null
  created_at: string
  updated_at: string
}

/** `GET /bookings/occupancy` for a date range (both ends "yyyy-MM-dd"). */
export interface BookingsOccupancyStats {
  from_date: string
  to_date: string
  total_rooms: number
  confirmed_bookings: number
  currently_occupied: number
  revenue_kes: number
  occupancy_rate_pct: number
}

/** Bookings and revenue since the start of a week or month ("yyyy-MM-dd"). */
export interface DashboardPeriod {
  from: string
  bookings: number
  /** Null when the caller may not see revenue. */
  revenue: number | null
}

/**
 * `GET /motel/reports/dashboard`: today's front-desk counts plus week and
 * month totals, as of `date`. Only the fields the dashboard renders are
 * typed; the response also carries room counts, housekeeping and
 * maintenance figures, and arrival/departure/task/issue lists.
 */
export interface DashboardReport {
  date: string
  today: {
    arrivals: number
    departures: number
    pending_approvals: number
    /** Null when the caller may not see payment records. */
    pending_payments: number | null
  }
  this_week: DashboardPeriod
  this_month: DashboardPeriod
  details: {
    /** Newest pending bookings; may be capped below `today.pending_approvals`. */
    pending_bookings: Booking[]
  }
}

export interface RoomPhoto {
  url: string
}

export interface UserStats {
  total_users: number
  active_users: number
  inactive_users: number
  by_role: Record<string, number>
  operators_by_role?: Record<string, number>
  total_operators?: number
}

export interface UnitsOccupancyStats {
  total: number
  available: number
  occupied: number
  maintenance: number
  other: number
}

export type PaymentMethod = "mpesa" | "cash"

/**
 * `extension` and `extra_persons` are only recorded from the extend-booking
 * and extra-person dialogs, for what the stay change added; the record
 * form offers the other two.
 */
export type PaymentType =
  "full_payment" | "deposit" | "extension" | "extra_persons"

/** The payment types a stay change (extend / extra people) records. */
export type StayChangePaymentType = Extract<
  PaymentType,
  "extension" | "extra_persons"
>

/**
 * Body `POST /payments/create` expects. `recorded_by` isn't sent: the
 * backend takes it from the access token.
 */
export interface CreatePaymentPayload {
  booking_id: string
  /** The booking's human-readable reference, copied from the chosen booking. */
  booking_ref: string
  amount: number
  /** "KES" or "USD"; the booking's currency. */
  currency?: string
  method: PaymentMethod
  /** Transaction reference from the payment channel, e.g. an M-Pesa code; empty for cash. */
  reference: string
  payment_type: PaymentType
}

/**
 * A payment as returned by `POST /payments/create` and `GET /payments/list`.
 * Everything up to `payment_type` mirrors `CreatePaymentPayload`; the rest
 * is set by the backend (`recorded_by` from the access token, the others as
 * the payment is checked).
 */
export interface Payment {
  payment_id: string
  booking_id: string
  booking_ref: string
  amount: number
  /** "KES", or "USD" for a non-resident booking's payment. */
  currency: string
  method: string
  reference: string
  payment_type: string
  notes: string | null
  /** `user_id` of the staff member who recorded the payment. */
  recorded_by: string | null
  status: string
  /** Proof of payment, set by `POST /payments/{id}/evidence`. */
  evidence_url: string | null
  evidence_filename: string | null
  /** Username of whoever verified the payment, e.g. "alice_finance". */
  verified_by: string | null
  verified_at: string | null
  rejection_reason: string | null
  /** Set on allocations created by a group/company payment. */
  group_id?: string | null
  group_ref?: string | null
  group_payment_id?: string | null
  created_at: string
  updated_at: string | null
}

/**
 * Query params for `POST /payments/complete/{booking_ref}`, which records
 * the balance on a booking whose deposit is already in. `recorded_by` isn't
 * sent: the backend takes it from the access token.
 */
export interface CompletePaymentParams {
  amount: number
  method: PaymentMethod
  /** Transaction reference; left out for cash. */
  reference?: string
}

/**
 * Body for `PATCH /payments/{id}/reject`. The backend records who rejected
 * it from the access token.
 */
export interface RejectPaymentPayload {
  rejection_reason: string
}

/** A count of payments and what they add up to, in the report's currency. */
export interface PaymentTotals {
  count: number
  amount: number
}

/**
 * `GET /payments/stats`. There is no overall amount; the cards add the
 * three statuses up (see `getPaymentsTotalAmount` in `lib/payments.ts`).
 */
export interface PaymentStats {
  period: { from: string | null; to: string | null }
  currency: string
  total_payments: number
  verified: PaymentTotals
  pending: PaymentTotals
  rejected: PaymentTotals
  /** Keyed by method slug, e.g. "mpesa", "cash". */
  by_method: Record<string, PaymentTotals>
}

/** One motel-wide setting from `GET /motel/settings`. Values are strings. */
export interface MotelSetting {
  /** Snake-case identifier, e.g. "bb_cutoff_time". */
  key: string
  /** Always a string; "" when the setting hasn't been filled in. */
  value: string
  description: string
  updated_at: string
}

/** A booking row of `GET /motel/reports/bookings`: the booking plus its charges. */
export interface BookingsReportBooking extends Booking {
  cancellation_fee: number | null
  refund_amount: number | null
  extra_charges: number
  internal_notes: string | null
}

/**
 * `GET /motel/reports/bookings`. `period` and `filters` echo the query
 * (null when not sent); `by_status` / `by_meal_plan` only list the values
 * that occur. Revenue is split by currency: KES from residents, USD from
 * non-residents.
 */
export interface BookingsReport {
  period: { from: string | null; to: string | null }
  filters: {
    status: string | null
    room_type: string | null
    meal_plan: string | null
    currency: string | null
  }
  summary: {
    total: number
    by_status: Record<string, number>
    by_meal_plan: Record<string, number>
    /** Bookings on bed & breakfast, half board or full board. */
    breakfast_bookings: number
    resident_bookings: number
    non_resident_bookings: number
    total_guests: number
    total_children_6_to_12: number
    total_children_under_5: number
    total_nights: number
    total_revenue_kes: number
    total_revenue_usd: number
    total_children_charges: number
    /** Room bookings that belong to a company/group booking. */
    group_bookings: number
    /** Distinct company/group bookings represented in this report. */
    groups: number
  }
  bookings: BookingsReportBooking[]
}

/**
 * `GET /motel/reports/revenue`. `period` echoes the query (null when not
 * sent). Revenue is split by currency, but only the expected figure has a
 * USD side; everything else (collections, payment methods, cancellation
 * fees) is KES. `balance_outstanding_kes` is expected less collected, so it
 * goes negative when more was collected than expected (e.g. extra charges
 * on top of the booked totals).
 */
export interface RevenueReport {
  period: { from: string | null; to: string | null }
  bookings: {
    total: number
    /** Bookings by residents, priced in KES. */
    resident_kes: number
    /** Bookings by non-residents, priced in USD. */
    non_resident_usd: number
    fully_paid: number
    deposit_only: number
    unpaid: number
  }
  revenue: {
    total_expected_kes: number
    total_expected_usd: number
    total_collected_kes: number
    balance_outstanding_kes: number
    meal_plan_revenue_kes: number
    /** The 50% charge for children aged 6–12. */
    children_charges_kes: number
    extra_charges_kes: number
  }
  payment_methods: {
    mpesa: number
    cash: number
    total: number
  }
  cancellations: {
    total_cancelled: number
    fees_collected: number
    refunds_issued: number
  }
}

/** A payment row of `GET /motel/reports/payments`; `reference` may be null here. */
export interface PaymentsReportPayment extends Omit<Payment, "reference"> {
  reference: string | null
}

/** A count of payments and what they add up to. */
export interface PaymentTally {
  count: number
  amount: number
}

/**
 * `GET /motel/reports/payments`. `by_method` covers every status and only
 * names M-Pesa and cash, so other methods (e.g. a bank transfer) are the gap
 * between it and `summary.total_amount`.
 */
export interface PaymentsReport {
  period: { from: string | null; to: string | null }
  currency: string
  summary: {
    total_payments: number
    total_amount: number
    verified: PaymentTally
    pending: PaymentTally
    rejected: PaymentTally
    /** Group payment allocations: one company payment split over rooms. */
    group_payments?: {
      batches: number
      allocations: number
      amount: number
    }
  }
  by_method: {
    mpesa: PaymentTally
    cash: PaymentTally
  }
  payments: PaymentsReportPayment[]
}

/**
 * `GET /motel/reports/guests`. `total_guests`, `blacklisted` and the
 * blacklisted list cover every guest; the new / returning figures and the
 * lists beside them are for the period.
 */
export interface GuestsReport {
  period: { from: string | null; to: string | null }
  summary: {
    total_guests: number
    new_guests_in_period: number
    blacklisted: number
    returning_guests: number
    total_revenue_from_guests: number
  }
  top_returning_guests: Guest[]
  blacklisted_guests: Guest[]
  new_guests: Guest[]
}

/**
 * `GET /motel/reports/cancellations`. Rows are bookings in the bookings
 * report shape; `cancelled_by` is null when the system auto-cancelled one.
 */
export interface CancellationsReport {
  period: { from: string | null; to: string | null }
  currency: string
  summary: {
    total_cancellations: number
    system_auto_cancelled: number
    staff_cancelled: number
    paid_at_cancellation: number
    unpaid_at_cancellation: number
    cancellation_fees_collected: number
    refunds_issued: number
    /** Booked value of cancellations that had not been paid. */
    revenue_lost_unpaid: number
  }
  cancellations: BookingsReportBooking[]
}

/**
 * `GET /motel/reports/meal-plan-report`. `period` and `filters` echo the
 * query (null when not sent). `by_plan` / `revenue_by_plan` only list the
 * plans that occur; `revenue_by_plan` is the meal revenue on top of the
 * room, so Bed Only is always 0 there. Booking value is split by currency.
 */
export interface MealPlanReport {
  period: { from: string | null; to: string | null }
  filters: {
    meal_plan: string | null
    status: string | null
    currency: string | null
  }
  summary: {
    total_bookings: number
    total_meal_plan_revenue: number
    /** Meal revenue per booking on a meal plan (Bed Only excluded). */
    avg_meal_revenue_per_booking: number
    by_plan: Record<string, number>
    revenue_by_plan: Record<string, number>
    total_guests: number
    total_revenue_kes: number
    total_revenue_usd: number
  }
}

/**
 * One row of an audit log. `user_id` / `username` / `role` describe who
 * acted and may be null (e.g. a failed sign-in for an unknown username);
 * `entity_*` is what the action touched. `details` is free-form.
 */
export interface AuditLogEntry {
  id: number
  timestamp: string
  user_id: string | null
  username: string | null
  role: string | null
  ip_address: string | null
  action: string
  entity_type: string | null
  entity_id: string | null
  details: unknown
  service: string
}

/** A page of an audit log, paginated by the backend with `limit` / `offset`. */
export interface AuditLogPage {
  total: number
  limit: number
  offset: number
  entries: AuditLogEntry[]
}

/**
 * `GET /motel/reports/audit`: one page of a service's audit log. `details`
 * on these entries is a JSON-encoded string (see `parseAuditDetails`).
 */
export interface ServicesAuditLog {
  period: { from: string | null; to: string | null }
  filters: {
    username: string | null
    action: string | null
    entity_type: string | null
    entity_id: string | null
    service: string | null
  }
  summary: { total_entries: number }
  top_users: { username: string; action_count: number }[]
  top_actions: { action: string; count: number }[]
  pagination: { limit: number; offset: number; total: number }
  entries: AuditLogEntry[]
}

/** Housekeeping task states shown in the cleaning queue. */
export type HousekeepingTaskStatus =
  "pending" | "in_progress" | "completed" | "skipped"

export type HousekeepingPriority = "low" | "normal" | "high" | "urgent"

/** A cleaning / turnover task created on checkout or by the front desk. */
export interface HousekeepingTask {
  task_id: string
  room_id: string
  room_number: string
  task_type: string
  status: HousekeepingTaskStatus
  priority: HousekeepingPriority
  /** motel.staff id when the task is assigned; null when unassigned. */
  assigned_to: string | null
  notes: string | null
  started_at: string | null
  completed_at: string | null
  created_by: string | null
  created_at: string
  updated_at: string
  photos: string[]
  /** File ids matching `photos`, in the same order. */
  photo_ids: string[]
}

export interface HousekeepingStats {
  total: number
  pending: number
  in_progress: number
  completed: number
  completion_rate: number
}
