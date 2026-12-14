"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Calendars,
  CheckCircle2,
  Info,
  LogIn,
  NotebookPen,
  Search,
  ShieldCheck,
  Sparkles,
  UserCog,
} from "lucide-react"

import {
  GROUP_ORDER,
  SECTIONS,
  type Block,
  type GuideSection,
  type NoteTone,
} from "@/components/guide/user-guide-sections"

const NOTE_STYLES: Record<
  NoteTone,
  { box: string; icon: typeof Info; iconColor: string }
> = {
  info: {
    box: "border-sky-200 bg-sky-50",
    icon: Info,
    iconColor: "text-sky-600",
  },
  tip: {
    box: "border-emerald-200 bg-emerald-50",
    icon: Sparkles,
    iconColor: "text-emerald-600",
  },
  warning: {
    box: "border-amber-200 bg-amber-50",
    icon: AlertTriangle,
    iconColor: "text-amber-600",
  },
  admin: {
    box: "border-violet-200 bg-violet-50",
    icon: ShieldCheck,
    iconColor: "text-violet-600",
  },
}

const QUICK_LINKS = [
  {
    id: "getting-started",
    title: "Sign in & set a password",
    text: "Access your account, operator PIN and password rules.",
    icon: LogIn,
  },
  {
    id: "requests",
    title: "Take a booking request",
    text: "Approve or reject a guest request.",
    icon: NotebookPen,
  },
  {
    id: "bookings",
    title: "Run a stay",
    text: "Check in, check out, extend or cancel a booking.",
    icon: Calendars,
  },
  {
    id: "users",
    title: "Manage staff accounts",
    text: "Create users, assign roles and manage operators.",
    icon: UserCog,
  },
] as const

function inline(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g)
  return parts.map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={index} className="font-semibold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      )
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code
          key={index}
          className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[0.85em] text-slate-700"
        >
          {part.slice(1, -1)}
        </code>
      )
    }
    return <span key={index}>{part}</span>
  })
}

function BlockView({ block }: { block: Block }) {
  if (block.type === "p") {
    return (
      <p className="text-sm leading-6 text-slate-600">{inline(block.text)}</p>
    )
  }

  if (block.type === "steps") {
    return (
      <ol className="space-y-3">
        {block.items.map((item, index) => (
          <li key={index} className="flex gap-3">
            <span className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-brand-azure/15 text-xs font-bold text-brand-azure">
              {index + 1}
            </span>
            <span className="pt-0.5 text-sm leading-6 text-slate-600">
              {inline(item)}
            </span>
          </li>
        ))}
      </ol>
    )
  }

  if (block.type === "bullets") {
    return (
      <ul className="space-y-2">
        {block.items.map((item, index) => (
          <li
            key={index}
            className="flex gap-2.5 text-sm leading-6 text-slate-600"
          >
            <CheckCircle2 className="mt-1 h-4 w-4 flex-shrink-0 text-brand-azure" />
            <span>{inline(item)}</span>
          </li>
        ))}
      </ul>
    )
  }

  if (block.type === "table") {
    return (
      <div className="overflow-x-auto rounded-xl border border-slate-200">
        <table className="w-full min-w-[520px] text-left">
          <thead className="bg-slate-50">
            <tr>
              {block.headers.map((header) => (
                <th
                  key={header}
                  className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500"
                >
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {block.rows.map((row, rowIndex) => (
              <tr key={rowIndex} className="align-top hover:bg-slate-50/70">
                {row.map((cell, cellIndex) => (
                  <td
                    key={cellIndex}
                    className="px-4 py-3 text-sm leading-6 text-slate-600"
                  >
                    {inline(cell)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )
  }

  if (block.type === "note") {
    const tone = block.tone ?? "info"
    const style = NOTE_STYLES[tone]
    const Icon = style.icon
    return (
      <div className={`rounded-xl border p-4 ${style.box}`}>
        <div className="flex gap-3">
          <Icon
            className={`mt-0.5 h-5 w-5 flex-shrink-0 ${style.iconColor}`}
          />
          <div>
            {block.title ? (
              <p className="text-sm font-semibold text-slate-900">
                {block.title}
              </p>
            ) : null}
            <p className="mt-1 text-sm leading-6 text-slate-700">
              {inline(block.text)}
            </p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-wrap gap-2">
      {block.items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className="inline-flex items-center gap-2 rounded-lg border border-brand-azure/20 bg-brand-azure/10 px-3 py-2 text-sm font-medium text-brand-azure transition-colors hover:bg-brand-azure/15"
        >
          {item.label}
          <ArrowRight className="h-4 w-4" />
        </Link>
      ))}
    </div>
  )
}

function textOf(section: GuideSection) {
  return `${section.title} ${section.summary} ${section.group} ${JSON.stringify(section.blocks)}`.toLowerCase()
}

export function UserGuideView() {
  const [query, setQuery] = useState("")
  const [activeId, setActiveId] = useState(SECTIONS[0].id)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return SECTIONS
    return SECTIONS.filter((section) => textOf(section).includes(q))
  }, [query])

  const grouped = useMemo(() => {
    return GROUP_ORDER.map((group) => ({
      group,
      sections: filtered.filter((section) => section.group === group),
    })).filter((entry) => entry.sections.length > 0)
  }, [filtered])

  function scrollTo(id: string) {
    setActiveId(id)
    document
      .getElementById(id)
      ?.scrollIntoView({ behavior: "smooth", block: "start" })
  }

  function quickStart(id: string) {
    setQuery("")
    window.setTimeout(() => scrollTo(id), 0)
  }

  return (
    <section className="grid gap-6 lg:grid-cols-[18rem_minmax(0,1fr)]">
      <aside className="hidden lg:sticky lg:top-6 lg:block lg:self-start">
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 p-4">
            <div className="flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-brand-azure" />
              <h1 className="font-heading text-base font-bold text-slate-900">
                User Guide
              </h1>
            </div>
            <p className="mt-1 text-xs leading-5 text-slate-500">
              Every screen, action, and workflow.
            </p>
          </div>

          <nav className="max-h-[calc(100vh-12rem)] space-y-5 overflow-y-auto p-3">
            {grouped.map(({ group, sections }) => (
              <div key={group}>
                <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  {group}
                </p>
                <div className="space-y-0.5">
                  {sections.map((section) => {
                    const Icon = section.icon
                    const active = activeId === section.id
                    return (
                      <button
                        key={section.id}
                        type="button"
                        onClick={() => scrollTo(section.id)}
                        className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                          active
                            ? "bg-brand-azure/10 font-medium text-brand-azure"
                            : "text-slate-600 hover:bg-slate-50"
                        }`}
                      >
                        <Icon
                          className={`h-4 w-4 flex-shrink-0 ${
                            active ? "text-brand-azure" : "text-slate-400"
                          }`}
                        />
                        <span className="truncate">{section.title}</span>
                      </button>
                    )
                  })}
                </div>
              </div>
            ))}
          </nav>

          <div className="border-t border-slate-200 p-4">
            <p className="text-xs leading-5 text-slate-500">
              Need a permission or account change? Contact your White Castle
              administrator.
            </p>
          </div>
        </div>
      </aside>

      <div className="min-w-0 space-y-6">
        <div className="overflow-hidden rounded-2xl bg-linear-to-br from-brand-navy via-brand-azure to-brand-teal p-6 text-white shadow-sm sm:p-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="max-w-2xl">
              <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-sky-100">
                <BookOpen className="h-3.5 w-3.5" /> White Castle Motel
                documentation
              </div>
              <h1 className="font-heading text-2xl font-bold tracking-tight sm:text-3xl">
                User Guide
              </h1>
              <p className="mt-2 text-sm leading-6 text-slate-200">
                A complete walkthrough of White Castle Motel Admin: signing in,
                taking bookings, managing rooms and guests, handling payments,
                and administering staff accounts.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <span className="rounded-full bg-white/10 px-3 py-1 text-xs text-slate-200">
                  12 modules
                </span>
                <span className="rounded-full bg-white/10 px-3 py-1 text-xs text-slate-200">
                  Role-aware
                </span>
                <span className="rounded-full bg-white/10 px-3 py-1 text-xs text-slate-200">
                  Searchable
                </span>
              </div>
            </div>
            <div className="hidden rounded-2xl bg-white/10 p-4 sm:block">
              <BookOpen className="h-8 w-8 text-sky-200" />
            </div>
          </div>

          <div className="mt-6 max-w-xl">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search the guide — bookings, payments, operators..."
                aria-label="Search the user guide"
                className="w-full rounded-xl border border-white/20 bg-white/95 py-2.5 pl-9 pr-4 text-sm text-slate-800 outline-none placeholder:text-slate-400 focus:ring-2 focus:ring-white/50"
              />
            </div>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {QUICK_LINKS.map((item) => {
            const Icon = item.icon
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => quickStart(item.id)}
                className="group flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:border-brand-azure/40 hover:shadow-md"
              >
                <div className="rounded-lg bg-brand-azure/10 p-2 text-brand-azure">
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900">
                    {item.title}
                  </p>
                  <p className="mt-0.5 text-xs leading-5 text-slate-500">
                    {item.text}
                  </p>
                </div>
                <ArrowRight className="ml-auto mt-1 h-4 w-4 flex-shrink-0 text-slate-300 transition-colors group-hover:text-brand-azure" />
              </button>
            )
          })}
        </div>

        <div className="lg:hidden">
          <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">
            Jump to a section
          </label>
          <select
            value=""
            onChange={(event) => {
              if (event.target.value) scrollTo(event.target.value)
            }}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">Choose a section...</option>
            {grouped.map(({ group, sections }) => (
              <optgroup key={group} label={group}>
                {sections.map((section) => (
                  <option key={section.id} value={section.id}>
                    {section.title}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
            <Search className="mx-auto mb-3 h-8 w-8 text-slate-300" />
            <p className="text-sm font-medium text-slate-700">
              No matching guide sections
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Try a different word, such as “booking”, “payment”, or
              “password”.
            </p>
            <button
              type="button"
              onClick={() => setQuery("")}
              className="mt-4 text-sm font-medium text-brand-azure hover:text-brand-azure/80"
            >
              Clear search
            </button>
          </div>
        ) : (
          <div className="space-y-5">
            {filtered.map((section) => {
              const Icon = section.icon
              return (
                <section
                  key={section.id}
                  id={section.id}
                  className="scroll-mt-6 rounded-2xl border border-slate-200 bg-white shadow-sm"
                >
                  <div className="flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex items-start gap-3">
                      <div className="rounded-xl bg-brand-azure/10 p-2.5 text-brand-azure">
                        <Icon className="h-5 w-5" />
                      </div>
                      <div>
                        <h2 className="font-heading text-lg font-bold text-slate-900">
                          {section.title}
                        </h2>
                        <p className="mt-0.5 text-sm text-slate-500">
                          {section.summary}
                        </p>
                      </div>
                    </div>
                    {section.roles ? (
                      <span
                        className={`w-fit rounded-full px-2.5 py-1 text-xs font-medium ${
                          section.roles === "Admin only"
                            ? "bg-violet-50 text-violet-700"
                            : section.roles === "Permission-based"
                              ? "bg-brand-azure/10 text-brand-azure"
                              : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {section.roles}
                      </span>
                    ) : null}
                  </div>
                  <div className="space-y-5 p-5">
                    {section.blocks.map((block, index) => (
                      <BlockView key={index} block={block} />
                    ))}
                  </div>
                </section>
              )
            })}
          </div>
        )}

        <footer className="rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
          <BookOpen className="mx-auto mb-3 h-7 w-7 text-brand-azure" />
          <p className="text-sm font-semibold text-slate-900">
            You have reached the end of the guide
          </p>
          <p className="mx-auto mt-1 max-w-xl text-sm leading-6 text-slate-500">
            If you are blocked by a permission, account issue, or missing
            screen, contact your White Castle administrator with the page, the
            action, and the exact error message.
          </p>
        </footer>
      </div>
    </section>
  )
}
