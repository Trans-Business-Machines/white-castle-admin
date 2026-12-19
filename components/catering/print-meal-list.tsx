"use client"

import {
  MEAL_SERVICE_OPTIONS,
  bookingServesMeal,
  countMealGuests,
  formatPartySize,
  matchesBbSearch,
  type MealService,
} from "@/lib/catering"
import { getMealPlanLabel } from "@/lib/bookings"
import { formatDate } from "@/lib/format"
import type { BbListBooking } from "@/lib/types"

interface PrintMealListProps {
  date: string
  meal: MealService
  mealPlan: string
  search: string
  bookings: BbListBooking[]
  isPending: boolean
  isError: boolean
}

/**
 * Print-only kitchen sheet for the Catering page. Mirrors the active meal,
 * meal-plan and search filters, but prints every matching booking rather
 * than just the paginated table page.
 */
export function PrintMealList({
  date,
  meal,
  mealPlan,
  search,
  bookings,
  isPending,
  isError,
}: PrintMealListProps) {
  const mealLabel =
    meal === "all"
      ? null
      : (MEAL_SERVICE_OPTIONS.find((option) => option.value === meal)?.label ??
        null)
  const planLabel = mealPlan === "all" ? null : getMealPlanLabel(mealPlan)
  const filterLabel =
    [mealLabel, planLabel].filter(Boolean).join(" · ") ||
    "All meals · All meal plans"

  const rows = bookings.filter(
    (booking) =>
      bookingServesMeal(booking, meal) &&
      (mealPlan === "all" || booking.meal_plan === mealPlan) &&
      matchesBbSearch(booking, search)
  )
  const totalGuests = rows.reduce(
    (total, booking) => total + booking.adults + booking.children,
    0
  )

  const dayTotals = [
    { label: "Breakfast", value: countMealGuests(bookings, "breakfast") },
    { label: "Lunch", value: countMealGuests(bookings, "lunch") },
    { label: "Dinner", value: countMealGuests(bookings, "dinner") },
    { label: "Rooms", value: bookings.length },
  ]

  return (
    <article className="hidden bg-white text-slate-900 print:block">
      <header className="flex items-start justify-between gap-6 border-b-2 border-slate-800 pb-3">
        <div>
          <p className="font-heading text-[11px] font-bold tracking-[0.18em] text-slate-600 uppercase">
            White Castle Motel
          </p>
          <h1 className="mt-1 font-heading text-2xl font-bold">
            Catering Meal List
          </h1>
        </div>
        <div className="text-right">
          <p className="font-heading text-base font-bold">
            {formatDate(date, "EEEE, d MMMM yyyy")}
          </p>
          <p className="mt-1 text-[11px] text-slate-600">
            Filter: {filterLabel}
            {search.trim() ? ` · Search: “${search.trim()}”` : ""}
          </p>
        </div>
      </header>

      <div className="mt-4 grid grid-cols-4 gap-2">
        {dayTotals.map((total) => (
          <div
            key={total.label}
            className="rounded-lg border border-slate-300 px-3 py-2"
          >
            <p className="text-[10px] font-bold tracking-wide text-slate-600 uppercase">
              {total.label}
            </p>
            <p className="mt-1 text-xl font-bold tabular-nums">{total.value}</p>
          </div>
        ))}
      </div>
      <p className="mt-1 text-[10px] text-slate-500">
        Day totals across all meal-plan bookings.
      </p>

      {isPending ? (
        <p className="mt-6 rounded border border-dashed border-slate-300 px-4 py-8 text-center text-sm text-slate-600">
          Loading meal list…
        </p>
      ) : isError ? (
        <p className="mt-6 rounded border border-dashed border-slate-300 px-4 py-8 text-center text-sm text-slate-600">
          The meal list could not be loaded.
        </p>
      ) : rows.length === 0 ? (
        <p className="mt-6 rounded border border-dashed border-slate-300 px-4 py-8 text-center text-sm text-slate-600">
          No guests match this meal list for {formatDate(date)}.
        </p>
      ) : (
        <>
          <p className="mt-4 text-[11px] font-semibold text-slate-700">
            {rows.length} booking{rows.length === 1 ? "" : "s"} · {totalGuests}{" "}
            guest{totalGuests === 1 ? "" : "s"} on this sheet
          </p>
          <table className="mt-2 w-full border-collapse text-left text-[11px] leading-snug">
            <thead>
              <tr className="border-y border-slate-400 bg-slate-100 text-[10px] font-bold tracking-wide text-slate-700 uppercase">
                <th className="w-[7%] px-2 py-2">Room</th>
                <th className="w-[20%] px-2 py-2">Guest</th>
                <th className="w-[11%] px-2 py-2">Booking</th>
                <th className="w-[13%] px-2 py-2">Party</th>
                <th className="w-[14%] px-2 py-2">Meal plan</th>
                <th className="w-[15%] px-2 py-2">Stay</th>
                <th className="px-2 py-2">Special requests</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((booking) => (
                <tr
                  key={booking.booking_id}
                  className="break-inside-avoid border-b border-slate-200 align-top"
                >
                  <td className="px-2 py-1.5 font-semibold">
                    {booking.room_number}
                  </td>
                  <td className="px-2 py-1.5">
                    <span className="font-semibold">{booking.guest_name}</span>
                    {booking.guest_phone ? (
                      <span className="block text-[10px] text-slate-500">
                        {booking.guest_phone}
                      </span>
                    ) : null}
                  </td>
                  <td className="px-2 py-1.5 font-mono text-[10px]">
                    {booking.reference}
                  </td>
                  <td className="px-2 py-1.5">
                    {formatPartySize(booking.adults, booking.children)}
                  </td>
                  <td className="px-2 py-1.5">
                    {getMealPlanLabel(booking.meal_plan)}
                  </td>
                  <td className="px-2 py-1.5">
                    {formatDate(booking.check_in_date, "d MMM")} –{" "}
                    {formatDate(booking.check_out_date, "d MMM yyyy")}
                    <span className="block text-[10px] text-slate-500">
                      {booking.nights} night{booking.nights === 1 ? "" : "s"}
                    </span>
                  </td>
                  <td className="px-2 py-1.5 break-words whitespace-pre-wrap">
                    {booking.special_requests || "—"}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t border-slate-400 bg-slate-50 font-semibold">
                <td colSpan={3} className="px-2 py-2">
                  Total on this sheet
                </td>
                <td className="px-2 py-2">{totalGuests} guests</td>
                <td colSpan={3} className="px-2 py-2">
                  {rows.length} booking{rows.length === 1 ? "" : "s"}
                </td>
              </tr>
            </tfoot>
          </table>
        </>
      )}

      <footer className="mt-4 border-t border-slate-300 pt-2 text-[10px] text-slate-500">
        White Castle Motel · Eldoret, Kenya · Catering meal list
      </footer>
    </article>
  )
}
