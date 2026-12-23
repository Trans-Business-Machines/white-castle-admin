"use client"

import { useMemo, useState, type FormEvent } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { cn } from "cn"
import { CircleCheck, CircleX, CreditCard, Loader, Plus } from "lucide-react"
import toast from "react-hot-toast"
import { bookingsQueryKey, groupQueryKey } from "@/lib/api/bookings"
import { getApiErrorMessage } from "@/lib/api/errors"
import {
  createGroupPayment,
  fetchGroupPayments,
  groupPaymentsQueryKey,
  paymentsQueryKey,
  rejectGroupPayment,
  verifyGroupPayment,
} from "@/lib/api/payments"
import { unitsQueryKey } from "@/lib/api/units"
import { formatAmount, formatTimestamp, humanizeSlug } from "@/lib/format"
import {
  getPaymentMethodLabel,
  getPaymentRecordStatusClasses,
  getPaymentTypeLabel,
} from "@/lib/payments"
import { hasPermission } from "@/lib/roles"
import { PAYMENT_METHODS } from "@/lib/schemas/payments"
import type { BookingGroup, Payment } from "@/lib/types"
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
import { useAuth } from "@/providers/auth-provider"

interface GroupPaymentBatch {
  id: string
  payments: Payment[]
  amount: number
  currency: string
  method: string
  reference: string | null
  payment_type: string
  notes: string | null
  created_at: string
  status: "pending" | "verified" | "rejected" | "partially_verified"
}

function buildBatches(payments: Payment[]): GroupPaymentBatch[] {
  const map = new Map<string, Payment[]>()
  for (const payment of payments) {
    const key = payment.group_payment_id ?? payment.payment_id
    const rows = map.get(key) ?? []
    rows.push(payment)
    map.set(key, rows)
  }
  return Array.from(map.entries()).map(([id, rows]) => {
    const statuses = rows.map((row) => row.status.toLowerCase())
    const status: GroupPaymentBatch["status"] = statuses.includes("pending")
      ? "pending"
      : statuses.every((status) => status === "verified")
        ? "verified"
        : statuses.some((status) => status === "verified")
          ? "partially_verified"
          : "rejected"
    return {
      id,
      payments: rows,
      amount: Math.round(
        rows.reduce((sum, row) => sum + Number(row.amount || 0), 0) * 100
      ) / 100,
      currency: rows[0]?.currency ?? "KES",
      method: rows[0]?.method ?? "",
      reference: rows[0]?.reference ?? null,
      payment_type: rows[0]?.payment_type ?? "",
      notes: rows[0]?.notes ?? null,
      created_at: rows[0]?.created_at ?? "",
      status,
    }
  })
}

function BatchStatusBadge({ status }: { status: GroupPaymentBatch["status"] }) {
  const tone =
    status === "partially_verified"
      ? getPaymentRecordStatusClasses("pending")
      : getPaymentRecordStatusClasses(status)
  const label =
    status === "partially_verified" ? "Partially verified" : humanizeSlug(status)
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
        tone
      )}
    >
      {label}
    </span>
  )
}

export function GroupPaymentsSection({ group }: { group: BookingGroup }) {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const [recordOpen, setRecordOpen] = useState(false)
  const [rejectBatch, setRejectBatch] = useState<GroupPaymentBatch | null>(null)
  const permissions = user?.permissions
  const canView = hasPermission(permissions, "payments:view")
  const canCreate = hasPermission(permissions, "payments:create")
  const canVerify = hasPermission(permissions, "payments:verify")
  const canReject = hasPermission(permissions, "payments:reject")

  const query = useQuery({
    queryKey: groupPaymentsQueryKey(group.group_id),
    queryFn: () => fetchGroupPayments(group.group_id),
    enabled: canView,
  })
  const batches = useMemo(() => buildBatches(query.data ?? []), [query.data])

  function invalidate() {
    return Promise.all([
      queryClient.invalidateQueries({
        queryKey: groupPaymentsQueryKey(group.group_id),
      }),
      queryClient.invalidateQueries({ queryKey: groupQueryKey(group.group_id) }),
      queryClient.invalidateQueries({ queryKey: bookingsQueryKey }),
      queryClient.invalidateQueries({ queryKey: paymentsQueryKey }),
      queryClient.invalidateQueries({ queryKey: unitsQueryKey }),
    ])
  }

  const verifyMutation = useMutation({
    mutationFn: (groupId: string) => verifyGroupPayment(groupId),
    onSuccess: async () => {
      await invalidate()
      toast.success("Group payment verified and applied to the rooms.")
    },
    onError: (error) => {
      toast.error(
        getApiErrorMessage(error, "We couldn't verify this group payment.")
      )
    },
  })

  if (!canView) return null

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-heading text-lg font-bold">Group payments</h2>
          <p className="text-sm text-muted-foreground">
            One company payment is split across the linked rooms in proportion
            to each room&apos;s outstanding balance.
          </p>
        </div>
        {canCreate ? (
          <Button
            type="button"
            onClick={() => setRecordOpen(true)}
            disabled={group.balance_amount <= 0.005}
            className="h-10 rounded-full bg-brand-azure px-5 text-white hover:bg-brand-azure/90"
          >
            <Plus aria-hidden="true" />
            Record group payment
          </Button>
        ) : null}
      </div>

      {query.isPending ? (
        <p className="inline-flex items-center gap-2 text-sm text-muted-foreground">
          <Loader aria-hidden="true" className="size-4 animate-spin" />
          Loading group payments…
        </p>
      ) : query.isError ? (
        <p className="text-sm text-destructive">
          We couldn&apos;t load group payments.{" "}
          <button
            type="button"
            onClick={() => query.refetch()}
            className="font-semibold underline underline-offset-4"
          >
            Retry
          </button>
        </p>
      ) : batches.length === 0 ? (
        <p className="rounded-lg border bg-muted/20 px-4 py-3 text-sm text-muted-foreground">
          No group payments recorded yet.
        </p>
      ) : (
        <div className="grid gap-3">
          {batches.map((batch) => (
            <div
              key={batch.id}
              className="grid gap-3 rounded-xl border bg-card p-4 shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="grid gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-base font-bold">
                      {formatAmount(batch.amount, batch.currency)}
                    </span>
                    <BatchStatusBadge status={batch.status} />
                    <span className="text-xs text-muted-foreground">
                      {getPaymentTypeLabel(batch.payment_type)}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {getPaymentMethodLabel(batch.method)}
                    {batch.reference ? ` · ${batch.reference}` : ""}
                    {batch.created_at
                      ? ` · ${formatTimestamp(batch.created_at)}`
                      : ""}
                  </p>
                  {batch.notes ? (
                    <p className="text-xs text-muted-foreground">{batch.notes}</p>
                  ) : null}
                </div>
                {batch.status === "pending" && (canVerify || canReject) ? (
                  <div className="flex flex-wrap gap-2">
                    {canVerify ? (
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => verifyMutation.mutate(batch.id)}
                        disabled={verifyMutation.isPending}
                        className="rounded-full bg-emerald-600 text-white hover:bg-emerald-700"
                      >
                        {verifyMutation.isPending ? (
                          <Loader aria-hidden="true" className="animate-spin" />
                        ) : (
                          <CircleCheck aria-hidden="true" />
                        )}
                        Verify
                      </Button>
                    ) : null}
                    {canReject ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setRejectBatch(batch)}
                        className="rounded-full text-destructive"
                      >
                        <CircleX aria-hidden="true" />
                        Reject
                      </Button>
                    ) : null}
                  </div>
                ) : null}
              </div>
              <div className="grid gap-1.5 border-t pt-3 text-xs">
                {batch.payments.map((payment) => (
                  <div
                    key={payment.payment_id}
                    className="flex flex-wrap items-center justify-between gap-2"
                  >
                    <span className="text-muted-foreground">
                      Room booking{" "}
                      <span className="font-mono text-foreground">
                        {payment.booking_ref}
                      </span>
                    </span>
                    <span className="flex items-center gap-2">
                      <span className="font-mono">
                        {formatAmount(payment.amount, payment.currency)}
                      </span>
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[11px] font-semibold",
                          getPaymentRecordStatusClasses(payment.status)
                        )}
                      >
                        {humanizeSlug(payment.status)}
                      </span>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {recordOpen ? (
        <RecordGroupPaymentDialog
          group={group}
          onClose={() => setRecordOpen(false)}
          onSaved={invalidate}
        />
      ) : null}
      {rejectBatch ? (
        <RejectGroupPaymentDialog
          batch={rejectBatch}
          onClose={() => setRejectBatch(null)}
          onRejected={invalidate}
        />
      ) : null}
    </div>
  )
}

function RecordGroupPaymentDialog({
  group,
  onClose,
  onSaved,
}: {
  group: BookingGroup
  onClose: () => void
  onSaved: () => Promise<unknown>
}) {
  const depositOutstanding = Math.max(
    0,
    Math.round((group.deposit_amount - group.paid_amount) * 100) / 100
  )
  const balance = Math.max(0, group.balance_amount)
  const initialType = depositOutstanding > 0 ? "deposit" : "full_payment"
  const [paymentType, setPaymentType] = useState<"deposit" | "full_payment">(
    initialType
  )
  const [amount, setAmount] = useState(
    String(initialType === "deposit" ? depositOutstanding : balance)
  )
  const [method, setMethod] = useState<"mpesa" | "cash">("mpesa")
  const [reference, setReference] = useState("")
  const [notes, setNotes] = useState("")
  const [error, setError] = useState<string | null>(null)

  const mutation = useMutation({
    mutationFn: () =>
      createGroupPayment(group.group_id, {
        amount: Number(amount),
        method,
        reference: method === "cash" ? undefined : reference.trim(),
        payment_type: paymentType,
        notes: notes.trim() || undefined,
      }),
    onSuccess: async () => {
      await onSaved()
      toast.success("Group payment recorded and split across the rooms.")
      onClose()
    },
    onError: (err) => {
      setError(
        getApiErrorMessage(err, "We couldn't record this group payment.")
      )
    },
  })

  function handleTypeChange(next: "deposit" | "full_payment") {
    setPaymentType(next)
    setAmount(String(next === "deposit" ? depositOutstanding : balance))
    setError(null)
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    const numeric = Number(amount)
    if (!Number.isFinite(numeric) || numeric <= 0) {
      setError("Enter a payment amount greater than 0.")
      return
    }
    if (numeric > balance + 0.005) {
      setError(
        `The amount cannot exceed the outstanding balance of ${formatAmount(balance, group.currency)}.`
      )
      return
    }
    if (method === "mpesa" && reference.trim().length === 0) {
      setError("Enter the M-Pesa transaction reference.")
      return
    }
    mutation.mutate()
  }

  return (
    <Dialog
      open
      onOpenChange={(next) => {
        if (mutation.isPending) return
        if (!next) onClose()
      }}
    >
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl font-bold">
            Record group payment
          </DialogTitle>
          <DialogDescription>
            For {group.company_name} ({group.reference}). The payment will be
            split across the group&apos;s {group.room_count} room booking
            {group.room_count === 1 ? "" : "s"}.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-4" noValidate>
          <div className="grid grid-cols-3 gap-2 rounded-lg border bg-muted/20 p-3 text-sm">
            <div>
              <p className="text-xs text-muted-foreground">Total</p>
              <p className="font-mono font-semibold">
                {formatAmount(group.total_amount, group.currency)}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Paid</p>
              <p className="font-mono font-semibold">
                {formatAmount(group.paid_amount, group.currency)}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Balance</p>
              <p className="font-mono font-semibold">
                {formatAmount(balance, group.currency)}
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="group-payment-type">Payment type</Label>
              <Select
                value={paymentType}
                onValueChange={(value) =>
                  handleTypeChange(value as "deposit" | "full_payment")
                }
                disabled={mutation.isPending}
              >
                <SelectTrigger id="group-payment-type" className="h-11 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="deposit">
                    Deposit ({formatAmount(depositOutstanding, group.currency)}{" "}
                    due)
                  </SelectItem>
                  <SelectItem value="full_payment">
                    Full / balance payment
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="group-payment-amount">Amount</Label>
              <Input
                id="group-payment-amount"
                type="number"
                inputMode="decimal"
                min={0.01}
                max={balance}
                step="0.01"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                disabled={mutation.isPending}
                className="h-11"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="group-payment-method">Method</Label>
              <Select
                value={method}
                onValueChange={(value) =>
                  setMethod(value as "mpesa" | "cash")
                }
                disabled={mutation.isPending}
              >
                <SelectTrigger id="group-payment-method" className="h-11 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PAYMENT_METHODS.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="group-payment-reference">
                Transaction reference
                {method === "cash" ? (
                  <span className="ml-1 font-normal text-muted-foreground">
                    (not needed for cash)
                  </span>
                ) : null}
              </Label>
              <Input
                id="group-payment-reference"
                value={reference}
                onChange={(event) => setReference(event.target.value)}
                placeholder={method === "cash" ? "—" : "e.g. ULM7M7D9HK"}
                disabled={mutation.isPending || method === "cash"}
                className="h-11"
              />
            </div>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="group-payment-notes">Notes (optional)</Label>
            <Textarea
              id="group-payment-notes"
              rows={2}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              disabled={mutation.isPending}
              placeholder="e.g. Company deposit via bank/M-Pesa"
            />
          </div>

          {error ? (
            <p
              role="alert"
              className="rounded-md bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
            >
              {error}
            </p>
          ) : null}

          <DialogFooter>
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
              disabled={mutation.isPending}
              className="h-11 rounded-full bg-brand-azure px-5 text-white hover:bg-brand-azure/90"
            >
              {mutation.isPending ? (
                <Loader aria-hidden="true" className="animate-spin" />
              ) : (
                <CreditCard aria-hidden="true" />
              )}
              Record group payment
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function RejectGroupPaymentDialog({
  batch,
  onClose,
  onRejected,
}: {
  batch: GroupPaymentBatch
  onClose: () => void
  onRejected: () => Promise<unknown>
}) {
  const [reason, setReason] = useState("")
  const [error, setError] = useState<string | null>(null)
  const mutation = useMutation({
    mutationFn: () =>
      rejectGroupPayment(batch.id, { rejection_reason: reason.trim() }),
    onSuccess: async () => {
      await onRejected()
      toast.success("Group payment rejected.")
      onClose()
    },
    onError: (err) => {
      setError(getApiErrorMessage(err, "We couldn't reject this group payment."))
    },
  })

  function submit(event: FormEvent) {
    event.preventDefault()
    if (reason.trim().length < 5) {
      setError("Give a reason of at least 5 characters.")
      return
    }
    setError(null)
    mutation.mutate()
  }

  return (
    <Dialog
      open
      onOpenChange={(next) => {
        if (mutation.isPending) return
        if (!next) onClose()
      }}
    >
      <DialogContent showCloseButton={false} className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold">
            Reject this group payment?
          </DialogTitle>
          <DialogDescription className="text-base text-muted-foreground">
            The {formatAmount(batch.amount, batch.currency)} group payment will
            be marked as rejected for every room allocation.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-4" noValidate>
          <div className="grid gap-2">
            <Label htmlFor="group-payment-reject-reason">Reason</Label>
            <Textarea
              id="group-payment-reject-reason"
              autoFocus
              rows={3}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              disabled={mutation.isPending}
              placeholder="e.g. The M-Pesa code doesn't match any transaction we received."
            />
          </div>
          {error ? (
            <p
              role="alert"
              className="rounded-md bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
            >
              {error}
            </p>
          ) : null}
          <DialogFooter>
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
              disabled={mutation.isPending}
              className="h-11 rounded-full bg-destructive px-5 text-white hover:bg-destructive/90"
            >
              {mutation.isPending ? (
                <Loader aria-hidden="true" className="animate-spin" />
              ) : (
                <CircleX aria-hidden="true" />
              )}
              Reject payment
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
