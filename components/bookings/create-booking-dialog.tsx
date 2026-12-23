"use client"

import { useEffect, useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import {
  useIsMutating,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query"
import { Loader, Plus } from "lucide-react"
import { useForm } from "react-hook-form"
import toast from "react-hot-toast"
import { BookingPricePreview } from "@/components/bookings/booking-price-preview"
import { CreateBookingFields } from "@/components/bookings/create-booking-fields"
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
import {
  bookingQuoteQueryKey,
  bookingsQueryKey,
  childPolicyQueryKey,
  createBooking,
  fetchChildPolicy,
  quoteBooking,
} from "@/lib/api/bookings"
import { getApiErrorMessage } from "@/lib/api/errors"
import { fetchGuestDetails, fetchGuests, guestsQueryKey } from "@/lib/api/guests"
import { fetchUnits, unitsQueryKey } from "@/lib/api/units"
import {
  createBookingSchema,
  DEFAULT_MEAL_PLAN,
  DEFAULT_CURRENCY,
  toBookingQuotePayload,
  toCreateBookingPayload,
  type CreateBookingValues,
} from "@/lib/schemas/bookings"
import { hasPermission } from "@/lib/roles"
import type { BookingQuotePayload, Guest } from "@/lib/types"
import { useAuth } from "@/providers/auth-provider"

const createBookingMutationKey = ["bookings", "create"] as const

/** How long the prefetched room / guest lists are reused before refetching. */
const PREFETCH_STALE_MS = 30_000

const emptyValues: CreateBookingValues = {
  guest_id: "",
  room_id: "",
  check_in_date: null,
  check_out_date: null,
  adults: 1,
  children_under_5: 0,
  children_6_to_12: 0,
  child_room_id: "",
  child_room_children_6_to_12: 1,
  meal_plan: DEFAULT_MEAL_PLAN,
  currency: DEFAULT_CURRENCY,
  special_requests: "",
}

/**
 * "Create booking" CTA plus the dialog it opens; hidden from finance (and
 * any role outside `BOOKING_CREATE_ROLES`), who then skip the prefetch too.
 */
export function CreateBookingDialog() {
  const { user } = useAuth()

  if (!hasPermission(user?.permissions, "bookings:create")) return null

  return <CreateBookingCta />
}

function CreateBookingCta() {
  const [open, setOpen] = useState(false)
  const queryClient = useQueryClient()
  const saving = useIsMutating({ mutationKey: createBookingMutationKey }) > 0

  // Warm the room and guest lists so the pickers are populated the moment
  // the dialog opens; the form's own queries surface any failure.
  useEffect(() => {
    queryClient
      .query({
        queryKey: unitsQueryKey,
        queryFn: fetchUnits,
        staleTime: PREFETCH_STALE_MS,
      })
      .catch(() => undefined)
    queryClient
      .query({
        queryKey: guestsQueryKey,
        queryFn: fetchGuests,
        staleTime: PREFETCH_STALE_MS,
      })
      .catch(() => undefined)
  }, [queryClient])

  function handleOpenChange(next: boolean) {
    // Ignore Escape / backdrop clicks while the booking is saving.
    if (saving) return
    setOpen(next)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button className="h-11 rounded-md bg-brand-azure px-5 text-base text-white hover:bg-brand-azure/90 focus-visible:ring-brand-azure/30">
          Create booking
          <Plus aria-hidden="true" className="size-5" />
        </Button>
      </DialogTrigger>

      <DialogContent>
        <DialogHeader>
          <DialogTitle className="font-heading text-xl font-bold">
            Create a booking
          </DialogTitle>
          <DialogDescription>
            Book a room for a guest already on record. Staff bookings are
            approved automatically and skip the Requests queue.
          </DialogDescription>
        </DialogHeader>

        {/* Mounted only while open so every open starts from a blank form. */}
        {open ? <CreateBookingForm onDone={() => setOpen(false)} /> : null}
      </DialogContent>
    </Dialog>
  )
}

function CreateBookingForm({ onDone }: { onDone: () => void }) {
  const queryClient = useQueryClient()

  const rooms = useQuery({ queryKey: unitsQueryKey, queryFn: fetchUnits })
  const guests = useQuery({ queryKey: guestsQueryKey, queryFn: fetchGuests })
  const childPolicy = useQuery({
    queryKey: childPolicyQueryKey,
    queryFn: fetchChildPolicy,
    staleTime: 60_000,
  })

  const form = useForm<CreateBookingValues>({
    resolver: zodResolver(createBookingSchema),
    defaultValues: emptyValues,
  })
  const {
    handleSubmit,
    setError,
    formState: { errors },
  } = form
  const watchedValues = form.watch()
  const quotePayload = toBookingQuotePayload(watchedValues)
  const quote = useQuery({
    queryKey: bookingQuoteQueryKey(quotePayload),
    queryFn: () => quoteBooking(quotePayload as BookingQuotePayload),
    enabled: quotePayload !== null,
    staleTime: 10_000,
    retry: false,
  })

  const mutation = useMutation({
    mutationKey: createBookingMutationKey,
    mutationFn: async ({
      values,
      guest,
    }: {
      values: CreateBookingValues
      guest: Guest
    }) => {
      // Receptionists see masked guest PII in the list. Reveal the real
      // contact details (audited) before creating the booking so the backend
      // receives the actual phone/email rather than "***123".
      const contactGuest = guest.pii_masked
        ? await fetchGuestDetails(guest.guest_id, true)
        : guest
      return createBooking(toCreateBookingPayload(values, contactGuest))
    },
    onSuccess: async (_, { guest }) => {
      // The booked room's status changes too, so refresh the units queries.
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: bookingsQueryKey }),
        queryClient.invalidateQueries({ queryKey: unitsQueryKey }),
      ])
      toast.success(`Booking created for ${guest.full_name}.`)
      onDone()
    },
    onError: (error) => {
      setError("root", {
        message: getApiErrorMessage(
          error,
          "We couldn't create the booking. Try again."
        ),
      })
    },
  })

  function submit(values: CreateBookingValues) {
    const guest = guests.data?.find((item) => item.guest_id === values.guest_id)
    if (!guest) {
      setError("guest_id", { message: "Choose a guest from the list." })
      return
    }
    mutation.mutate({ values, guest })
  }

  return (
    <form onSubmit={handleSubmit(submit)} noValidate>
      <fieldset disabled={mutation.isPending} className="grid min-w-0 gap-4">
        <CreateBookingFields
          form={form}
          rooms={rooms}
          guests={guests}
          childPolicy={childPolicy.data}
          pending={mutation.isPending}
        />

        <BookingPricePreview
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
              "Create booking"
            )}
          </Button>
        </DialogFooter>
      </fieldset>
    </form>
  )
}
