"use client"

import { useEffect, useState, type ReactNode } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import {
  useFieldArray,
  useForm,
  Controller,
  type UseFormReturn,
} from "react-hook-form"
import {
  useIsMutating,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query"
import { UsersRound, Loader, Plus, Trash2 } from "lucide-react"
import { useRouter } from "next/navigation"
import { addDays, startOfToday } from "date-fns"
import toast from "react-hot-toast"
import {
  FieldError,
  inputClassName,
  labelClassName,
} from "@/components/bookings/booking-form-fields"
import { GroupBookingPricePreview } from "@/components/bookings/group-booking-price-preview"
import { GroupRoomPicker } from "@/components/bookings/group-room-picker"
import { StayDatePicker } from "@/components/bookings/stay-date-picker"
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import {
  bookingsQueryKey,
  createGroupBooking,
  groupQuoteQueryKey,
  groupsQueryKey,
  quoteGroupBooking,
} from "@/lib/api/bookings"
import { getApiErrorMessage } from "@/lib/api/errors"
import { fetchUnits, unitsQueryKey } from "@/lib/api/units"
import {
  createGroupBookingSchema,
  CURRENCIES,
  emptyGroupBookingValues,
  MEAL_PLANS,
  MAX_OCCUPANTS,
  toCreateGroupBookingPayload,
  toGroupQuotePayload,
  type CreateGroupBookingValues,
} from "@/lib/schemas/bookings"
import { hasPermission } from "@/lib/roles"
import type { GroupQuotePayload, Unit } from "@/lib/types"
import { getRoomTypeLabel } from "@/lib/units"
import { useAuth } from "@/providers/auth-provider"

const createGroupMutationKey = ["bookings", "groups", "create"] as const
const PREFETCH_STALE_MS = 30_000

/** "Create group booking" CTA plus the multi-room company booking dialog. */
export function CreateGroupBookingDialog() {
  const { user } = useAuth()
  if (!hasPermission(user?.permissions, "bookings:create")) return null
  return <CreateGroupBookingCta />
}

function CreateGroupBookingCta() {
  const [open, setOpen] = useState(false)
  const queryClient = useQueryClient()
  const saving = useIsMutating({ mutationKey: createGroupMutationKey }) > 0

  useEffect(() => {
    queryClient
      .query({
        queryKey: unitsQueryKey,
        queryFn: fetchUnits,
        staleTime: PREFETCH_STALE_MS,
      })
      .catch(() => undefined)
  }, [queryClient])

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (saving) return
        setOpen(next)
      }}
    >
      <DialogTrigger asChild>
        <Button
          variant="outline"
          className="h-11 rounded-md px-5 text-base"
        >
          Create group booking
          <UsersRound aria-hidden="true" className="size-5" />
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-4xl md:max-w-4xl">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl font-bold">
            Create a company / group booking
          </DialogTitle>
          <DialogDescription>
            One group reference and invoice for multiple rooms. Individual
            guest profiles aren&apos;t required upfront — add room guest names
            now or at check-in.
          </DialogDescription>
        </DialogHeader>
        {open ? <CreateGroupBookingForm onDone={() => setOpen(false)} /> : null}
      </DialogContent>
    </Dialog>
  )
}

function CreateGroupBookingForm({ onDone }: { onDone: () => void }) {
  const router = useRouter()
  const queryClient = useQueryClient()
  const rooms = useQuery({ queryKey: unitsQueryKey, queryFn: fetchUnits })
  const roomsById = new Map((rooms.data ?? []).map((room) => [room.room_id, room]))

  const form = useForm<CreateGroupBookingValues>({
    resolver: zodResolver(createGroupBookingSchema),
    defaultValues: emptyGroupBookingValues,
  })
  const {
    control,
    register,
    getValues,
    setError,
    clearErrors,
    handleSubmit,
    watch,
    formState: { errors },
  } = form
  const { fields, append, remove } = useFieldArray({ control, name: "rooms" })
  const watchedValues = watch()
  const selectedRooms = watch("rooms")
  const quotePayload = toGroupQuotePayload(watchedValues)
  const quote = useQuery({
    queryKey: groupQuoteQueryKey(quotePayload),
    queryFn: () => quoteGroupBooking(quotePayload as GroupQuotePayload),
    enabled: quotePayload !== null,
    staleTime: 10_000,
    retry: false,
  })

  const mutation = useMutation({
    mutationKey: createGroupMutationKey,
    mutationFn: (values: CreateGroupBookingValues) =>
      createGroupBooking(toCreateGroupBookingPayload(values)),
    onSuccess: async (group) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: bookingsQueryKey }),
        queryClient.invalidateQueries({ queryKey: unitsQueryKey }),
        queryClient.invalidateQueries({ queryKey: groupsQueryKey }),
      ])
      toast.success(
        `Group booking ${group.reference} created with ${group.room_count} room${group.room_count === 1 ? "" : "s"}.`
      )
      onDone()
      router.push(`/bookings/groups/${group.group_id}`)
    },
    onError: (error) => {
      setError("root", {
        message: getApiErrorMessage(
          error,
          "We couldn't create the group booking. Try again."
        ),
      })
    },
  })

  function handleToggleRoom(unit: Unit) {
    const current = getValues("rooms")
    const index = current.findIndex((room) => room.room_id === unit.room_id)
    if (index >= 0) {
      remove(index)
    } else {
      append({
        room_id: unit.room_id,
        adults: 1,
        children_under_5: 0,
        children_6_to_12: 0,
        guest_name: "",
      })
    }
    clearErrors("rooms")
  }

  return (
    <form
      onSubmit={handleSubmit((values) => mutation.mutate(values))}
      noValidate
    >
      <fieldset disabled={mutation.isPending} className="grid min-w-0 gap-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <GroupField
            id="group-company-name"
            label="Company / group name"
            error={errors.company_name?.message}
          >
            <Input
              id="group-company-name"
              placeholder="e.g. Company X"
              className={inputClassName}
              aria-invalid={Boolean(errors.company_name)}
              {...register("company_name")}
            />
          </GroupField>
          <GroupField
            id="group-contact-name"
            label="Contact person"
            error={errors.contact_name?.message}
          >
            <Input
              id="group-contact-name"
              placeholder="Organizer full name"
              className={inputClassName}
              aria-invalid={Boolean(errors.contact_name)}
              {...register("contact_name")}
            />
          </GroupField>
          <GroupField
            id="group-contact-phone"
            label="Contact phone"
            error={errors.contact_phone?.message}
          >
            <Input
              id="group-contact-phone"
              placeholder="+254 7XX XXX XXX"
              className={inputClassName}
              aria-invalid={Boolean(errors.contact_phone)}
              {...register("contact_phone")}
            />
          </GroupField>
          <GroupField
            id="group-contact-email"
            label={
              <>
                Contact email{" "}
                <span className="font-normal text-muted-foreground normal-case">
                  (optional)
                </span>
              </>
            }
            error={errors.contact_email?.message}
          >
            <Input
              id="group-contact-email"
              type="email"
              placeholder="organizer@company.com"
              className={inputClassName}
              aria-invalid={Boolean(errors.contact_email)}
              {...register("contact_email")}
            />
          </GroupField>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <GroupField
            id="group-check-in"
            label="Check-in"
            error={errors.check_in_date?.message}
          >
            <Controller
              control={control}
              name="check_in_date"
              render={({ field }) => (
                <StayDatePicker
                  id="group-check-in"
                  ref={field.ref}
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  minDate={startOfToday()}
                  placeholder="Arrival date"
                  clearLabel="Clear check-in date"
                  disabled={mutation.isPending}
                  invalid={Boolean(errors.check_in_date)}
                  describedBy={
                    errors.check_in_date ? "group-check-in-error" : undefined
                  }
                  className={inputClassName}
                />
              )}
            />
          </GroupField>
          <GroupField
            id="group-check-out"
            label="Check-out"
            error={errors.check_out_date?.message}
          >
            <Controller
              control={control}
              name="check_out_date"
              render={({ field }) => (
                <StayDatePicker
                  id="group-check-out"
                  ref={field.ref}
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  minDate={addDays(
                    watchedValues.check_in_date ?? startOfToday(),
                    1
                  )}
                  placeholder="Departure date"
                  clearLabel="Clear check-out date"
                  disabled={mutation.isPending}
                  invalid={Boolean(errors.check_out_date)}
                  describedBy={
                    errors.check_out_date ? "group-check-out-error" : undefined
                  }
                  className={inputClassName}
                />
              )}
            />
          </GroupField>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <GroupField id="group-meal-plan" label="Meal plan">
            <Controller
              control={control}
              name="meal_plan"
              render={({ field }) => (
                <Select
                  value={field.value}
                  onValueChange={field.onChange}
                  disabled={mutation.isPending}
                >
                  <SelectTrigger
                    id="group-meal-plan"
                    className={`${inputClassName} h-11 w-full`}
                  >
                    <SelectValue />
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
          </GroupField>
          <GroupField id="group-currency" label="Residency">
            <Controller
              control={control}
              name="currency"
              render={({ field }) => (
                <Select
                  value={field.value}
                  onValueChange={field.onChange}
                  disabled={mutation.isPending}
                >
                  <SelectTrigger
                    id="group-currency"
                    className={`${inputClassName} h-11 w-full`}
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CURRENCIES.map((currency) => (
                      <SelectItem key={currency.value} value={currency.value}>
                        {currency.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </GroupField>
        </div>

        <div className="grid gap-2">
          <Label htmlFor="group-rooms" className={labelClassName}>
            Rooms
          </Label>
          <Controller
            control={control}
            name="rooms"
            render={() => (
              <GroupRoomPicker
                id="group-rooms"
                selectedIds={selectedRooms.map((room) => room.room_id)}
                onToggle={handleToggleRoom}
                rooms={rooms.data}
                loading={rooms.isPending}
                disabled={mutation.isPending || rooms.isError}
                invalid={Boolean(errors.rooms)}
                describedBy={errors.rooms ? "group-rooms-error" : undefined}
                className={inputClassName}
              />
            )}
          />
          <p className="text-xs text-muted-foreground">
            Search and tick every room the group needs. Each room is still
            checked in, cleaned and reported individually.
          </p>
          {rooms.isError ? (
            <p className="text-sm text-destructive">
              We couldn&apos;t load rooms.{" "}
              <button
                type="button"
                onClick={() => rooms.refetch()}
                className="font-semibold underline underline-offset-4"
              >
                Retry
              </button>
            </p>
          ) : (
            <FieldError
              id="group-rooms-error"
              message={
                (errors.rooms as { message?: string } | undefined)?.message
              }
            />
          )}
        </div>

        {fields.length > 0 ? (
          <div className="grid gap-3">
            <p className="text-sm font-semibold text-foreground">
              Room allocations ({fields.length})
            </p>
            {fields.map((field, index) => {
              const room = roomsById.get(field.room_id)
              const roomNumber = room?.room_number ?? field.room_id
              return (
                <div
                  key={field.id}
                  className="grid gap-3 rounded-xl border bg-muted/20 p-3.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-foreground">
                        Room {roomNumber}
                        {room ? (
                          <span className="ml-2 text-xs font-normal text-muted-foreground">
                            {getRoomTypeLabel(room.room_type)} · max{" "}
                            {room.max_occupancy}
                          </span>
                        ) : null}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        The rate covers 1 adult; extra adults/children 6–12 pay
                        the extra-person rate.
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Remove room ${roomNumber}`}
                      onClick={() => remove(index)}
                      className="rounded-full text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 aria-hidden="true" />
                    </Button>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="grid content-start gap-1.5 sm:col-span-2 lg:col-span-1">
                      <Label
                        htmlFor={`group-room-${index}-guest`}
                        className={labelClassName}
                      >
                        Guest name{" "}
                        <span className="font-normal text-muted-foreground normal-case">
                          (optional)
                        </span>
                      </Label>
                      <Input
                        id={`group-room-${index}-guest`}
                        placeholder="Defaults to company"
                        className={inputClassName}
                        {...register(`rooms.${index}.guest_name`)}
                      />
                    </div>
                    <div className="grid content-start gap-1.5">
                      <Label
                        htmlFor={`group-room-${index}-adults`}
                        className={labelClassName}
                      >
                        Adults
                      </Label>
                      <Input
                        id={`group-room-${index}-adults`}
                        type="number"
                        inputMode="numeric"
                        min={1}
                        max={MAX_OCCUPANTS}
                        className={inputClassName}
                        aria-invalid={Boolean(
                          errors.rooms?.[index]?.adults
                        )}
                        {...register(`rooms.${index}.adults`, {
                          valueAsNumber: true,
                        })}
                      />
                      <FieldError
                        id={`group-room-${index}-adults-error`}
                        message={errors.rooms?.[index]?.adults?.message}
                      />
                    </div>
                    <div className="grid content-start gap-1.5">
                      <Label
                        htmlFor={`group-room-${index}-children-under-5`}
                        className={labelClassName}
                      >
                        Children 0–5
                      </Label>
                      <Input
                        id={`group-room-${index}-children-under-5`}
                        type="number"
                        inputMode="numeric"
                        min={0}
                        max={MAX_OCCUPANTS}
                        className={inputClassName}
                        aria-invalid={Boolean(
                          errors.rooms?.[index]?.children_under_5
                        )}
                        {...register(`rooms.${index}.children_under_5`, {
                          valueAsNumber: true,
                        })}
                      />
                      <FieldError
                        id={`group-room-${index}-children-under-5-error`}
                        message={
                          errors.rooms?.[index]?.children_under_5?.message
                        }
                      />
                    </div>
                    <div className="grid content-start gap-1.5">
                      <Label
                        htmlFor={`group-room-${index}-children-6-12`}
                        className={labelClassName}
                      >
                        Children 6–12
                      </Label>
                      <Input
                        id={`group-room-${index}-children-6-12`}
                        type="number"
                        inputMode="numeric"
                        min={0}
                        max={MAX_OCCUPANTS}
                        className={inputClassName}
                        aria-invalid={Boolean(
                          errors.rooms?.[index]?.children_6_to_12
                        )}
                        {...register(`rooms.${index}.children_6_to_12`, {
                          valueAsNumber: true,
                        })}
                      />
                      <FieldError
                        id={`group-room-${index}-children-6-12-error`}
                        message={
                          errors.rooms?.[index]?.children_6_to_12?.message
                        }
                      />
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        ) : null}

        <div className="grid gap-2">
          <Label htmlFor="group-notes" className={labelClassName}>
            Notes for the group{" "}
            <span className="font-normal text-muted-foreground normal-case">
              (optional)
            </span>
          </Label>
          <Textarea
            id="group-notes"
            rows={2}
            placeholder="Arrival time, rooming requests, meal notes, billing notes…"
            className="min-h-20 rounded-lg border-border bg-canvas px-3.5 py-2.5 text-base focus-visible:border-brand-azure focus-visible:ring-brand-azure/20 md:text-base dark:bg-input/30"
            {...register("special_requests")}
          />
          <FieldError
            id="group-notes-error"
            message={errors.special_requests?.message}
          />
        </div>

        <GroupBookingPricePreview
          payload={quotePayload}
          quote={quote.data}
          isPending={quote.isPending}
          isError={quote.isError}
          error={quote.error}
          onRetry={() => void quote.refetch()}
        />

        {errors.root ? (
          <p
            role="alert"
            className="rounded-md bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
          >
            {errors.root.message}
          </p>
        ) : null}

        <DialogFooter className="mt-2">
          <DialogClose asChild>
            <Button
              type="button"
              variant="outline"
              className="h-11 rounded-full px-5"
            >
              Cancel
            </Button>
          </DialogClose>
          <Button
            type="submit"
            className="h-11 w-full rounded-full bg-brand-azure px-5 text-white hover:bg-brand-azure/90 focus-visible:ring-brand-azure/30 sm:w-auto"
          >
            {mutation.isPending ? (
              <span className="inline-flex items-center gap-2">
                <Loader aria-hidden="true" className="animate-spin" />
                Creating
              </span>
            ) : (
              <>
                Create group booking
                <Plus aria-hidden="true" />
              </>
            )}
          </Button>
        </DialogFooter>
      </fieldset>
    </form>
  )
}

function GroupField({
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
