"use client"

import { useState } from "react"
import Link from "next/link"
import { useQuery } from "@tanstack/react-query"
import { Eye } from "lucide-react"
import { PaymentStatusBadge } from "@/components/bookings/booking-status-badge"
import { TablePagination } from "@/components/table-pagination"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  TableError,
  TableMessageRow,
  TableSkeletonRows,
  tableHeadClassName,
} from "@/components/users/table-state"
import { SearchInput } from "@/components/users/table-toolbar"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import { usePagination } from "@/hooks/use-pagination"
import { fetchGroupBookings, groupsListQueryKey } from "@/lib/api/bookings"
import { formatAmount, formatDate } from "@/lib/format"

const COLUMNS = 9

/** Company / group bookings list with company/reference search. */
export function GroupBookingsList() {
  const [search, setSearch] = useState("")
  const query = useDebouncedValue(search.trim(), 300)
  const list = useQuery({
    queryKey: groupsListQueryKey(query),
    queryFn: () => fetchGroupBookings(query),
  })
  const rows = list.data ?? []
  const pagination = usePagination(rows)

  function handleSearch(value: string) {
    setSearch(value)
    pagination.setPage(1)
  }

  return (
    <div className="overflow-hidden rounded-xl bg-card shadow-sm ring-1 ring-foreground/10">
      <div className="flex flex-wrap items-end gap-3 p-4">
        <div className="flex min-w-56 flex-1">
          <SearchInput
            value={search}
            onChange={handleSearch}
            placeholder="Search group ref, company or contact"
            label="Search group bookings"
          />
        </div>
      </div>

      <Table className={list.isPlaceholderData ? "mt-4 opacity-60" : "mt-4"}>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className={tableHeadClassName}>Group ref</TableHead>
            <TableHead className={tableHeadClassName}>Company</TableHead>
            <TableHead className={tableHeadClassName}>Contact</TableHead>
            <TableHead className={tableHeadClassName}>Rooms</TableHead>
            <TableHead className={tableHeadClassName}>Stay</TableHead>
            <TableHead className={tableHeadClassName}>Total</TableHead>
            <TableHead className={tableHeadClassName}>Paid</TableHead>
            <TableHead className={tableHeadClassName}>Payment</TableHead>
            <TableHead className={`${tableHeadClassName} w-24 text-center`}>
              Actions
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {list.isPending ? (
            <TableSkeletonRows columns={COLUMNS} />
          ) : list.isError ? (
            <TableMessageRow columns={COLUMNS}>
              <TableError
                message="We couldn't load group bookings."
                onRetry={() => list.refetch()}
              />
            </TableMessageRow>
          ) : rows.length === 0 ? (
            <TableMessageRow columns={COLUMNS}>
              {query
                ? `No group bookings match "${search.trim()}".`
                : "No group bookings yet. Create the first one above."}
            </TableMessageRow>
          ) : (
            pagination.pageItems.map((group) => (
              <TableRow key={group.group_id} className="h-14">
                <TableCell className="px-4 font-mono text-sm font-semibold">
                  <Link
                    href={`/bookings/groups/${group.group_id}`}
                    className="hover:underline"
                  >
                    {group.reference}
                  </Link>
                </TableCell>
                <TableCell className="px-4 font-semibold">
                  {group.company_name}
                </TableCell>
                <TableCell className="px-4">
                  <div className="flex flex-col">
                    <span>{group.contact_name}</span>
                    <span className="text-xs text-muted-foreground">
                      {group.contact_phone}
                    </span>
                  </div>
                </TableCell>
                <TableCell className="px-4">{group.room_count}</TableCell>
                <TableCell className="px-4">
                  <div className="flex flex-col text-sm">
                    <span>{formatDate(group.check_in_date)}</span>
                    <span className="text-xs text-muted-foreground">
                      to {formatDate(group.check_out_date)}
                    </span>
                  </div>
                </TableCell>
                <TableCell className="px-4 font-mono">
                  {formatAmount(group.total_amount, group.currency)}
                </TableCell>
                <TableCell className="px-4 font-mono">
                  {formatAmount(group.paid_amount, group.currency)}
                </TableCell>
                <TableCell className="px-4">
                  <PaymentStatusBadge status={group.payment_status} />
                </TableCell>
                <TableCell className="px-4 text-center">
                  <Button asChild variant="ghost" size="icon-sm" aria-label={`View group ${group.reference}`}>
                    <Link href={`/bookings/groups/${group.group_id}`}>
                      <Eye aria-hidden="true" />
                    </Link>
                  </Button>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>

      {list.isSuccess ? (
        <TablePagination
          page={pagination.page}
          pageCount={pagination.pageCount}
          pageSize={pagination.pageSize}
          total={pagination.total}
          onPageChange={pagination.setPage}
          itemLabel="group bookings"
        />
      ) : null}
    </div>
  )
}
