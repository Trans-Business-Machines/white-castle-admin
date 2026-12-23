import { format, isAfter, isBefore, parseISO, startOfToday } from "date-fns"
import { z } from "zod"
import type {
  BookingCurrency,
  BookingQuotePayload,
  CancelBookingPayload,
  CreateBookingPayload,
  CreateGroupBookingPayload,
  ExtendBookingPayload,
  ExtraPersonsPayload,
  GroupQuotePayload,
  Guest,
  MealPlan,
  RejectBookingPayload,
} from "@/lib/types"

/** Upper bound for the adults / children counters. */
export const MAX_OCCUPANTS = 20

const dateField = (emptyMessage: string) =>
  z
    .date()
    .nullable()
    .refine((value) => Boolean(value), emptyMessage)

function toIsoDate(date: Date | null) {
  // The schema rejects null before submit; this only guards the types.
  if (!date) throw new Error("A date is required.")
  return format(date, "yyyy-MM-dd")
}

/** New bookings are room only unless staff pick a meal plan. */
export const DEFAULT_MEAL_PLAN: MealPlan = "room_only"

export const MEAL_PLANS = [
  { value: "room_only", label: "Bed Only" },
  { value: "bed_and_breakfast", label: "Bed & Breakfast" },
  { value: "half_board", label: "Half Board" },
  { value: "full_board", label: "Full Board" },
] as const satisfies readonly { value: MealPlan; label: string }[]

export const CURRENCIES = [
  { value: "KES", label: "Resident (KES)" },
  { value: "USD", label: "Non-resident (USD)" },
] as const satisfies readonly { value: BookingCurrency; label: string }[]

export const DEFAULT_CURRENCY: BookingCurrency = "KES"

const mealPlanValues = MEAL_PLANS.map((plan) => plan.value) as [
  MealPlan,
  ...MealPlan[],
]

const currencyValues = CURRENCIES.map((c) => c.value) as [
  BookingCurrency,
  ...BookingCurrency[],
]

const occupantCount = (label: string, min: number, minMessage: string) =>
  z
    .number({ error: `Enter the number of ${label}.` })
    .int("Use a whole number.")
    .min(min, minMessage)
    .max(MAX_OCCUPANTS, `Keep ${label} at ${MAX_OCCUPANTS} or fewer.`)

export const createBookingSchema = z
  .object({
    guest_id: z.string().min(1, "Choose a guest."),
    room_id: z.string().min(1, "Choose a room."),
    check_in_date: dateField("Pick a check-in date.").refine(
      (value) => value === null || !isBefore(value, startOfToday()),
      "Check-in can't be in the past."
    ),
    check_out_date: dateField("Pick a check-out date."),
    adults: occupantCount("adults", 1, "At least one adult must stay."),
    children_under_5: occupantCount(
      "children under 5",
      0,
      "Can't be negative."
    ),
    children_6_to_12: occupantCount(
      "children aged 6–12",
      0,
      "Can't be negative."
    ),
    child_room_id: z.string(),
    child_room_children_6_to_12: occupantCount(
      "children in the separate child room",
      0,
      "Can't be negative."
    ),
    meal_plan: z.enum(mealPlanValues, { error: "Choose a meal plan." }),
    currency: z.enum(currencyValues, { error: "Choose a currency." }),
    special_requests: z
      .string()
      .trim()
      .max(1000, "Keep special requests under 1000 characters."),
  })
  .refine(
    (values) =>
      !values.check_in_date ||
      !values.check_out_date ||
      isAfter(values.check_out_date, values.check_in_date),
    {
      message: "Check-out must be after check-in.",
      path: ["check_out_date"],
    }
  )
  .superRefine((values, ctx) => {
    if (values.child_room_id && values.child_room_children_6_to_12 < 1) {
      ctx.addIssue({
        code: "custom",
        message: "Enter the number of children aged 6–12 in the separate room.",
        path: ["child_room_children_6_to_12"],
      })
    }
    if (values.child_room_id && values.child_room_id === values.room_id) {
      ctx.addIssue({
        code: "custom",
        message: "Choose a different room for the children.",
        path: ["child_room_id"],
      })
    }
  })

export type CreateBookingValues = z.infer<typeof createBookingSchema>

/**
 * Shapes the form into the body `POST /bookings/create` expects. The form
 * stores the chosen guest's id; the body takes their contact details, so
 * they're copied from the guest record here.
 */
export function toCreateBookingPayload(
  values: CreateBookingValues,
  guest: Guest
): CreateBookingPayload {
  return {
    room_id: values.room_id,
    check_in_date: toIsoDate(values.check_in_date),
    check_out_date: toIsoDate(values.check_out_date),
    adults: values.adults,
    children_under_5: values.children_under_5,
    children_6_to_12: values.children_6_to_12,
    child_room_id: values.child_room_id || null,
    child_room_children_6_to_12: values.child_room_id
      ? values.child_room_children_6_to_12
      : 0,
    special_requests: values.special_requests.trim(),
    guest_name: guest.full_name,
    guest_email: guest.email ?? "",
    guest_phone: guest.phone ?? "",
    meal_plan: values.meal_plan,
    currency: values.currency,
  }
}

/**
 * The price-preview subset of the form, or null until the room, dates and
 * counts are valid enough to quote.
 */
export function toBookingQuotePayload(
  values: CreateBookingValues
): BookingQuotePayload | null {
  if (
    !values.room_id ||
    !values.check_in_date ||
    !values.check_out_date ||
    !isAfter(values.check_out_date, values.check_in_date)
  ) {
    return null
  }
  if (
    ![
      values.adults,
      values.children_under_5,
      values.children_6_to_12,
      values.child_room_children_6_to_12,
    ].every(Number.isInteger) ||
    values.adults < 1 ||
    values.children_under_5 < 0 ||
    values.children_6_to_12 < 0 ||
    values.child_room_children_6_to_12 < 0
  ) {
    return null
  }
  if (values.child_room_id === values.room_id) return null
  return {
    room_id: values.room_id,
    check_in_date: toIsoDate(values.check_in_date),
    check_out_date: toIsoDate(values.check_out_date),
    adults: values.adults,
    children_under_5: values.children_under_5,
    children_6_to_12: values.children_6_to_12,
    child_room_id: values.child_room_id || null,
    child_room_children_6_to_12: values.child_room_id
      ? values.child_room_children_6_to_12
      : 0,
    meal_plan: values.meal_plan,
    currency: values.currency,
  }
}

const groupRoomSchema = z.object({
  room_id: z.string().min(1, "Choose a room."),
  adults: occupantCount("adults", 1, "At least one adult must stay."),
  children_under_5: occupantCount(
    "children under 5",
    0,
    "Can't be negative."
  ),
  children_6_to_12: occupantCount(
    "children aged 6–12",
    0,
    "Can't be negative."
  ),
  guest_name: z
    .string()
    .trim()
    .max(255, "Keep the room guest name under 255 characters."),
})

export const createGroupBookingSchema = z
  .object({
    company_name: z
      .string()
      .trim()
      .min(2, "Enter the company or group name.")
      .max(255, "Keep the company name under 255 characters."),
    contact_name: z
      .string()
      .trim()
      .min(2, "Enter the contact person.")
      .max(255, "Keep the contact name under 255 characters."),
    contact_phone: z
      .string()
      .trim()
      .min(7, "Enter the contact phone number.")
      .max(30, "Keep the phone number under 30 characters."),
    contact_email: z
      .string()
      .trim()
      .max(255, "Keep the email under 255 characters.")
      .refine(
        (value) => !value || /^\S+@\S+\.\S+$/.test(value),
        "Enter a valid email address."
      ),
    check_in_date: dateField("Pick a check-in date.").refine(
      (value) => value === null || !isBefore(value, startOfToday()),
      "Check-in can't be in the past."
    ),
    check_out_date: dateField("Pick a check-out date."),
    meal_plan: z.enum(mealPlanValues, { error: "Choose a meal plan." }),
    currency: z.enum(currencyValues, { error: "Choose a currency." }),
    special_requests: z
      .string()
      .trim()
      .max(1000, "Keep special requests under 1000 characters."),
    rooms: z
      .array(groupRoomSchema)
      .min(1, "Choose at least one room for the group.")
      .max(200, "A group booking can include at most 200 rooms."),
  })
  .refine(
    (values) =>
      !values.check_in_date ||
      !values.check_out_date ||
      isAfter(values.check_out_date, values.check_in_date),
    {
      message: "Check-out must be after check-in.",
      path: ["check_out_date"],
    }
  )
  .superRefine((values, ctx) => {
    const seen = new Set<string>()
    values.rooms.forEach((room, index) => {
      if (seen.has(room.room_id)) {
        ctx.addIssue({
          code: "custom",
          message: "Each room can only be selected once.",
          path: ["rooms", index, "room_id"],
        })
      }
      seen.add(room.room_id)
    })
  })

export type CreateGroupBookingValues = z.infer<typeof createGroupBookingSchema>

export const emptyGroupBookingValues: CreateGroupBookingValues = {
  company_name: "",
  contact_name: "",
  contact_phone: "",
  contact_email: "",
  check_in_date: null,
  check_out_date: null,
  meal_plan: DEFAULT_MEAL_PLAN,
  currency: DEFAULT_CURRENCY,
  special_requests: "",
  rooms: [],
}

export function toGroupQuotePayload(
  values: CreateGroupBookingValues
): GroupQuotePayload | null {
  if (
    !values.check_in_date ||
    !values.check_out_date ||
    !isAfter(values.check_out_date, values.check_in_date) ||
    values.rooms.length === 0
  ) {
    return null
  }
  if (
    values.rooms.some(
      (room) =>
        ![
          room.adults,
          room.children_under_5,
          room.children_6_to_12,
        ].every(Number.isInteger) ||
        room.adults < 1 ||
        room.children_under_5 < 0 ||
        room.children_6_to_12 < 0
    )
  ) {
    return null
  }
  const ids = values.rooms.map((room) => room.room_id)
  if (new Set(ids).size !== ids.length) return null
  return {
    check_in_date: toIsoDate(values.check_in_date),
    check_out_date: toIsoDate(values.check_out_date),
    meal_plan: values.meal_plan,
    currency: values.currency,
    rooms: values.rooms.map((room) => ({
      room_id: room.room_id,
      adults: room.adults,
      children_under_5: room.children_under_5,
      children_6_to_12: room.children_6_to_12,
      guest_name: room.guest_name.trim() || undefined,
    })),
  }
}

export function toCreateGroupBookingPayload(
  values: CreateGroupBookingValues
): CreateGroupBookingPayload {
  const quote = toGroupQuotePayload(values)
  if (!quote) throw new Error("A valid group booking is required.")
  return {
    ...quote,
    company_name: values.company_name.trim(),
    contact_name: values.contact_name.trim(),
    contact_phone: values.contact_phone.trim(),
    contact_email: values.contact_email.trim() || undefined,
    special_requests: values.special_requests.trim() || undefined,
  }
}

/**
 * Rejecting and cancelling both ask for one free-text reason; only the
 * field names in the body they post differ.
 */
export const bookingReasonSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(5, "Give a reason of at least 5 characters.")
    .max(500, "Keep the reason under 500 characters."),
})

export type BookingReasonValues = z.infer<typeof bookingReasonSchema>

/**
 * Shapes the reason form into the body `PATCH /bookings/{id}/reject`
 * expects. `rejectedBy` is the signed-in staff member's `user_id`.
 */
export function toRejectBookingPayload(
  values: BookingReasonValues,
  rejectedBy: string
): RejectBookingPayload {
  return {
    rejection_reason: values.reason.trim(),
    rejected_by: rejectedBy,
  }
}

/**
 * Shapes the reason form into the body `PATCH /bookings/{id}/cancel`
 * expects. `cancelledBy` is the signed-in staff member's `user_id`.
 */
export function toCancelBookingPayload(
  values: BookingReasonValues,
  cancelledBy: string
): CancelBookingPayload {
  return {
    cancellation_reason: values.reason.trim(),
    cancelled_by: cancelledBy,
  }
}

/**
 * Extending a stay asks for the new check-out day, which has to fall after
 * the current one (`"yyyy-MM-dd"`, straight off the booking).
 */
export function makeExtendBookingSchema(currentCheckOut: string) {
  const current = parseISO(currentCheckOut)
  return z.object({
    new_check_out_date: dateField("Pick the new check-out date.").refine(
      (value) => value === null || isAfter(value, current),
      "The new check-out must be after the current one."
    ),
  })
}

export type ExtendBookingValues = z.infer<
  ReturnType<typeof makeExtendBookingSchema>
>

/**
 * Shapes the form into the body `PATCH /bookings/{id}/extend` expects.
 * `extendedBy` is the signed-in staff member's `user_id`.
 */
export function toExtendBookingPayload(
  values: ExtendBookingValues,
  extendedBy: string
): ExtendBookingPayload {
  return {
    new_check_out_date: toIsoDate(values.new_check_out_date),
    extended_by: extendedBy,
  }
}

const extraCount = (label: string) =>
  z
    .number({ error: `Enter the number of extra ${label}.` })
    .int("Use a whole number.")
    .min(0, "Can't be negative.")
    .max(MAX_OCCUPANTS, `Keep it at ${MAX_OCCUPANTS} or fewer.`)

function countExtraChildren(values: {
  children_under_5: number
  children_6_to_12: number
}) {
  return values.children_under_5 + values.children_6_to_12
}

/**
 * Extra people joining a checked-in stay; at least one of them. Children
 * are sent by age group so 0–5 can stay free while 6–12 pay the flat rate.
 */
export const extraPersonsSchema = z
  .object({
    adults: extraCount("adults"),
    children_under_5: extraCount("children aged 0–5"),
    children_6_to_12: extraCount("children aged 6–12"),
  })
  .refine((values) => values.adults + countExtraChildren(values) > 0, {
    message: "Add at least one extra adult or child.",
    path: ["adults"],
  })

export type ExtraPersonsValues = z.infer<typeof extraPersonsSchema>

/** Shapes the form into the body `PATCH /bookings/{id}/extra-persons` expects. */
export function toExtraPersonsPayload(
  values: ExtraPersonsValues
): ExtraPersonsPayload {
  return {
    add_adults: values.adults,
    add_children_under_5: values.children_under_5,
    add_children_6_to_12: values.children_6_to_12,
  }
}
