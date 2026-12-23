"use client"

import { Loader } from "lucide-react"
import { getApiErrorMessage } from "@/lib/api/errors"
import { formatAmount } from "@/lib/format"
import type { GroupQuote, GroupQuotePayload } from "@/lib/types"
import { getRoomTypeLabel } from "@/lib/units"

interface GroupBookingPricePreviewProps {
  payload: GroupQuotePayload | null
  quote: GroupQuote | undefined
  isPending: boolean
  isError: boolean
  error: unknown
  onRetry: () => void
}

/** Live group price summary for the company booking dialog. */
export function GroupBookingPricePreview({
  payload,
  quote,
  isPending,
  isError,
  error,
  onRetry,
}: GroupBookingPricePreviewProps) {
  if (!payload) {
    return (
      <div className="rounded-xl border bg-muted/20 px-4 py-3 text-sm text-muted-foreground">
        Pick dates and at least one room to see the group price.
      </div>
    )
  }

  if (isPending) {
    return (
      <div
        role="status"
        className="flex items-center gap-2 rounded-xl border bg-muted/20 px-4 py-3 text-sm text-muted-foreground"
      >
        <Loader aria-hidden="true" className="size-4 animate-spin" />
        Calculating group price…
      </div>
    )
  }

  if (isError || !quote) {
    return (
      <div
        role="alert"
        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
      >
        <span>
          {getApiErrorMessage(error, "We couldn't calculate the group price.")}
        </span>
        <button
          type="button"
          onClick={onRetry}
          className="font-semibold underline underline-offset-4"
        >
          Retry
        </button>
      </div>
    )
  }

  const currency = quote.currency || "KES"
  return (
    <div className="grid gap-3 rounded-xl border bg-muted/20 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-semibold text-foreground">
            {quote.room_count} room{quote.room_count === 1 ? "" : "s"} ·{" "}
            {quote.total_guests} guest{quote.total_guests === 1 ? "" : "s"} ·{" "}
            {quote.nights} night{quote.nights === 1 ? "" : "s"}
          </p>
          <p className="text-xs text-muted-foreground">
            Deposit is {quote.deposit_percentage}% of the group total.
          </p>
        </div>
        <div className="text-right">
          <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            Group total
          </p>
          <p className="text-xl font-bold text-foreground">
            {formatAmount(quote.total_amount, currency)}
          </p>
        </div>
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        <div className="rounded-lg bg-background px-3 py-2 ring-1 ring-foreground/10">
          <p className="text-xs text-muted-foreground">Deposit due</p>
          <p className="font-mono font-semibold">
            {formatAmount(quote.deposit_amount, currency)}
          </p>
        </div>
        <div className="rounded-lg bg-background px-3 py-2 ring-1 ring-foreground/10">
          <p className="text-xs text-muted-foreground">Balance after deposit</p>
          <p className="font-mono font-semibold">
            {formatAmount(quote.balance_amount, currency)}
          </p>
        </div>
      </div>

      <div className="grid max-h-40 gap-1.5 overflow-y-auto border-t pt-2 text-sm">
        {quote.rooms.map((room) => (
          <div
            key={room.room_id}
            className="flex items-center justify-between gap-3"
          >
            <span className="min-w-0 truncate text-muted-foreground">
              Room {room.room_number} · {getRoomTypeLabel(room.room_type)} ·{" "}
              {room.adults + room.children} guest
              {room.adults + room.children === 1 ? "" : "s"}
            </span>
            <span className="shrink-0 font-mono font-medium">
              {formatAmount(room.total_amount, currency)}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
