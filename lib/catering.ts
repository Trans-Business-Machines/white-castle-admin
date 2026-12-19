import { format } from "date-fns"
import { MEAL_PLANS } from "@/lib/schemas/bookings"
import type { BbListBooking, MealPlan } from "@/lib/types"

/** The `date` query param `GET /bookings/bb-list` expects: "yyyy-MM-dd". */
export function toBbListDate(date: Date) {
  return format(date, "yyyy-MM-dd")
}

/** Case-insensitive match on the guest's name, the reference or the room number. */
export function matchesBbSearch(booking: BbListBooking, term: string) {
  const needle = term.trim().toLowerCase()
  if (!needle) return true
  return [booking.guest_name, booking.reference, booking.room_number].some(
    (value) => value?.toLowerCase().includes(needle)
  )
}

/** "2 adults, 1 child" (children left out when there are none). */
export function formatPartySize(adults: number, children: number) {
  const parts = [`${adults} ${adults === 1 ? "adult" : "adults"}`]
  if (children > 0) {
    parts.push(`${children} ${children === 1 ? "child" : "children"}`)
  }
  return parts.join(", ")
}

/** Meal services the kitchen prepares, plus the unfiltered list. */
export type MealService = "all" | "breakfast" | "lunch" | "dinner"

export const MEAL_SERVICE_OPTIONS: ReadonlyArray<{
  value: MealService
  label: string
}> = [
  { value: "all", label: "All meals" },
  { value: "breakfast", label: "Breakfast" },
  { value: "lunch", label: "Lunch" },
  { value: "dinner", label: "Dinner" },
]

/** Which meal plans include each meal service. */
const MEAL_SERVICE_PLANS: Record<MealService, readonly MealPlan[] | null> = {
  all: null,
  breakfast: ["bed_and_breakfast", "half_board", "full_board"],
  lunch: ["full_board"],
  dinner: ["half_board", "full_board"],
}

/** Whether a booking's meal plan includes the selected meal service. */
export function bookingServesMeal(
  booking: Pick<BbListBooking, "meal_plan">,
  meal: MealService
) {
  const plans = MEAL_SERVICE_PLANS[meal]
  return plans === null || plans.includes(booking.meal_plan)
}

export function filterBookingsForMeal(
  bookings: readonly BbListBooking[],
  meal: MealService
) {
  return bookings.filter((booking) => bookingServesMeal(booking, meal))
}

/** Total adults and children to serve for one meal service. */
export function countMealGuests(
  bookings: readonly BbListBooking[],
  meal: MealService
) {
  return filterBookingsForMeal(bookings, meal).reduce(
    (total, booking) => total + booking.adults + booking.children,
    0
  )
}

/** Meal plans that include at least one meal (the ones on the catering list). */
export const CATERING_PLAN_OPTIONS = MEAL_PLANS.filter(
  (plan) => plan.value !== "room_only"
)
