"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useState } from "react"
import { Loader } from "lucide-react"
import { useForm } from "react-hook-form"
import toast from "react-hot-toast"
import { GuestFormFields } from "@/components/guests/guest-form-fields"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { getApiErrorMessage } from "@/lib/api/errors"
import {
  fetchGuestDetails,
  guestsQueryKey,
  IdDocumentUploadError,
  updateGuest,
  uploadPickedIdDocument,
} from "@/lib/api/guests"
import {
  guestSchema,
  toGuestFormValues,
  toGuestPayload,
  type GuestValues,
} from "@/lib/schemas/guests"
import { hasPermission } from "@/lib/roles"
import type { Guest } from "@/lib/types"
import { useAuth } from "@/providers/auth-provider"

interface EditGuestDialogProps {
  guest: Guest
  open: boolean
  onOpenChange: (open: boolean) => void
}

/**
 * Edits a guest via `PATCH /guests/{id}`, then uploads a newly picked ID
 * document to `POST /guests/{id}/id-document`. If only the upload fails the
 * details lock and resubmitting retries just the upload. The form is only
 * mounted while open so every open re-seeds from the latest `guest`.
 */
function EditGuestDialog(props: EditGuestDialogProps) {
  if (!props.open) return null
  return <EditGuestGate {...props} />
}

/**
 * PII is masked for receptionists, so the form must fetch the real values
 * (an audited reveal) before it can seed its inputs. Seeding masked values
 * would overwrite the guest's real contact details on save.
 */
function EditGuestGate({ guest, onOpenChange }: EditGuestDialogProps) {
  const { user } = useAuth()
  const canViewPii = hasPermission(user?.permissions, "guests:pii:view")
  const canRevealPii = hasPermission(user?.permissions, "guests:pii:reveal")
  const needsReveal = guest.pii_masked && !canViewPii

  const reveal = useQuery({
    queryKey: ["guests", guest.guest_id, "edit-pii"],
    queryFn: () => fetchGuestDetails(guest.guest_id, true),
    enabled: needsReveal && canRevealPii,
    staleTime: 0,
    gcTime: 0,
  })

  if (!needsReveal) {
    return <EditGuestForm guest={guest} open onOpenChange={onOpenChange} />
  }

  if (!canRevealPii) return null

  if (reveal.isPending) {
    return (
      <Dialog open onOpenChange={onOpenChange}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-heading text-xl font-bold">
              Revealing contact details…
            </DialogTitle>
            <DialogDescription>
              The reveal is recorded in the audit log before the form opens.
            </DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    )
  }

  if (reveal.isError || !reveal.data) {
    return (
      <Dialog open onOpenChange={onOpenChange}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-heading text-xl font-bold">
              We couldn&apos;t reveal this guest
            </DialogTitle>
            <DialogDescription>
              Try again, or ask a manager to update the record.
            </DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    )
  }

  return <EditGuestForm guest={reveal.data} open onOpenChange={onOpenChange} />
}

function EditGuestForm({ guest, onOpenChange }: EditGuestDialogProps) {
  const queryClient = useQueryClient()
  // Set once the details are saved so a failed upload can be retried
  // without patching the guest again.
  const [savedGuest, setSavedGuest] = useState<Guest | null>(null)
  const [uploadProgress, setUploadProgress] = useState<number | null>(null)

  const form = useForm<GuestValues>({
    resolver: zodResolver(guestSchema),
    defaultValues: toGuestFormValues(guest),
  })
  const {
    handleSubmit,
    setError,
    formState: { errors },
  } = form

  const mutation = useMutation({
    mutationFn: async (values: GuestValues) => {
      let saved = savedGuest
      if (!saved) {
        saved = await updateGuest(guest.guest_id, toGuestPayload(values))
        setSavedGuest(saved)
        queryClient.invalidateQueries({ queryKey: guestsQueryKey })
      }
      await uploadPickedIdDocument(
        saved.guest_id,
        values.id_document,
        setUploadProgress
      )
      return saved
    },
    onSuccess: async (saved) => {
      // Prefix key: refreshes the list and this guest's details together.
      await queryClient.invalidateQueries({ queryKey: guestsQueryKey })
      toast.success(`${saved.full_name}'s details were updated.`)
      onOpenChange(false)
    },
    onError: (error) => {
      setUploadProgress(null)
      if (error instanceof IdDocumentUploadError) {
        setError("root", {
          message: `The details were saved, but the ID document didn't upload: ${getApiErrorMessage(
            error.cause,
            "something went wrong."
          )} Try again to retry the upload, or cancel to add it later.`,
        })
        return
      }
      setError("root", {
        message: getApiErrorMessage(
          error,
          "We couldn't update the guest. Try again."
        ),
      })
    },
  })

  function handleOpenChange(next: boolean) {
    // Ignore Escape / backdrop clicks while a request is in flight.
    if (mutation.isPending) return
    if (!next) onOpenChange(false)
  }

  return (
    <Dialog open onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="font-heading text-xl font-bold">
            Update {guest.full_name}
          </DialogTitle>
          <DialogDescription>
            Changes apply to this guest&apos;s record and future bookings.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={handleSubmit((values) => mutation.mutate(values))}
          noValidate
        >
          <fieldset
            disabled={mutation.isPending}
            className="grid min-w-0 gap-4"
          >
            <GuestFormFields
              form={form}
              pending={mutation.isPending}
              detailsLocked={Boolean(savedGuest)}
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
                    {savedGuest
                      ? uploadProgress != null
                        ? `Uploading ${uploadProgress}%`
                        : "Uploading ID"
                      : "Saving"}
                  </span>
                ) : savedGuest ? (
                  "Retry ID upload"
                ) : (
                  "Save changes"
                )}
              </Button>
            </DialogFooter>
          </fieldset>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export { EditGuestDialog }
