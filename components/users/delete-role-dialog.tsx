"use client"

import { useState } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import toast from "react-hot-toast"
import { ConfirmDialog } from "@/components/confirm-dialog"
import { getApiErrorMessage } from "@/lib/api/errors"
import { deleteRole, rolesQueryKey } from "@/lib/api/roles"
import { usersQueryKey } from "@/lib/api/users"
import type { Role } from "@/lib/types"

/** Confirms and deletes a custom role that is no longer assigned to anyone. */
export function DeleteRoleDialog({
  role,
  open,
  onOpenChange,
}: {
  role: Role | null
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const queryClient = useQueryClient()
  const [error, setError] = useState<string | null>(null)

  const mutation = useMutation({
    mutationFn: () => {
      if (!role) throw new Error("Role not selected")
      return deleteRole(role.name)
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: rolesQueryKey }),
        queryClient.invalidateQueries({ queryKey: usersQueryKey }),
      ])
      toast.success(`${role?.label ?? "Role"} deleted.`)
      setError(null)
      onOpenChange(false)
    },
    onError: (err) => {
      setError(
        getApiErrorMessage(
          err,
          "We couldn't delete this role. Reassign any users first and try again."
        )
      )
    },
  })

  if (!role) return null

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(next) => {
        if (!mutation.isPending) {
          setError(null)
          onOpenChange(next)
        }
      }}
      title={`Delete ${role.label}?`}
      description={`This permanently removes the ${role.label} role and its permissions. A role assigned to any user cannot be deleted until those users are moved to another role.`}
      confirmLabel="Delete role"
      pendingLabel="Deleting"
      destructive
      isPending={mutation.isPending}
      error={error}
      onConfirm={() => {
        setError(null)
        mutation.mutate()
      }}
    />
  )
}
