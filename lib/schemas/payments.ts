import { z } from "zod"
import type {
  Booking,
  CompletePaymentParams,
  CreatePaymentPayload,
  RejectPaymentPayload,
  StayChangePaymentType,
} from "@/lib/types"

/** File types accepted as proof of payment: a screenshot image or a PDF. */
export const EVIDENCE_TYPES = [
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "application/pdf",
] as const

/** Largest proof image the picker accepts; images are resized before upload. */
export const EVIDENCE_MAX_BYTES = 25 * 1024 * 1024

/** Largest proof PDF the picker accepts; PDFs are uploaded as picked. */
export const EVIDENCE_PDF_MAX_BYTES = 5 * 1024 * 1024

/** Returns a message when `file` can't be uploaded as proof of payment. */
export function getEvidenceError(file: File) {
  if (!(EVIDENCE_TYPES as readonly string[]).includes(file.type)) {
    return "Use a JPG, PNG, WebP image or a PDF."
  }
  if (file.type === "application/pdf") {
    if (file.size > EVIDENCE_PDF_MAX_BYTES) return "Keep a PDF under 5 MB."
  } else if (file.size > EVIDENCE_MAX_BYTES) {
    return "Keep the image under 25 MB."
  }
  return null
}

export const PAYMENT_METHODS = [
  { value: "mpesa", label: "M-Pesa" },
  { value: "cash", label: "Cash" },
] as const

export const PAYMENT_TYPES = [
  { value: "full_payment", label: "Full payment" },
  { value: "deposit", label: "Deposit" },
] as const

const methodValues = PAYMENT_METHODS.map((method) => method.value) as [
  (typeof PAYMENT_METHODS)[number]["value"],
  ...(typeof PAYMENT_METHODS)[number]["value"][],
]

const typeValues = PAYMENT_TYPES.map((type) => type.value) as [
  (typeof PAYMENT_TYPES)[number]["value"],
  ...(typeof PAYMENT_TYPES)[number]["value"][],
]

/** Cash leaves no transaction reference, so the field is off for it. */
export function isCashMethod(method: string) {
  return method === "cash"
}

const paymentFields = z.object({
  // Both come from the booking combobox: the API wants the id and the
  // reference, and picking one booking fills in both.
  booking_id: z.string().min(1, "Choose a booking."),
  booking_ref: z.string().min(1, "Choose a booking."),
  amount: z
    .number({ error: "Choose a booking and payment type first." })
    .positive("The amount must be greater than 0."),
  method: z.enum(methodValues, { error: "Choose how the guest paid." }),
  payment_type: z.enum(typeValues, { error: "Choose the payment type." }),
  reference: z
    .string()
    .trim()
    .max(100, "Keep the reference under 100 characters."),
  /** Proof of payment; uploaded after the payment record is created. */
  evidence: z
    .array(z.custom<File>((value) => value instanceof File))
    .max(1, "Attach one proof image.")
    .superRefine((files, ctx) => {
      for (const file of files) {
        const message = getEvidenceError(file)
        if (message) {
          ctx.addIssue({ code: "custom", message: `${file.name}: ${message}` })
        }
      }
    }),
})

/** Requires a transaction reference for every method except cash. */
const hasReferenceUnlessCash = (values: {
  method: string
  reference: string
}) => isCashMethod(values.method) || values.reference.length > 0

const referenceRequiredIssue = {
  message: "Enter the transaction reference.",
  path: ["reference"],
  // Still runs while other fields are invalid, so the error shows up
  // alongside theirs instead of only once everything else passes.
  when: (payload: z.core.ParsePayload) =>
    paymentFields.shape.reference.safeParse(
      (payload.value as { reference?: unknown }).reference
    ).success,
}

export const paymentSchema = paymentFields.refine(
  hasReferenceUnlessCash,
  referenceRequiredIssue
)

export type PaymentValues = z.infer<typeof paymentSchema>

export const emptyPaymentValues: PaymentValues = {
  booking_id: "",
  booking_ref: "",
  amount: Number.NaN,
  method: "" as PaymentValues["method"],
  payment_type: "" as PaymentValues["payment_type"],
  reference: "",
  evidence: [],
}

/**
 * Shapes form values into the body `POST /payments/create` expects. The
 * proof image is left out because it goes to `/payments/{id}/evidence`
 * afterwards.
 */
export function toPaymentPayload(
  values: PaymentValues,
  currency?: string | null
): CreatePaymentPayload {
  return {
    booking_id: values.booking_id,
    booking_ref: values.booking_ref,
    amount: values.amount,
    currency: currency ?? "KES",
    method: values.method,
    reference: isCashMethod(values.method) ? "" : values.reference.trim(),
    payment_type: values.payment_type,
  }
}

/**
 * Paying for a stay change (extra nights or extra people): only how it was
 * paid and (for M-Pesa) the transaction reference. The booking, the amount
 * and the type come from the change the backend just priced.
 */
export const stayChangePaymentSchema = paymentFields
  .pick({ method: true, reference: true })
  .refine(hasReferenceUnlessCash, referenceRequiredIssue)

export type StayChangePaymentValues = z.infer<typeof stayChangePaymentSchema>

export const emptyStayChangePaymentValues: StayChangePaymentValues = {
  method: "" as StayChangePaymentValues["method"],
  reference: "",
}

/**
 * The `POST /payments/create` body for a stay change: the booking, its
 * `total_extra_charge` as the amount and `extension` / `extra_persons` as
 * the type.
 */
export function toStayChangePaymentPayload(
  values: StayChangePaymentValues,
  charge: Pick<
    CreatePaymentPayload,
    "booking_id" | "booking_ref" | "amount" | "currency"
  > & {
    payment_type: StayChangePaymentType
  }
): CreatePaymentPayload {
  return {
    ...charge,
    method: values.method,
    reference: isCashMethod(values.method) ? "" : values.reference.trim(),
  }
}

/**
 * Settling the balance on a deposit: the amount, how it was paid and (for
 * M-Pesa) the transaction reference. The booking comes from the deposit.
 */
export const completePaymentSchema = paymentFields
  .pick({ amount: true, method: true, reference: true })
  .refine(hasReferenceUnlessCash, referenceRequiredIssue)

export type CompletePaymentValues = z.infer<typeof completePaymentSchema>

export const emptyCompletePaymentValues: CompletePaymentValues = {
  amount: Number.NaN,
  method: "" as CompletePaymentValues["method"],
  reference: "",
}

/**
 * Shapes the form into the query params `POST /payments/complete/{ref}`
 * expects. Cash sends no `reference`.
 */
export function toCompletePaymentParams(
  values: CompletePaymentValues
): CompletePaymentParams {
  return {
    amount: values.amount,
    method: values.method,
    ...(isCashMethod(values.method)
      ? {}
      : { reference: values.reference.trim() }),
  }
}

/** Rejecting a payment asks for one free-text reason, kept on the record. */
export const rejectPaymentSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(5, "Give a reason of at least 5 characters.")
    .max(500, "Keep the reason under 500 characters."),
})

export type RejectPaymentValues = z.infer<typeof rejectPaymentSchema>

/**
 * Shapes the reason form into the body `PATCH /payments/{id}/reject`
 * expects.
 */
export function toRejectPaymentPayload(
  values: RejectPaymentValues
): RejectPaymentPayload {
  return { rejection_reason: values.reason.trim() }
}

/** A booking can be paid for while nothing has been settled against it yet. */
export const UNPAID_STATUS = "unpaid"

export function isUnpaidBooking(booking: Booking) {
  return booking.payment_status.toLowerCase() === UNPAID_STATUS
}
