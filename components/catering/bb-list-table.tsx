"use client"

import { useMemo, useState } from "react"
import { cn } from "cn"
import { TablePagination } from "@/components/table-pagination"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  TableError,
  TableMessageRow,
  TableSkeletonRows,
  tableHeadClassName,
} from "@/components/users/table-state"
import { SearchInput } from "@/components/users/table-toolbar"
import { useBbList } from "@/hooks/use-bb-list"
import { usePagination } from "@/hooks/use-pagination"
import {
  CATERING_PLAN_OPTIONS,
  MEAL_SERVICE_OPTIONS,
  bookingServesMeal,
  formatPartySize,
  matchesBbSearch,
  type MealService,
} from "@/lib/catering"
import { formatCurrency, formatDate } from "@/lib/format"
import { getMealPlanLabel } from "@/lib/bookings"
import { getRoomTypeLabel } from "@/lib/units"

const COLUMNS = 7

/**
 * Meal-plan bookings for `date`, filtered by meal service and meal plan,
 * searchable by guest, reference or room, and paged client-side (the
 * endpoint returns the whole day at once).
 */
export function BbListTable({
  date,
  meal,
  mealPlan,
  onMealPlanChange,
  search,
  onSearchChange,
}: {
  date: string
  meal: MealService
  mealPlan: string
  onMealPlanChange: (value: string) => void
  search: string
  onSearchChange: (value: string) => void
}) {
  const list = useBbList(date)

  const rows = useMemo(
    () =>
      (list.data?.bookings ?? []).filter(
        (booking) =>
          bookingServesMeal(booking, meal) &&
          (mealPlan === "all" || booking.meal_plan === mealPlan) &&
          matchesBbSearch(booking, search)
      ),
    [list.data, meal, mealPlan, search]
  )
  const pagination = usePagination(rows)
  const { setPage } = pagination

  // A new date, meal or plan returns to page 1 (the date lives in the
  // parent, so this is the render-time equivalent of a change handler).
  const filterKey = `${date}|${meal}|${mealPlan}`
  const [pagedKey, setPagedKey] = useState(filterKey)
  if (pagedKey !== filterKey) {
    setPagedKey(filterKey)
    setPage(1)
  }

  function handleSearchChange(value: string) {
    onSearchChange(value)
    setPage(1)
  }

  function handleMealPlanChange(value: string) {
    onMealPlanChange(value)
    setPage(1)
  }

  const mealLabel =
    meal === "all"
      ? null
      : (MEAL_SERVICE_OPTIONS.find(
          (option) => option.value === meal
        )?.label.toLowerCase() ?? null)
  const planLabel = mealPlan === "all" ? null : getMealPlanLabel(mealPlan)
  const filterPhrase = [planLabel, mealLabel].filter(Boolean).join(", ")

  const emptyMessage = search.trim()
    ? `No guests match "${search.trim()}"${filterPhrase ? ` (${filterPhrase})` : ""}.`
    : mealPlan !== "all" && meal !== "all"
      ? `No ${getMealPlanLabel(mealPlan)} guests are on the ${mealLabel} list for ${formatDate(date)}.`
      : mealPlan !== "all"
        ? `No ${getMealPlanLabel(mealPlan)} guests are on the meal list for ${formatDate(date)}.`
        : meal !== "all"
          ? `No guests are on the ${mealLabel} list for ${formatDate(date)}.`
          : `No guests are on a meal plan for ${formatDate(date)}.`

  return (
    <div className="overflow-hidden rounded-xl bg-card shadow-sm ring-1 ring-foreground/10">
      <div className="flex flex-wrap items-center gap-3 border-b border-border/60 p-4">
        <div className="flex min-w-0 flex-1 basis-full sm:basis-0">
          <SearchInput
            value={search}
            onChange={handleSearchChange}
            placeholder="Search guest, reference or room"
            label="Search the meal list"
          />
        </div>
        <div className="w-full sm:ml-auto sm:w-52">
          <Select value={mealPlan} onValueChange={handleMealPlanChange}>
            <SelectTrigger
              aria-label="Filter by meal plan"
              className="h-11 w-full rounded-lg border-border bg-background px-3.5 text-base focus-visible:border-brand-azure focus-visible:ring-brand-azure/20 md:text-base"
            >
              <SelectValue placeholder="All meal plans" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All meal plans</SelectItem>
              {CATERING_PLAN_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <Table
        className={cn(
          "mt-4 transition-opacity",
          list.isPlaceholderData && "opacity-60"
        )}
      >
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className={tableHeadClassName}>Guest</TableHead>
            <TableHead className={tableHeadClassName}>Booking Ref</TableHead>
            <TableHead className={tableHeadClassName}>Room</TableHead>
            <TableHead className={tableHeadClassName}>Party</TableHead>
            <TableHead className={tableHeadClassName}>Stay</TableHead>
            <TableHead className={tableHeadClassName}>Meal Plan</TableHead>
            <TableHead className={tableHeadClassName}>
              Special requests
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {list.isPending ? (
            <TableSkeletonRows columns={COLUMNS} />
          ) : list.isError ? (
            <TableMessageRow columns={COLUMNS}>
              <TableError
                message="We couldn't load the meal list."
                onRetry={() => list.refetch()}
              />
            </TableMessageRow>
          ) : pagination.total === 0 ? (
            <TableMessageRow columns={COLUMNS}>{emptyMessage}</TableMessageRow>
          ) : (
            pagination.pageItems.map((booking) => (
              <TableRow key={booking.booking_id} className="h-14">
                <TableCell className="px-4">
                  <div className="grid">
                    <span className="font-semibold text-foreground">
                      {booking.guest_name}
                    </span>
                    <span className="font-mono text-xs text-muted-foreground">
                      {booking.guest_phone || "—"}
                    </span>
                  </div>
                </TableCell>
                <TableCell className="px-4 font-mono text-sm font-semibold text-foreground">
                  {booking.reference}
                </TableCell>
                <TableCell className="px-4">
                  <div className="grid">
                    <span className="font-semibold text-foreground">
                      {booking.room_number}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {getRoomTypeLabel(booking.room_type)}
                    </span>
                  </div>
                </TableCell>
                <TableCell className="px-4">
                  {formatPartySize(booking.adults, booking.children)}
                </TableCell>
                <TableCell className="px-4">
                  <div className="grid">
                    <span className="text-foreground">
                      {formatDate(booking.check_in_date, "d MMM")} –{" "}
                      {formatDate(booking.check_out_date, "d MMM yyyy")}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {booking.nights}{" "}
                      {booking.nights === 1 ? "night" : "nights"}
                    </span>
                  </div>
                </TableCell>
                <TableCell className="px-4">
                  <div className="grid">
                    <span className="text-sm font-medium text-foreground">
                      {getMealPlanLabel(booking.meal_plan)}
                    </span>
                    <span className="font-mono text-xs text-muted-foreground">
                      {formatCurrency(booking.bb_total)} total
                    </span>
                  </div>
                </TableCell>
                <TableCell className="max-w-64 px-4 whitespace-normal">
                  {booking.special_requests || (
                    <span className="text-muted-foreground">—</span>
                  )}
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>

      {list.isSuccess ? (
        <TablePagination
          page={pagination.page}
          pageCount={pagination.pageCount}
          pageSize={pagination.pageSize}
          total={pagination.total}
          onPageChange={setPage}
          itemLabel="bookings"
        />
      ) : null}
    </div>
  )
}
