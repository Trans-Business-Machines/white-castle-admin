"use client"

import { useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { ArrowLeft, Loader, SlidersHorizontal } from "lucide-react"
import { Controller, useForm, useWatch, type UseFormRegister } from "react-hook-form"
import toast from "react-hot-toast"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { getApiErrorMessage } from "@/lib/api/errors"
import {
  fetchRoomTypes,
  fetchUnits,
  roomTypesQueryKey,
  unitsQueryKey,
  updateRoomType,
  type RoomTypeDefault,
} from "@/lib/api/units"
import { formatAmount } from "@/lib/format"
import { hasPermission } from "@/lib/roles"
import {
  roomTypeRatesSchema,
  type RoomTypeRatesValues,
} from "@/lib/schemas/units"
import type { Unit } from "@/lib/types"
import { useAuth } from "@/providers/auth-provider"

const labelClassName =
  "font-ibm-plex text-xs font-semibold tracking-wide text-iron uppercase"
const inputClassName =
  "h-11 rounded-lg border-border bg-canvas px-3.5 text-base focus-visible:border-brand-azure focus-visible:ring-brand-azure/20 md:text-base dark:bg-input/30"

const KES_RATES = [
  { name: "base_rate", label: "Bed Only" },
  { name: "bb_rate", label: "Bed & Breakfast" },
  { name: "hb_rate", label: "Half Board" },
  { name: "fb_rate", label: "Full Board" },
] as const

const USD_RATES = [
  { name: "base_rate_usd", label: "Bed Only" },
  { name: "bb_rate_usd", label: "Bed & Breakfast" },
  { name: "hb_rate_usd", label: "Half Board" },
  { name: "fb_rate_usd", label: "Full Board" },
] as const

type RateFieldName = (typeof KES_RATES)[number]["name"] | (typeof USD_RATES)[number]["name"]

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null
  return (
    <p id={id} className="text-sm text-destructive">
      {message}
    </p>
  )
}

function getRoomsByType(units: Unit[] | undefined) {
  const byType = new Map<string, Unit[]>()
  for (const unit of units ?? []) {
    const list = byType.get(unit.room_type) ?? []
    list.push(unit)
    byType.set(unit.room_type, list)
  }
  for (const list of byType.values()) {
    list.sort((a, b) =>
      a.room_number.localeCompare(b.room_number, undefined, { numeric: true })
    )
  }
  return byType
}

function formatRoomNumbers(rooms: Unit[], limit = 8) {
  const numbers = rooms.map((room) => room.room_number)
  if (numbers.length <= limit) return numbers.join(", ")
  return `${numbers.slice(0, limit).join(", ")} +${numbers.length - limit} more`
}

function RateCardRates({ card }: { card: RoomTypeDefault }) {
  return (
    <div className="grid gap-2 text-sm">
      {(
        [
          ["KES", KES_RATES],
          ["USD", USD_RATES],
        ] as const
      ).map(([currency, fields]) => (
        <div key={currency} className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <span className="font-ibm-plex text-xs font-semibold tracking-wide text-iron uppercase">
            {currency}
          </span>
          {fields.map((field) => (
            <span key={field.name} className="text-muted-foreground">
              {field.label}{" "}
              <span className="font-mono font-semibold text-foreground">
                {formatAmount(Number(card[field.name]), currency)}
              </span>
            </span>
          ))}
        </div>
      ))}
    </div>
  )
}

/**
 * Super/admin rate-card editor for the Units page. Each card edits the
 * room type's eight default rates and can bulk-apply them to every room of
 * that category via `PATCH /bookings/room-types/{type}` (`apply_to_rooms`).
 */
export function RateCardsButton() {
  const { user } = useAuth()
  const [open, setOpen] = useState(false)

  if (!hasPermission(user?.permissions, "units:update")) return null

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          className="h-11 rounded-md px-5 text-base"
        >
          <SlidersHorizontal aria-hidden="true" className="size-5" />
          Rate cards
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-3xl">
        {open ? <RateCardsDialog onDone={() => setOpen(false)} /> : null}
      </DialogContent>
    </Dialog>
  )
}

function RateCardsDialog({ onDone }: { onDone: () => void }) {
  const [editing, setEditing] = useState<RoomTypeDefault | null>(null)

  const roomTypes = useQuery({
    queryKey: roomTypesQueryKey,
    queryFn: fetchRoomTypes,
  })
  const units = useQuery({ queryKey: unitsQueryKey, queryFn: fetchUnits })

  const roomsByType = getRoomsByType(units.data)

  if (editing) {
    return (
      <RateCardForm
        card={editing}
        rooms={roomsByType.get(editing.type) ?? []}
        onBack={() => setEditing(null)}
        onDone={onDone}
      />
    )
  }

  const loading = roomTypes.isPending || units.isPending
  const error = roomTypes.isError
    ? "We couldn't load the room rate cards."
    : units.isError
      ? "We couldn't load the room list."
      : null

  return (
    <>
      <DialogHeader>
        <DialogTitle className="text-xl font-bold">Room rate cards</DialogTitle>
        <DialogDescription className="text-base text-muted-foreground">
          Update a room category once and apply the new rates to every room
          in it. Existing bookings keep their agreed rate; new bookings use the
          updated rates.
        </DialogDescription>
      </DialogHeader>

      {loading ? (
        <div className="flex items-center gap-2 py-6 text-sm text-muted-foreground">
          <Loader aria-hidden="true" className="size-4 animate-spin" />
          Loading rate cards…
        </div>
      ) : error ? (
        <div className="flex flex-col items-start gap-2 py-4 text-sm text-destructive">
          <p>{error}</p>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              void roomTypes.refetch()
              void units.refetch()
            }}
          >
            Try again
          </Button>
        </div>
      ) : (
        <div className="grid gap-3">
          {(roomTypes.data ?? []).map((card) => {
            const rooms = roomsByType.get(card.type) ?? []
            return (
              <div
                key={card.type}
                className="grid gap-3 rounded-xl border bg-muted/25 p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="grid gap-1">
                    <h3 className="font-heading text-base font-semibold text-foreground">
                      {card.display_name}
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      {rooms.length === 0
                        ? "No rooms in this category yet"
                        : `${rooms.length} ${rooms.length === 1 ? "room" : "rooms"}: ${formatRoomNumbers(rooms)}`}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setEditing(card)}
                  >
                    Edit rates
                  </Button>
                </div>
                <RateCardRates card={card} />
              </div>
            )
          })}
        </div>
      )}

      <DialogFooter>
        <DialogClose asChild>
          <Button type="button" variant="outline" className="h-11 rounded-full px-5">
            Close
          </Button>
        </DialogClose>
      </DialogFooter>
    </>
  )
}

function RateCardForm({
  card,
  rooms,
  onBack,
  onDone,
}: {
  card: RoomTypeDefault
  rooms: Unit[]
  onBack: () => void
  onDone: () => void
}) {
  const queryClient = useQueryClient()
  const {
    control,
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<RoomTypeRatesValues>({
    resolver: zodResolver(roomTypeRatesSchema),
    defaultValues: {
      base_rate: Number(card.base_rate),
      bb_rate: Number(card.bb_rate),
      hb_rate: Number(card.hb_rate),
      fb_rate: Number(card.fb_rate),
      base_rate_usd: Number(card.base_rate_usd),
      bb_rate_usd: Number(card.bb_rate_usd),
      hb_rate_usd: Number(card.hb_rate_usd),
      fb_rate_usd: Number(card.fb_rate_usd),
      apply_to_rooms: rooms.length > 0,
    },
  })
  const applyToRooms = useWatch({ control, name: "apply_to_rooms" })

  const mutation = useMutation({
    mutationFn: (values: RoomTypeRatesValues) =>
      updateRoomType(card.type, values),
    onSuccess: async (result) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: unitsQueryKey }),
        queryClient.invalidateQueries({ queryKey: roomTypesQueryKey }),
      ])
      toast.success(result.message)
      onDone()
    },
    onError: (error) => {
      setError("root", {
        message: getApiErrorMessage(
          error,
          "We couldn't update this rate card. Try again."
        ),
      })
    },
  })

  const submitLabel =
    applyToRooms && rooms.length > 0
      ? `Update rates & ${rooms.length} ${rooms.length === 1 ? "room" : "rooms"}`
      : "Save default rates"

  return (
    <>
      <DialogHeader>
        <button
          type="button"
          onClick={onBack}
          disabled={mutation.isPending}
          className="mb-1 inline-flex w-fit items-center gap-1.5 text-sm font-medium text-brand-azure hover:underline disabled:opacity-50"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          Back to rate cards
        </button>
        <DialogTitle className="text-xl font-bold">
          Edit {card.display_name} rates
        </DialogTitle>
        <DialogDescription className="text-base text-muted-foreground">
          {rooms.length === 0
            ? "No rooms use this category yet. Saving updates the default for new rooms."
            : `${rooms.length} ${rooms.length === 1 ? "room uses" : "rooms use"} this category: ${formatRoomNumbers(rooms)}`}
        </DialogDescription>
      </DialogHeader>

      <form
        onSubmit={handleSubmit((values) => mutation.mutate(values))}
        noValidate
      >
        <fieldset disabled={mutation.isPending} className="grid gap-4">
          <div className="grid gap-2">
            <p className={labelClassName}>Resident rates (KES / night)</p>
            <div className="grid gap-4 sm:grid-cols-4">
              {KES_RATES.map((field) => (
                <RateFieldInput
                  key={field.name}
                  id={`rate-card-${card.type}-${field.name}`}
                  label={field.label}
                  field={field.name}
                  register={register}
                  error={errors[field.name]?.message}
                />
              ))}
            </div>
          </div>

          <div className="grid gap-2">
            <p className={labelClassName}>Non-resident rates (USD / night)</p>
            <div className="grid gap-4 sm:grid-cols-4">
              {USD_RATES.map((field) => (
                <RateFieldInput
                  key={field.name}
                  id={`rate-card-${card.type}-${field.name}`}
                  label={field.label}
                  field={field.name}
                  register={register}
                  error={errors[field.name]?.message}
                />
              ))}
            </div>
          </div>

          {rooms.length > 0 ? (
            <div className="flex items-start gap-3 rounded-lg border bg-muted/30 p-3.5">
              <Controller
                control={control}
                name="apply_to_rooms"
                render={({ field }) => (
                  <Switch
                    id="rate-card-apply-to-rooms"
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    aria-describedby="rate-card-apply-hint"
                  />
                )}
              />
              <div className="grid gap-1">
                <Label htmlFor="rate-card-apply-to-rooms" className="text-sm font-semibold">
                  Apply to all {rooms.length}{" "}
                  {rooms.length === 1 ? "existing room" : "existing rooms"} of this type
                </Label>
                <p
                  id="rate-card-apply-hint"
                  className="text-xs text-muted-foreground"
                >
                  {applyToRooms
                    ? "Every room in this category will get these new rates immediately."
                    : "Only the default card changes; existing rooms keep their current rates."}
                </p>
              </div>
            </div>
          ) : null}

          {errors.root ? (
            <p
              role="alert"
              className="rounded-md bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
            >
              {errors.root.message}
            </p>
          ) : null}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              className="h-11 rounded-full px-5"
              disabled={mutation.isPending}
              onClick={onBack}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={mutation.isPending}
              className="h-11 rounded-full bg-brand-azure px-5 text-white hover:bg-brand-azure/90"
            >
              {mutation.isPending ? (
                <span className="inline-flex items-center gap-2">
                  <Loader aria-hidden="true" className="animate-spin" />
                  Saving
                </span>
              ) : (
                submitLabel
              )}
            </Button>
          </DialogFooter>
        </fieldset>
      </form>
    </>
  )
}

function RateFieldInput({
  id,
  label,
  field,
  register,
  error,
}: {
  id: string
  label: string
  field: RateFieldName
  register: UseFormRegister<RoomTypeRatesValues>
  error?: string
}) {
  return (
    <div className="grid content-start gap-2">
      <Label htmlFor={id} className={labelClassName}>
        {label}
      </Label>
      <Input
        id={id}
        type="number"
        inputMode="decimal"
        min={0}
        step="any"
        className={inputClassName}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        {...register(field, { valueAsNumber: true })}
      />
      <FieldError id={`${id}-error`} message={error} />
    </div>
  )
}
