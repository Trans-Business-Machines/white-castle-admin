"use client"

import { Loader, ReceiptText, RotateCw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { getApiErrorMessage } from "@/lib/api/errors"
import { getMealPlanLabel } from "@/lib/bookings"
import { formatAmount } from "@/lib/format"
import type { BookingQuote, BookingQuotePayload } from "@/lib/types"

interface BookingPricePreviewProps {
  payload: BookingQuotePayload | null
  quote: BookingQuote | undefined
  isPending: boolean
  isError: boolean
  error: unknown
  onRetry: () => void
}

function nightsLabel(nights: number) {
  return `${nights} ${nights === 1 ? "night" : "nights"}`
}

function PriceLine({
  label,
  detail,
  value,
}: {
  label: string
  detail?: string
  value: string
}) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="min-w-0">
        <dt className="text-sm text-foreground">{label}</dt>
        {detail ? (
          <p className="text-xs text-muted-foreground">{detail}</p>
        ) : null}
      </div>
      <dd className="shrink-0 font-mono text-sm text-foreground">{value}</dd>
    </div>
  )
}

/**
 * Live price breakdown for the staff Create booking dialog. The backend
 * quote uses the exact same pricing function as booking creation.
 */
export function BookingPricePreview({
  payload,
  quote,
  isPending,
  isError,
  error,
  onRetry,
}: BookingPricePreviewProps) {
  return (
    <section
      aria-live="polite"
      className="grid gap-3 rounded-xl border bg-muted/25 p-3.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex size-8 items-center justify-center rounded-md bg-brand-azure/10 text-brand-navy dark:bg-brand-azure/20 dark:text-sky-200">
            <ReceiptText aria-hidden="true" className="size-4" />
          </span>
          <h3 className="font-heading text-sm font-bold text-foreground">
            Price preview
          </h3>
        </div>
        {quote ? (
          <span className="text-xs text-muted-foreground">
            Room {quote.room_number} · {nightsLabel(quote.nights)}
          </span>
        ) : null}
      </div>

      {!payload ? (
        <p className="text-sm text-muted-foreground">
          Choose a room, dates, meal plan and guests to see the price
          breakdown.
        </p>
      ) : isPending ? (
        <p className="inline-flex items-center gap-2 text-sm text-muted-foreground">
          <Loader aria-hidden="true" className="size-4 animate-spin" />
          Calculating price…
        </p>
      ) : isError ? (
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-destructive">
          <span>
            {getApiErrorMessage(error, "We couldn't calculate the price.")}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onRetry}
            className="h-8 rounded-full"
          >
            <RotateCw aria-hidden="true" className="size-3.5" />
            Retry
          </Button>
        </div>
      ) : quote ? (
        <div className="grid gap-3">
          <dl className="grid gap-2.5">
            <PriceLine
              label={`${getMealPlanLabel(quote.meal_plan)} × ${nightsLabel(quote.nights)}`}
              detail={`${formatAmount(quote.plan_rate_per_night, quote.currency)} / night${
                quote.meal_plan_surcharge > 0
                  ? ` · includes ${formatAmount(quote.meal_plan_surcharge, quote.currency)} meal plan`
                  : ""
              }`}
              value={formatAmount(quote.plan_total, quote.currency)}
            />
            {quote.extra_adults > 0 ? (
              <PriceLine
                label={`Extra ${quote.extra_adults === 1 ? "adult" : "adults"} (${quote.extra_adults})`}
                detail={`${formatAmount(quote.extra_adult_rate_per_night, quote.currency)} × ${nightsLabel(quote.nights)}`}
                value={formatAmount(quote.extra_adults_total, quote.currency)}
              />
            ) : null}
            {quote.children_6_to_12 > 0 ? (
              <PriceLine
                label={`Children 6–12 sharing (${quote.children_6_to_12})`}
                detail={`${formatAmount(quote.extra_adult_rate_per_night, quote.currency)} × ${nightsLabel(quote.nights)}`}
                value={formatAmount(
                  quote.children_sharing_total,
                  quote.currency
                )}
              />
            ) : null}
            {quote.children_under_5 > 0 ? (
              <PriceLine
                label={`Children 0–5 sharing (${quote.children_under_5})`}
                value="Free"
              />
            ) : null}
            {quote.child_room_children_6_to_12 > 0 ? (
              <PriceLine
                label={`Separate child room — Room ${quote.child_room_number} (${quote.child_room_children_6_to_12} ${
                  quote.child_room_children_6_to_12 === 1 ? "child" : "children"
                })`}
                detail={`${quote.child_room_rate_percentage}% of ${formatAmount(quote.child_room_plan_rate_per_night, quote.currency)} plan rate × ${nightsLabel(quote.nights)}`}
                value={formatAmount(quote.child_room_total, quote.currency)}
              />
            ) : null}
          </dl>

          <div className="grid gap-2 border-t pt-3">
            <div className="flex items-center justify-between gap-4">
              <span className="font-heading text-sm font-bold text-foreground">
                Total
              </span>
              <span className="font-mono text-base font-bold text-foreground">
                {formatAmount(quote.total_amount, quote.currency)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-4 text-sm text-muted-foreground">
              <span>Deposit ({quote.deposit_percentage}%)</span>
              <span className="font-mono">
                {formatAmount(quote.deposit_amount, quote.currency)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-4 text-sm text-muted-foreground">
              <span>Balance after deposit</span>
              <span className="font-mono">
                {formatAmount(quote.balance_amount, quote.currency)}
              </span>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  )
}
