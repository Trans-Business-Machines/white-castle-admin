"use client"

import { useState } from "react"
import { cn } from "cn"
import { Check, ChevronsUpDown } from "lucide-react"
import { isRoomBookable } from "@/components/bookings/room-select"
import { Button } from "@/components/ui/button"
import {
  Command,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { formatAmount, humanizeSlug } from "@/lib/format"
import type { Unit } from "@/lib/types"
import { getRoomTypeLabel } from "@/lib/units"

interface GroupRoomPickerProps {
  id: string
  selectedIds: string[]
  onToggle: (room: Unit) => void
  rooms: Unit[] | undefined
  loading: boolean
  disabled?: boolean
  invalid?: boolean
  describedBy?: string
  className?: string
}

/** Searchable multi-select room picker for the company group booking form. */
export function GroupRoomPicker({
  id,
  selectedIds,
  onToggle,
  rooms,
  loading,
  disabled,
  invalid,
  describedBy,
  className,
}: GroupRoomPickerProps) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const selectedSet = new Set(selectedIds)
  const term = query.trim().toLowerCase()
  const visibleRooms = (rooms ?? []).filter((room) => {
    if (!term) return true
    return [
      room.room_number,
      getRoomTypeLabel(room.room_type),
      humanizeSlug(room.status),
    ].some((text) => text.toLowerCase().includes(term))
  })

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (!next) setQuery("")
      }}
      modal
    >
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          aria-invalid={invalid}
          aria-describedby={describedBy}
          disabled={disabled || loading || !rooms}
          className={cn(
            "h-11 w-full justify-between rounded-lg font-normal",
            selectedIds.length === 0 && "text-muted-foreground",
            className
          )}
        >
          <span className="truncate">
            {selectedIds.length > 0
              ? `${selectedIds.length} room${selectedIds.length === 1 ? "" : "s"} selected`
              : loading
                ? "Loading rooms…"
                : "Choose rooms"}
          </span>
          <ChevronsUpDown aria-hidden="true" className="ml-2 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-(--radix-popover-trigger-width) p-0"
      >
        <Command shouldFilter={false}>
          <CommandInput
            placeholder="Search room number or type"
            value={query}
            onValueChange={setQuery}
          />
          <CommandList className="max-h-72">
            {visibleRooms.length === 0 ? (
              <p className="py-6 text-center text-sm">No room found.</p>
            ) : null}
            <CommandGroup>
              {visibleRooms.map((room) => {
                const bookable = isRoomBookable(room)
                const selected = selectedSet.has(room.room_id)
                return (
                  <CommandItem
                    key={room.room_id}
                    value={room.room_number}
                    keywords={[
                      room.room_number,
                      getRoomTypeLabel(room.room_type),
                      humanizeSlug(room.status),
                    ]}
                    disabled={!bookable}
                    onSelect={() => onToggle(room)}
                  >
                    <span
                      className={cn(
                        "flex size-4 shrink-0 items-center justify-center rounded border",
                        selected
                          ? "border-brand-azure bg-brand-azure text-white"
                          : "border-border"
                      )}
                    >
                      {selected ? (
                        <Check aria-hidden="true" className="size-3" />
                      ) : null}
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate">
                        Room {room.room_number} ·{" "}
                        {getRoomTypeLabel(room.room_type)}
                      </span>
                      <span className="truncate text-xs text-muted-foreground">
                        Up to {room.max_occupancy} guests ·{" "}
                        {formatAmount(room.base_rate, "KES")} room only
                        {room.status.toLowerCase() === "available"
                          ? ""
                          : ` · ${humanizeSlug(room.status)}`}
                        {bookable ? "" : " · unavailable"}
                      </span>
                    </span>
                  </CommandItem>
                )
              })}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
