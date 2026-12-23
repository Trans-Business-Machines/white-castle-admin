"use client"

import type { ReactNode } from "react"
import { addDays, startOfToday } from "date-fns"
import { Controller, useWatch, type UseFormReturn } from "react-hook-form"
import {
  FieldError,
  inputClassName,
  labelClassName,
} from "@/components/bookings/booking-form-fields"
import { GuestCombobox } from "@/components/bookings/guest-combobox"
import { isRoomBookable, RoomSelect } from "@/components/bookings/room-select"
import { StayDatePicker } from "@/components/bookings/stay-date-picker"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import {
  MAX_OCCUPANTS,
  MEAL_PLANS,
  CURRENCIES,
  type CreateBookingValues,
} from "@/lib/schemas/bookings"
import { getRoomTypeLabel } from "@/lib/units"
import type { ChildPolicy, Guest, Unit } from "@/lib/types"

const selectClassName = `${inputClassName} w-full data-[size=default]:h-11`

/** Label + control + error, with the error id the control points at. */
function Field({
  id,
  label,
  error,
  children,
}: {
  id: string
  label: ReactNode
  error?: string
  children: ReactNode
}) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={id} className={labelClassName}>
        {label}
      </Label>
      {children}
      <FieldError id={`${id}-error`} message={error} />
    </div>
  )
}

/** Inline "couldn't load" notice with a retry link for a picker's query. */
function LookupError({
  message,
  onRetry,
}: {
  message: string
  onRetry: () => void
}) {
  return (
    <p className="flex items-center gap-2 text-sm text-destructive">
      {message}
      <button
        type="button"
        onClick={onRetry}
        className="font-semibold underline underline-offset-4"
      >
        Retry
      </button>
    </p>
  )
}

interface Lookup<T> {
  data: T[] | undefined
  isPending: boolean
  isError: boolean
  refetch: () => void
}

interface CreateBookingFieldsProps {
  form: UseFormReturn<CreateBookingValues>
  rooms: Lookup<Unit>
  guests: Lookup<Guest>
  childPolicy?: ChildPolicy
  /** Disables the popover pickers while the booking is saving. */
  pending: boolean
}

/**
 * Every input of the create booking form. The dialog owns the form, the
 * room / guest queries and the mutation, and wraps these in its own `<fieldset>`.
 */
export function CreateBookingFields({
  form,
  rooms,
  guests,
  childPolicy,
  pending,
}: CreateBookingFieldsProps) {
  const {
    control,
    register,
    setValue,
    clearErrors,
    formState: { errors },
  } = form
  const checkIn = useWatch({ control, name: "check_in_date" })
  const selectedRoomId = useWatch({ control, name: "room_id" })
  const selectedChildRoomId = useWatch({ control, name: "child_room_id" })
  const childRoomOptions = (rooms.data ?? []).filter(
    (room) => room.room_id !== selectedRoomId && isRoomBookable(room)
  )
  const describe = (id: string, error: unknown) =>
    error ? `${id}-error` : undefined

  return (
    <>
      <div className="grid gap-2">
        <Label htmlFor="booking-guest" className={labelClassName}>
          Guest
        </Label>
        <Controller
          control={control}
          name="guest_id"
          render={({ field }) => (
            <GuestCombobox
              id="booking-guest"
              ref={field.ref}
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              guests={guests.data}
              loading={guests.isPending}
              disabled={pending || guests.isError}
              invalid={Boolean(errors.guest_id)}
              describedBy={describe("booking-guest", errors.guest_id)}
              className={inputClassName}
            />
          )}
        />
        {guests.isError ? (
          <LookupError
            message="We couldn't load guests."
            onRetry={guests.refetch}
          />
        ) : (
          <FieldError
            id="booking-guest-error"
            message={errors.guest_id?.message}
          />
        )}
      </div>

      <div className="grid gap-2">
        <Label htmlFor="booking-room" className={labelClassName}>
          Room
        </Label>
        <Controller
          control={control}
          name="room_id"
          render={({ field }) => (
            <RoomSelect
              id="booking-room"
              ref={field.ref}
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              rooms={rooms.data}
              loading={rooms.isPending}
              disabled={pending || rooms.isError}
              invalid={Boolean(errors.room_id)}
              describedBy={describe("booking-room", errors.room_id)}
              className={selectClassName}
            />
          )}
        />
        {rooms.isError ? (
          <LookupError
            message="We couldn't load rooms."
            onRetry={rooms.refetch}
          />
        ) : (
          <FieldError
            id="booking-room-error"
            message={errors.room_id?.message}
          />
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          id="booking-check-in"
          label="Check-in"
          error={errors.check_in_date?.message}
        >
          <Controller
            control={control}
            name="check_in_date"
            render={({ field }) => (
              <StayDatePicker
                id="booking-check-in"
                ref={field.ref}
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                minDate={startOfToday()}
                placeholder="Arrival date"
                clearLabel="Clear check-in date"
                disabled={pending}
                invalid={Boolean(errors.check_in_date)}
                describedBy={describe("booking-check-in", errors.check_in_date)}
                className={inputClassName}
              />
            )}
          />
        </Field>

        <Field
          id="booking-check-out"
          label="Check-out"
          error={errors.check_out_date?.message}
        >
          <Controller
            control={control}
            name="check_out_date"
            render={({ field }) => (
              <StayDatePicker
                id="booking-check-out"
                ref={field.ref}
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                // A stay is at least one night.
                minDate={addDays(checkIn ?? startOfToday(), 1)}
                placeholder="Departure date"
                clearLabel="Clear check-out date"
                disabled={pending}
                invalid={Boolean(errors.check_out_date)}
                describedBy={describe(
                  "booking-check-out",
                  errors.check_out_date
                )}
                className={inputClassName}
              />
            )}
          />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          id="booking-adults"
          label="Adults"
          error={errors.adults?.message}
        >
          <Input
            id="booking-adults"
            type="number"
            inputMode="numeric"
            min={1}
            max={MAX_OCCUPANTS}
            step={1}
            className={inputClassName}
            aria-invalid={Boolean(errors.adults)}
            aria-describedby={describe("booking-adults", errors.adults)}
            {...register("adults", { valueAsNumber: true })}
          />
        </Field>

        <Field
          id="booking-children-under-5"
          label={<>Children 0–5 <span className="font-normal text-muted-foreground normal-case">(free, sharing)</span></>}
          error={errors.children_under_5?.message}
        >
          <Input
            id="booking-children-under-5"
            type="number"
            inputMode="numeric"
            min={0}
            max={MAX_OCCUPANTS}
            step={1}
            className={inputClassName}
            aria-invalid={Boolean(errors.children_under_5)}
            aria-describedby={describe("booking-children-under-5", errors.children_under_5)}
            {...register("children_under_5", { valueAsNumber: true })}
          />
        </Field>

        <Field
          id="booking-children-6-12"
          label={<>Children 6–12 <span className="font-normal text-muted-foreground normal-case">(sharing — extra-person rate)</span></>}
          error={errors.children_6_to_12?.message}
        >
          <Input
            id="booking-children-6-12"
            type="number"
            inputMode="numeric"
            min={0}
            max={MAX_OCCUPANTS}
            step={1}
            className={inputClassName}
            aria-invalid={Boolean(errors.children_6_to_12)}
            aria-describedby={describe("booking-children-6-12", errors.children_6_to_12)}
            {...register("children_6_to_12", { valueAsNumber: true })}
          />
        </Field>
      </div>

      <p className="text-sm text-muted-foreground">
        The room rate includes the first adult. Extra adults and children
        aged 6–12 sharing the room pay the flat extra-person rate; children
        0–5 sharing are free. Maximum occupancy counts everyone sharing the
        room.
      </p>

      <div className="grid gap-4 rounded-xl border bg-muted/20 p-3.5 sm:grid-cols-2">
        <div className="grid content-start gap-2">
          <Label htmlFor="booking-child-room" className={labelClassName}>
            Separate child room{" "}
            <span className="font-normal tracking-normal text-muted-foreground normal-case">
              (optional)
            </span>
          </Label>
          <Controller
            control={control}
            name="child_room_id"
            render={({ field }) => (
              <Select
                value={field.value || "none"}
                onValueChange={(value) => {
                  const next = value === "none" ? "" : value
                  field.onChange(next)
                  if (next) {
                    setValue("child_room_children_6_to_12", 1)
                    clearErrors(["child_room_id", "child_room_children_6_to_12"])
                  }
                }}
                disabled={pending}
              >
                <SelectTrigger
                  id="booking-child-room"
                  ref={field.ref}
                  onBlur={field.onBlur}
                  aria-invalid={Boolean(errors.child_room_id)}
                  aria-describedby={
                    errors.child_room_id ? "booking-child-room-error" : undefined
                  }
                  className={selectClassName}
                >
                  <SelectValue placeholder="No separate room" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No separate child room</SelectItem>
                  {childRoomOptions.map((room) => (
                    <SelectItem key={room.room_id} value={room.room_id}>
                      Room {room.room_number} · {getRoomTypeLabel(room.room_type)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
          <FieldError
            id="booking-child-room-error"
            message={errors.child_room_id?.message}
          />
        </div>

        {selectedChildRoomId ? (
          <Field
            id="booking-child-room-children"
            label={<>Children 6–12 in separate room</>}
            error={errors.child_room_children_6_to_12?.message}
          >
            <Input
              id="booking-child-room-children"
              type="number"
              inputMode="numeric"
              min={1}
              max={childPolicy?.child_room_max_children ?? MAX_OCCUPANTS}
              step={1}
              className={inputClassName}
              aria-invalid={Boolean(errors.child_room_children_6_to_12)}
              aria-describedby={
                errors.child_room_children_6_to_12
                  ? "booking-child-room-children-error"
                  : undefined
              }
              {...register("child_room_children_6_to_12", {
                valueAsNumber: true,
              })}
            />
          </Field>
        ) : null}

        <p className="text-xs text-muted-foreground sm:col-span-2">
          Children aged 6–12 in a separate room are charged{" "}
          {childPolicy?.child_room_rate_percentage ?? 50}% of that room&apos;s
          plan rate per child, up to{" "}
          {childPolicy?.child_room_max_children ?? 2} per room. Children 0–5
          must share the parent&apos;s room.
        </p>
      </div>

      <div className="grid gap-2">
        <Label htmlFor="booking-meal-plan" className={labelClassName}>
          Meal plan
        </Label>
        <Controller
          control={control}
          name="meal_plan"
          render={({ field }) => (
            <Select
              value={field.value}
              onValueChange={field.onChange}
              disabled={pending}
            >
              <SelectTrigger
                id="booking-meal-plan"
                ref={field.ref}
                onBlur={field.onBlur}
                aria-invalid={Boolean(errors.meal_plan)}
                aria-describedby={
                  errors.meal_plan
                    ? "booking-meal-plan-error booking-meal-plan-hint"
                    : "booking-meal-plan-hint"
                }
                className={selectClassName}
              >
                <SelectValue placeholder="Choose a meal plan" />
              </SelectTrigger>
              <SelectContent>
                {MEAL_PLANS.map((plan) => (
                  <SelectItem key={plan.value} value={plan.value}>
                    {plan.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
        <p
          id="booking-meal-plan-hint"
          className="text-sm text-muted-foreground"
        >
          Bed & Breakfast, Half Board and Full Board add the guest to the breakfast list.
        </p>
        <FieldError
          id="booking-meal-plan-error"
          message={errors.meal_plan?.message}
        />
      </div>

      <div className="grid gap-2">
        <Label htmlFor="booking-currency" className={labelClassName}>
          Residency
        </Label>
        <Controller
          control={control}
          name="currency"
          render={({ field }) => (
            <Select
              value={field.value}
              onValueChange={field.onChange}
              disabled={pending}
            >
              <SelectTrigger
                id="booking-currency"
                ref={field.ref}
                onBlur={field.onBlur}
                aria-invalid={Boolean(errors.currency)}
                aria-describedby={
                  errors.currency ? "booking-currency-error" : undefined
                }
                className={selectClassName}
              >
                <SelectValue placeholder="Choose residency" />
              </SelectTrigger>
              <SelectContent>
                {CURRENCIES.map((c) => (
                  <SelectItem key={c.value} value={c.value}>
                    {c.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
        <FieldError
          id="booking-currency-error"
          message={errors.currency?.message}
        />
      </div>

      <Field
        id="booking-special-requests"
        label={
          <>
            Special requests{" "}
            <span className="font-normal text-muted-foreground normal-case">
              (optional)
            </span>
          </>
        }
        error={errors.special_requests?.message}
      >
        <Textarea
          id="booking-special-requests"
          rows={3}
          placeholder="Late check-in, extra pillows, ground floor…"
          className="min-h-24 rounded-lg border-border bg-canvas px-3.5 py-2.5 text-base focus-visible:border-brand-azure focus-visible:ring-brand-azure/20 md:text-base dark:bg-input/30"
          aria-invalid={Boolean(errors.special_requests)}
          aria-describedby={describe(
            "booking-special-requests",
            errors.special_requests
          )}
          {...register("special_requests")}
        />
      </Field>
    </>
  )
}
