"use client"

import { cn } from "cn"
import {
  ReportError,
  StatCardSkeleton,
} from "@/components/dashboard/report-state"
import { StatCard } from "@/components/stat-card"
import { useBbList } from "@/hooks/use-bb-list"
import { getApiErrorMessage } from "@/lib/api/errors"
import { countMealGuests } from "@/lib/catering"

// Same grid as the payments and bookings cards so the pages line up.
const gridClassName =
  "grid grid-cols-[repeat(auto-fit,minmax(min(15rem,100%),1fr))] gap-4"

/** Guests to serve at each meal and the bookings on meal plans for the day. */
export function BbStatsCards({ date }: { date: string }) {
  const list = useBbList(date)

  if (list.isPending) {
    return (
      <div className={gridClassName}>
        {[0, 1, 2, 3].map((key) => (
          <StatCardSkeleton key={key} />
        ))}
      </div>
    )
  }

  if (list.isError) {
    return (
      <ReportError
        message={getApiErrorMessage(
          list.error,
          "Could not load the catering totals."
        )}
        onRetry={() => list.refetch()}
      />
    )
  }

  const bookings = list.data.bookings
  const cards = [
    {
      key: "breakfast",
      title: "Breakfast",
      titleClassName: "text-brand-azure dark:text-sky-300",
      text: String(countMealGuests(bookings, "breakfast")),
      label: "Guests to serve",
    },
    {
      key: "lunch",
      title: "Lunch",
      titleClassName: "text-amber-600 dark:text-amber-400",
      text: String(countMealGuests(bookings, "lunch")),
      label: "Full Board guests",
    },
    {
      key: "dinner",
      title: "Dinner",
      titleClassName: "text-violet-700 dark:text-violet-300",
      text: String(countMealGuests(bookings, "dinner")),
      label: "Half & Full Board guests",
    },
    {
      key: "rooms",
      title: "Rooms",
      titleClassName: "text-emerald-700 dark:text-emerald-300",
      text: String(bookings.length),
      label: "Bookings on meal plans",
    },
  ]

  return (
    <div
      className={cn(
        gridClassName,
        "transition-opacity",
        list.isPlaceholderData && "opacity-60"
      )}
    >
      {cards.map((card) => (
        <StatCard
          key={card.key}
          title={card.title}
          titleClassName={card.titleClassName}
          text={card.text}
          label={card.label}
        />
      ))}
    </div>
  )
}
