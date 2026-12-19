"use client"

import { useRef, useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { formatDistanceToNow, parseISO } from "date-fns"
import {
  AlertCircle,
  BrushCleaning,
  CheckCheck,
  Clock,
  ImagePlus,
  Loader,
  Play,
  RefreshCw,
  Trash2,
  X,
} from "lucide-react"
import toast from "react-hot-toast"

import { ConfirmDialog } from "@/components/confirm-dialog"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { getApiErrorMessage } from "@/lib/api/errors"
import {
  completeHousekeepingTask,
  deleteHousekeepingPhoto,
  deleteHousekeepingTask,
  fetchHousekeepingStats,
  fetchHousekeepingTasks,
  housekeepingQueryKey,
  housekeepingStatsQueryKey,
  housekeepingTasksQueryKey,
  startHousekeepingTask,
  uploadHousekeepingPhoto,
} from "@/lib/api/housekeeping"
import { bookingsQueryKey } from "@/lib/api/bookings"
import { unitsQueryKey } from "@/lib/api/units"
import { formatTimestamp, humanizeSlug } from "@/lib/format"
import { hasPermission } from "@/lib/roles"
import type {
  HousekeepingPriority,
  HousekeepingTask,
  HousekeepingTaskStatus,
} from "@/lib/types"
import { useAuth } from "@/providers/auth-provider"

type QueueFilter = "pending" | "in_progress" | "completed" | "all"

const FILTERS: { value: QueueFilter; label: string }[] = [
  { value: "pending", label: "Pending" },
  { value: "in_progress", label: "In progress" },
  { value: "completed", label: "Completed" },
  { value: "all", label: "All" },
]

const PRIORITY_CLASSES: Record<HousekeepingPriority, string> = {
  urgent: "bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300",
  high: "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300",
  normal:
    "bg-brand-azure/10 text-brand-azure dark:bg-brand-azure/20 dark:text-sky-300",
  low: "bg-muted text-muted-foreground",
}

const STATUS_CLASSES: Record<HousekeepingTaskStatus, string> = {
  pending:
    "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300",
  in_progress:
    "bg-brand-azure/10 text-brand-azure dark:bg-brand-azure/20 dark:text-sky-300",
  completed:
    "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300",
  skipped: "bg-muted text-muted-foreground",
}

const PRIORITY_ORDER: Record<HousekeepingPriority, number> = {
  urgent: 0,
  high: 1,
  normal: 2,
  low: 3,
}

function PriorityBadge({ priority }: { priority: HousekeepingPriority }) {
  return (
    <span
      className={`inline-flex h-5 items-center rounded-full px-2 text-[11px] font-bold tracking-wide uppercase ${PRIORITY_CLASSES[priority]}`}
    >
      {priority}
    </span>
  )
}

function StatusBadge({ status }: { status: HousekeepingTaskStatus }) {
  return (
    <span
      className={`inline-flex h-5 items-center rounded-full px-2 text-[11px] font-bold tracking-wide uppercase ${STATUS_CLASSES[status]}`}
    >
      {humanizeSlug(status)}
    </span>
  )
}

function TaskCard({ task }: { task: HousekeepingTask }) {
  const queryClient = useQueryClient()
  const fileInput = useRef<HTMLInputElement>(null)
  const { user } = useAuth()
  const canStart = hasPermission(user?.permissions, "housekeeping:start")
  const canComplete = hasPermission(user?.permissions, "housekeeping:complete")
  const canAddPhoto = hasPermission(user?.permissions, "housekeeping:photos")
  const canDelete = hasPermission(user?.permissions, "housekeeping:delete")
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [photoToDelete, setPhotoToDelete] = useState<string | null>(null)
  const [photoError, setPhotoError] = useState<string | null>(null)
  const photoIds = task.photo_ids ?? []

  const invalidate = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: housekeepingQueryKey }),
      queryClient.invalidateQueries({ queryKey: unitsQueryKey }),
      queryClient.invalidateQueries({ queryKey: bookingsQueryKey }),
    ])

  const start = useMutation({
    mutationFn: () => startHousekeepingTask(task.task_id),
    onSuccess: async () => {
      await invalidate()
      toast.success(`Started cleaning room ${task.room_number}.`)
    },
    onError: (error) =>
      toast.error(
        getApiErrorMessage(error, "Couldn't start this cleaning task.")
      ),
  })

  const complete = useMutation({
    mutationFn: () => completeHousekeepingTask(task.task_id),
    onSuccess: async () => {
      await invalidate()
      toast.success(`Room ${task.room_number} cleaned.`)
    },
    onError: (error) =>
      toast.error(
        getApiErrorMessage(error, "Couldn't complete this cleaning task.")
      ),
  })

  const photo = useMutation({
    mutationFn: (file: File) => uploadHousekeepingPhoto(task.task_id, file),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: housekeepingQueryKey })
      toast.success(`Photo added for room ${task.room_number}.`)
    },
    onError: (error) =>
      toast.error(getApiErrorMessage(error, "Couldn't upload the photo.")),
  })

  const removeTask = useMutation({
    mutationFn: () => deleteHousekeepingTask(task.task_id),
    onSuccess: async () => {
      await invalidate()
      toast.success(`Cleaning task for room ${task.room_number} deleted.`)
      setDeleteOpen(false)
      setDeleteError(null)
    },
    onError: (error) =>
      setDeleteError(
        getApiErrorMessage(error, "Couldn't delete this cleaning task.")
      ),
  })

  const removePhoto = useMutation({
    mutationFn: (fileId: string) =>
      deleteHousekeepingPhoto(task.task_id, fileId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: housekeepingQueryKey })
      toast.success("Photo removed.")
      setPhotoToDelete(null)
      setPhotoError(null)
    },
    onError: (error) =>
      setPhotoError(getApiErrorMessage(error, "Couldn't remove this photo.")),
  })

  const busy =
    start.isPending ||
    complete.isPending ||
    photo.isPending ||
    removeTask.isPending ||
    removePhoto.isPending
  const hasPrimaryAction =
    (task.status === "pending" && canStart) ||
    (task.status === "in_progress" && canComplete)

  return (
    <Card className="gap-0 overflow-hidden rounded-2xl p-0">
      <div className="flex items-start justify-between gap-3 border-b border-border/60 bg-muted/20 px-4 py-3.5 sm:px-5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-heading text-lg font-bold text-foreground">
              Room {task.room_number}
            </h3>
            <PriorityBadge priority={task.priority} />
          </div>
          <p className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-muted-foreground sm:text-sm">
            <span>{humanizeSlug(task.task_type)}</span>
            <span aria-hidden="true">·</span>
            <span>
              created{" "}
              {formatDistanceToNow(parseISO(task.created_at), {
                addSuffix: true,
              })}
            </span>
          </p>
        </div>
        <StatusBadge status={task.status} />
      </div>

      <div className="grid gap-3 px-4 py-3.5 sm:px-5">
        {task.notes ? (
          <p className="rounded-lg bg-muted/60 px-3 py-2 text-sm leading-5 text-muted-foreground">
            {task.notes}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <Clock aria-hidden="true" className="size-3.5" />
            {task.started_at
              ? `Started ${formatTimestamp(task.started_at)}`
              : "Not started"}
          </span>
          {task.completed_at ? (
            <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300">
              <CheckCheck aria-hidden="true" className="size-3.5" />
              Completed {formatTimestamp(task.completed_at)}
            </span>
          ) : null}
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className={`size-1.5 rounded-full ${
                task.assigned_to
                  ? "bg-brand-azure"
                  : "bg-muted-foreground/40"
              }`}
            />
            {task.assigned_to ? "Assigned" : "Unassigned"}
          </span>
        </div>

        {task.photos.length > 0 ? (
          <div className="flex flex-wrap items-center gap-3 pt-0.5">
            {task.photos.slice(0, 6).map((url, index) => {
              const fileId = photoIds[index]
              return (
                <div key={url} className="relative">
                  <a
                    href={url}
                    target="_blank"
                    rel="noreferrer"
                    title="Open photo in new tab"
                    className="block overflow-hidden rounded-lg ring-1 ring-border transition hover:ring-2 hover:ring-brand-azure/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-azure"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={url}
                      alt={`Room ${task.room_number} cleaning photo`}
                      className="size-20 object-cover sm:size-16"
                    />
                  </a>
                  {canDelete && fileId ? (
                    <button
                      type="button"
                      disabled={busy}
                      aria-label={`Remove photo from room ${task.room_number}`}
                      title="Remove photo"
                      onClick={() => {
                        setPhotoError(null)
                        setPhotoToDelete(fileId)
                      }}
                      className="absolute -top-2 -right-2 inline-flex size-8 items-center justify-center rounded-full border border-border bg-background text-muted-foreground shadow-sm transition hover:border-destructive/50 hover:bg-destructive hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-destructive/40 disabled:opacity-50 sm:size-7"
                    >
                      <X
                        aria-hidden="true"
                        className="size-4 sm:size-3.5"
                      />
                    </button>
                  ) : null}
                </div>
              )
            })}
            {task.photos.length > 6 ? (
              <span className="text-xs text-muted-foreground">
                +{task.photos.length - 6} more
              </span>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="flex items-center gap-2 border-t border-border/60 bg-muted/20 px-4 py-3 sm:px-5">
        {task.status === "pending" && canStart ? (
          <Button
            type="button"
            size="sm"
            disabled={busy}
            onClick={() => start.mutate()}
            className="h-10 flex-1 rounded-full bg-brand-azure px-4 text-white hover:bg-brand-azure/90 sm:h-9 sm:flex-none"
          >
            {start.isPending ? (
              <Loader aria-hidden="true" className="animate-spin" />
            ) : (
              <Play aria-hidden="true" />
            )}
            Start cleaning
          </Button>
        ) : null}

        {task.status === "in_progress" && canComplete ? (
          <Button
            type="button"
            size="sm"
            disabled={busy}
            onClick={() => complete.mutate()}
            className="h-10 flex-1 rounded-full bg-emerald-600 px-4 text-white hover:bg-emerald-600/90 sm:h-9 sm:flex-none"
          >
            {complete.isPending ? (
              <Loader aria-hidden="true" className="animate-spin" />
            ) : (
              <CheckCheck aria-hidden="true" />
            )}
            Mark clean
          </Button>
        ) : null}

        {canAddPhoto ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={busy}
            onClick={() => fileInput.current?.click()}
            className={`h-10 rounded-full px-3.5 sm:h-9 ${
              hasPrimaryAction ? "flex-1 sm:flex-none" : ""
            }`}
          >
            {photo.isPending ? (
              <Loader aria-hidden="true" className="animate-spin" />
            ) : (
              <ImagePlus aria-hidden="true" />
            )}
            Add photo
          </Button>
        ) : null}
        {canDelete ? (
          <Button
            type="button"
            size="icon"
            variant="ghost"
            disabled={busy}
            aria-label={`Delete cleaning task for room ${task.room_number}`}
            title="Delete cleaning task"
            onClick={() => {
              setDeleteError(null)
              setDeleteOpen(true)
            }}
            className="ml-auto size-10 shrink-0 rounded-full text-muted-foreground hover:bg-destructive/10 hover:text-destructive sm:size-9"
          >
            {removeTask.isPending ? (
              <Loader aria-hidden="true" className="animate-spin" />
            ) : (
              <Trash2 aria-hidden="true" />
            )}
          </Button>
        ) : null}
        {canAddPhoto ? (
          <input
            ref={fileInput}
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={(event) => {
              const file = event.target.files?.[0]
              event.target.value = ""
              if (file) photo.mutate(file)
            }}
          />
        ) : null}
      </div>

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={(open) => {
          if (removeTask.isPending) return
          setDeleteOpen(open)
          if (!open) setDeleteError(null)
        }}
        title={`Delete cleaning task for room ${task.room_number}?`}
        description={`This permanently removes the ${humanizeSlug(
          task.status
        ).toLowerCase()} cleaning task${
          task.photos.length > 0
            ? ` and its ${task.photos.length} ${
                task.photos.length === 1 ? "photo" : "photos"
              }`
            : ""
        }. This can't be undone.`}
        confirmLabel="Delete task"
        pendingLabel="Deleting"
        destructive
        isPending={removeTask.isPending}
        error={deleteError}
        onConfirm={() => removeTask.mutate()}
      />

      <ConfirmDialog
        open={Boolean(photoToDelete)}
        onOpenChange={(open) => {
          if (removePhoto.isPending) return
          if (!open) {
            setPhotoToDelete(null)
            setPhotoError(null)
          }
        }}
        title={`Remove photo from room ${task.room_number}?`}
        description="This permanently deletes the photo from this cleaning task. This can't be undone."
        confirmLabel="Remove photo"
        pendingLabel="Removing"
        destructive
        isPending={removePhoto.isPending}
        error={photoError}
        onConfirm={() => {
          if (photoToDelete) removePhoto.mutate(photoToDelete)
        }}
      />
    </Card>
  )
}

function StatCard({
  label,
  value,
  className,
}: {
  label: string
  value: number
  className: string
}) {
  return (
    <Card className="gap-1 rounded-2xl p-3 sm:p-4" size="sm">
      <p
        className={`font-heading text-2xl leading-none font-bold tabular-nums sm:text-3xl ${className}`}
      >
        {value}
      </p>
      <p className="mt-1 truncate text-[10px] font-semibold tracking-wide text-muted-foreground uppercase sm:text-xs">
        {label}
      </p>
    </Card>
  )
}

export function HousekeepingView() {
  const [filter, setFilter] = useState<QueueFilter>("pending")

  const tasks = useQuery({
    queryKey: housekeepingTasksQueryKey(),
    queryFn: () => fetchHousekeepingTasks(),
    staleTime: 15_000,
  })
  const stats = useQuery({
    queryKey: housekeepingStatsQueryKey,
    queryFn: fetchHousekeepingStats,
    staleTime: 15_000,
  })

  const all = tasks.data ?? []
  const counts = {
    pending: all.filter((task) => task.status === "pending").length,
    in_progress: all.filter((task) => task.status === "in_progress").length,
    completed: all.filter((task) => task.status === "completed").length,
    all: all.length,
  }

  const visible = (
    filter === "all" ? all : all.filter((task) => task.status === filter)
  ).sort((a, b) => {
    const priority = PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]
    return priority !== 0
      ? priority
      : new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
  })

  return (
    <section className="space-y-5">
      <div>
        <div className="flex items-center justify-between gap-3 sm:items-end">
          <div className="flex min-w-0 items-start gap-3">
            <span className="hidden size-11 shrink-0 items-center justify-center rounded-xl bg-brand-azure/10 text-brand-azure sm:inline-flex">
              <BrushCleaning aria-hidden="true" className="size-5" />
            </span>
            <div className="min-w-0">
              <p className="font-heading text-xs font-semibold tracking-wide text-iron uppercase">
                Cleaning queue
              </p>
              <h1 className="mt-1 flex items-center gap-2 font-heading text-2xl font-bold text-foreground">
                <BrushCleaning
                  aria-hidden="true"
                  className="size-6 text-brand-azure sm:hidden"
                />
                Housekeeping
              </h1>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            aria-label="Refresh housekeeping tasks"
            title="Refresh"
            onClick={() => {
              void tasks.refetch()
              void stats.refetch()
            }}
            disabled={tasks.isFetching}
            className="size-10 shrink-0 rounded-full px-0 sm:w-auto sm:px-4"
          >
            <RefreshCw
              aria-hidden="true"
              className={tasks.isFetching ? "animate-spin" : undefined}
            />
            <span className="hidden sm:inline">Refresh</span>
          </Button>
        </div>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
          Turnover tasks appear automatically when a guest checks out or a room
          needs attention. Start a clean, add a photo and mark the room ready.
        </p>
      </div>

      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        <StatCard
          label="Pending"
          value={stats.data?.pending ?? counts.pending}
          className="text-amber-600 dark:text-amber-400"
        />
        <StatCard
          label="In progress"
          value={stats.data?.in_progress ?? counts.in_progress}
          className="text-brand-azure"
        />
        <StatCard
          label="Completed"
          value={stats.data?.completed ?? counts.completed}
          className="text-emerald-600 dark:text-emerald-400"
        />
      </div>

      <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-border/70 bg-muted/40 p-1.5 sm:flex sm:w-fit sm:flex-wrap">
        {FILTERS.map((option) => {
          const active = filter === option.value
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={active}
              onClick={() => setFilter(option.value)}
              className={`inline-flex h-9 items-center justify-center gap-2 rounded-full px-3.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-azure/40 ${
                active
                  ? "bg-brand-azure text-white shadow-sm"
                  : "text-muted-foreground hover:bg-background hover:text-foreground"
              }`}
            >
              {option.label}
              <span
                className={`rounded-full px-1.5 text-xs tabular-nums ${
                  active
                    ? "bg-white/20 text-white"
                    : "bg-background text-muted-foreground"
                }`}
              >
                {counts[option.value]}
              </span>
            </button>
          )
        })}
      </div>

      {tasks.isError ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-destructive/20 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          <span className="inline-flex items-center gap-2">
            <AlertCircle aria-hidden="true" className="size-4" />
            {getApiErrorMessage(
              tasks.error,
              "We couldn't load the housekeeping queue."
            )}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void tasks.refetch()}
            className="h-9 rounded-full"
          >
            Retry
          </Button>
        </div>
      ) : null}

      {tasks.isPending ? (
        <div className="grid gap-3 lg:grid-cols-2">
          {[0, 1, 2, 3].map((key) => (
            <Card key={key} className="h-48 animate-pulse rounded-2xl bg-muted/40 p-4" />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <Card className="items-center gap-3 rounded-2xl px-6 py-10 text-center sm:py-12">
          <span className="flex size-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
            <CheckCheck aria-hidden="true" className="size-6" />
          </span>
          <div className="grid gap-1.5">
            <p className="font-heading text-lg font-semibold">
              {filter === "pending"
                ? "No rooms waiting to be cleaned."
                : `No ${filter.replace("_", " ")} tasks.`}
            </p>
            <p className="mx-auto max-w-md text-sm leading-6 text-muted-foreground">
              New cleaning tasks appear here automatically when a guest checks
              out.
            </p>
          </div>
        </Card>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {visible.map((task) => (
            <TaskCard key={task.task_id} task={task} />
          ))}
        </div>
      )}
    </section>
  )
}
