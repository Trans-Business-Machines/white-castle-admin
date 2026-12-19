"use client"

import { AlertTriangle, Loader } from "lucide-react"
import { cn } from "cn"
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

interface ConfirmDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description: React.ReactNode
  confirmLabel: string
  pendingLabel?: string
  destructive?: boolean
  isPending?: boolean
  error?: string | null
  onConfirm: () => void
}

/** Generic "are you sure?" dialog with Cancel + Confirm actions. */
function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  pendingLabel = "Working",
  destructive = false,
  isPending = false,
  error,
  onConfirm,
}: ConfirmDialogProps) {
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (isPending) return
        onOpenChange(next)
      }}
    >
      <DialogContent
        showCloseButton={false}
        className="w-[calc(100vw-2rem)] max-w-[calc(100vw-2rem)] gap-5 rounded-2xl p-5 sm:max-w-md sm:p-6 md:max-w-md"
      >
        <DialogHeader>
          <div className="flex items-start gap-3">
            {destructive ? (
              <span className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-full bg-destructive/10 text-destructive">
                <AlertTriangle aria-hidden="true" className="size-5" />
              </span>
            ) : null}
            <div className="grid min-w-0 gap-1.5">
              <DialogTitle className="text-lg leading-snug font-bold sm:text-xl">
                {title}
              </DialogTitle>
              <DialogDescription className="text-sm leading-6 text-muted-foreground sm:text-base">
                {description}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {error ? (
          <p
            role="alert"
            className="rounded-lg bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
          >
            {error}
          </p>
        ) : null}

        <DialogFooter className="gap-2 sm:gap-2.5">
          <DialogClose asChild>
            <Button
              type="button"
              variant="outline"
              disabled={isPending}
              className="h-11 w-full rounded-full px-5 sm:w-auto"
            >
              Cancel
            </Button>
          </DialogClose>
          <Button
            type="button"
            disabled={isPending}
            onClick={onConfirm}
            className={cn(
              "h-11 w-full rounded-full px-5 text-white sm:w-auto",
              destructive
                ? "bg-destructive hover:bg-destructive/90 focus-visible:ring-destructive/30"
                : "bg-brand-azure hover:bg-brand-azure/90 focus-visible:ring-brand-azure/30"
            )}
          >
            {isPending ? (
              <span className="inline-flex items-center gap-2">
                <Loader aria-hidden="true" className="animate-spin" />
                {pendingLabel}
              </span>
            ) : (
              confirmLabel
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export { ConfirmDialog }
