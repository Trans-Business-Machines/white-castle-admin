"use client"

import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { KeyRound, Loader, Power, PowerOff, Trash2, UserPlus } from "lucide-react"
import toast from "react-hot-toast"

import { ConfirmDialog } from "@/components/confirm-dialog"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { getApiErrorMessage } from "@/lib/api/errors"
import {
  createOperator,
  deleteOperator,
  fetchOperators,
  operatorsQueryKey,
  resetOperatorPin,
  updateOperator,
} from "@/lib/api/operators"
import { usersQueryKey } from "@/lib/api/users"
import type { AuthUser, UserOperator } from "@/lib/types"

const labelClassName =
  "font-heading text-xs font-semibold tracking-wide text-iron uppercase"
const inputClassName =
  "h-11 rounded-lg border-border bg-canvas px-3.5 text-base focus-visible:border-brand-azure focus-visible:ring-brand-azure/20"

/**
 * Named operators for a shared account. Each person signs in with the shared
 * password plus their own username and PIN, so the audit log names them.
 */
export function OperatorsDialog({
  user,
  open,
  onOpenChange,
}: {
  user: AuthUser
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const queryClient = useQueryClient()
  const query = useQuery({
    queryKey: operatorsQueryKey(user.user_id),
    queryFn: () => fetchOperators(user.user_id),
    enabled: open,
  })

  const [fullName, setFullName] = useState("")
  const [username, setUsername] = useState("")
  const [pin, setPin] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [issued, setIssued] = useState<{ name: string; pin: string } | null>(
    null
  )
  const [deleting, setDeleting] = useState<UserOperator | null>(null)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  function refresh() {
    void queryClient.invalidateQueries({
      queryKey: operatorsQueryKey(user.user_id),
    })
    // The accounts table and role cards show operator names/counts.
    void queryClient.invalidateQueries({ queryKey: usersQueryKey })
  }

  const create = useMutation({
    mutationFn: () =>
      createOperator({
        user_id: user.user_id,
        full_name: fullName.trim(),
        username: username.trim().toLowerCase(),
        pin: pin.trim() || undefined,
      }),
    onSuccess: (created) => {
      setIssued({ name: created.full_name, pin: created.pin })
      setFullName("")
      setUsername("")
      setPin("")
      setError(null)
      refresh()
      toast.success(`${created.full_name} added.`)
    },
    onError: (err) =>
      setError(getApiErrorMessage(err, "We couldn't add this operator.")),
  })

  const reset = useMutation({
    mutationFn: (operatorId: string) => resetOperatorPin(operatorId),
    onSuccess: (result) => {
      setIssued({ name: result.full_name, pin: result.pin })
      refresh()
      toast.success(`New PIN for ${result.full_name}.`)
    },
    onError: (err) =>
      setError(getApiErrorMessage(err, "We couldn't reset that PIN.")),
  })

  const toggle = useMutation({
    mutationFn: ({
      operatorId,
      active,
    }: {
      operatorId: string
      active: boolean
    }) => updateOperator(operatorId, { active }),
    onSuccess: () => refresh(),
    onError: (err) =>
      setError(getApiErrorMessage(err, "We couldn't update that operator.")),
  })

  const remove = useMutation({
    mutationFn: (operator: UserOperator) => deleteOperator(operator.operator_id),
    onSuccess: (_, operator) => {
      refresh()
      setDeleting(null)
      setDeleteError(null)
      toast.success(`${operator.full_name} was removed from this account.`)
    },
    onError: (err) =>
      setDeleteError(
        getApiErrorMessage(err, "We couldn't delete that operator.")
      ),
  })

  const busy =
    create.isPending || reset.isPending || toggle.isPending || remove.isPending
  const accountFullName = user.full_name?.trim()
  const accountLabel = accountFullName || user.username
  const accountOwner = accountFullName
    ? `${accountFullName}'s account`
    : `the ${user.username} account`

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next && remove.isPending) return
        if (!next) {
          setDeleting(null)
          setDeleteError(null)
        }
        onOpenChange(next)
      }}
    >
      <DialogContent>
        <DialogHeader className="gap-1.5 pr-8">
          <DialogTitle className="text-lg font-bold sm:text-xl">
            Operators for {accountLabel}
          </DialogTitle>
          <DialogDescription className="text-sm leading-6 text-muted-foreground sm:text-base">
            People who sign in to {user.email}. Each has their own username and
            PIN so the audit log records who acted.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 sm:gap-5">
          <div className="grid gap-3 rounded-xl border border-border/70 bg-muted/20 p-3.5 sm:p-4">
            <p className="font-heading text-sm font-semibold text-foreground">
              Add an operator
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="operator-full-name" className={labelClassName}>
                  Full name
                </Label>
                <Input
                  id="operator-full-name"
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                  placeholder="Mary Wanjiru"
                  className={inputClassName}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="operator-username" className={labelClassName}>
                  Username
                </Label>
                <Input
                  id="operator-username"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  placeholder="mary"
                  className={inputClassName}
                />
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="operator-pin" className={labelClassName}>
                PIN <span className="font-normal normal-case text-muted-foreground">(optional)</span>
              </Label>
              <Input
                id="operator-pin"
                value={pin}
                onChange={(event) => setPin(event.target.value)}
                placeholder="Leave blank to generate one"
                inputMode="numeric"
                className={inputClassName}
              />
            </div>
            {error ? (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            ) : null}
            <Button
              type="button"
              disabled={busy || !fullName.trim() || !username.trim()}
              onClick={() => create.mutate()}
              className="h-11 w-full rounded-full bg-brand-azure px-5 text-white hover:bg-brand-azure/90 sm:w-fit"
            >
              {create.isPending ? (
                <Loader className="animate-spin" aria-hidden="true" />
              ) : (
                <UserPlus aria-hidden="true" />
              )}
              Add operator
            </Button>
          </div>

          {issued ? (
            <div className="grid gap-2 rounded-xl border border-brand-azure/30 bg-brand-azure/5 p-3.5 sm:p-4">
              <p className="text-sm font-semibold text-foreground">
                PIN for {issued.name}
              </p>
              <p className="font-mono text-2xl font-bold tracking-widest">
                {issued.pin}
              </p>
              <p className="text-xs text-muted-foreground">
                Shown once. Hand it over in person — they will be asked to
                choose their own PIN at sign-in.
              </p>
              <Button
                type="button"
                variant="outline"
                className="h-10 w-full rounded-full px-4 sm:w-fit"
                onClick={() => {
                  void navigator.clipboard?.writeText(issued.pin)
                  toast.success("PIN copied.")
                }}
              >
                Copy PIN
              </Button>
            </div>
          ) : null}

          <div className="grid gap-2">
            <p className="font-heading text-sm font-semibold text-foreground">
              Operators
            </p>
            {query.isPending ? (
              <p className="py-4 text-sm text-muted-foreground">Loading…</p>
            ) : query.isError ? (
              <p className="py-4 text-sm text-destructive">
                We couldn&apos;t load the operators.
              </p>
            ) : (query.data ?? []).length === 0 ? (
              <p className="py-4 text-sm text-muted-foreground">
                No operators yet. This account signs in with its password only.
              </p>
            ) : (
              <ul className="grid gap-2">
                {(query.data ?? []).map((operator) => (
                  <li
                    key={operator.operator_id}
                    className="grid gap-3 rounded-xl border border-border/70 bg-background p-3.5 sm:flex sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-foreground">
                        {operator.full_name}{" "}
                        <span className="font-normal text-muted-foreground">
                          @{operator.username}
                        </span>
                      </p>
                      <p className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1.5">
                          <span
                            aria-hidden="true"
                            className={`size-1.5 rounded-full ${
                              operator.active
                                ? "bg-emerald-500"
                                : "bg-muted-foreground/40"
                            }`}
                          />
                          {operator.active ? "Active" : "Disabled"}
                        </span>
                        {operator.must_change_pin ? (
                          <span>· must change PIN at next sign-in</span>
                        ) : null}
                      </p>
                    </div>
                    <div className="flex w-full items-center gap-2 sm:w-auto sm:justify-end">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={busy}
                        onClick={() => reset.mutate(operator.operator_id)}
                        className="h-9 flex-1 rounded-full sm:flex-none"
                      >
                        <KeyRound aria-hidden="true" />
                        Reset PIN
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={busy}
                        onClick={() =>
                          toggle.mutate({
                            operatorId: operator.operator_id,
                            active: !operator.active,
                          })
                        }
                        className="h-9 flex-1 rounded-full sm:flex-none"
                      >
                        {operator.active ? (
                          <PowerOff aria-hidden="true" />
                        ) : (
                          <Power aria-hidden="true" />
                        )}
                        {operator.active ? "Disable" : "Enable"}
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        disabled={busy}
                        aria-label={`Delete ${operator.full_name}`}
                        title="Delete operator"
                        onClick={() => {
                          setDeleteError(null)
                          setDeleting(operator)
                        }}
                        className="size-9 shrink-0 rounded-full text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                      >
                        <Trash2 aria-hidden="true" />
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </DialogContent>

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => {
          if (remove.isPending) return
          if (!open) {
            setDeleting(null)
            setDeleteError(null)
          }
        }}
        title={
          deleting ? `Delete ${deleting.full_name}?` : "Delete this operator?"
        }
        description={
          deleting
            ? `@${deleting.username} will be permanently removed from ${accountOwner} and can no longer sign in as an operator. Disable instead if they may return.`
            : ""
        }
        confirmLabel="Delete operator"
        pendingLabel="Deleting"
        destructive
        isPending={remove.isPending}
        error={deleteError}
        onConfirm={() => {
          if (deleting) remove.mutate(deleting)
        }}
      />
    </Dialog>
  )
}
