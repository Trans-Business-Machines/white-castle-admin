"use client"

import { useState } from "react"
import { BbDateButton } from "@/components/catering/bb-date-button"
import { BbListTable } from "@/components/catering/bb-list-table"
import { BbStatsCards } from "@/components/catering/bb-stats-cards"
import {
  MEAL_SERVICE_OPTIONS,
  toBbListDate,
  type MealService,
} from "@/lib/catering"
import { formatDate } from "@/lib/format"

/**
 * Meal lists for one day (today until another date is picked): the chosen
 * day, the "Choose date" CTA, per-meal headline counts, then the list
 * filtered to all meals or one meal service.
 */
export function CateringView() {
  const [date, setDate] = useState(() => new Date())
  const [meal, setMeal] = useState<MealService>("all")
  const day = toBbListDate(date)

  return (
    <section>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm text-muted-foreground">Meal list for</p>
          <h2 className="font-heading text-xl font-bold text-brand-navy dark:text-foreground">
            {formatDate(date, "EEEE, d MMM yyyy")}
          </h2>
        </div>
        <BbDateButton value={date} onChange={setDate} />
      </div>

      <BbStatsCards date={day} />

      <div
        role="group"
        aria-label="Meal service"
        className="mt-5 grid grid-cols-2 gap-1.5 rounded-2xl border border-border/70 bg-muted/40 p-1.5 sm:flex sm:w-fit sm:flex-wrap"
      >
        {MEAL_SERVICE_OPTIONS.map((option) => {
          const active = meal === option.value
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={active}
              onClick={() => setMeal(option.value)}
              className={`inline-flex h-10 items-center justify-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-brand-azure/40 focus-visible:outline-none ${
                active
                  ? "bg-brand-azure text-white shadow-sm"
                  : "text-muted-foreground hover:bg-background hover:text-foreground"
              }`}
            >
              {option.label}
            </button>
          )
        })}
      </div>

      <div className="mt-4">
        <BbListTable date={day} meal={meal} />
      </div>
    </section>
  )
}
