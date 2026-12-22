"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
import {
  ListDetail,
  ListDetailBack,
  ListDetailContent,
  ListDetailEmpty,
  ListDetailItem,
  ListDetailItemMeta,
  ListDetailItemPreview,
  ListDetailItemTitle,
  ListDetailList,
  ListDetailPanel,
} from "@/components/ui/list-detail"

const threads = [
  {
    id: "tokens",
    from: "Adaeze Okafor",
    initials: "AO",
    time: "9:41",
    subject: "Token review for the 1.10 bump",
    body: [
      "Ran the full suite against Base UI 1.10.0 this morning. Two failures, both in Slider, both on data-disabled.",
      "The thumb now carries its own disabled state, so our track styling stopped dimming. A one-line fix, I think. Want me to take it?",
    ],
  },
  {
    id: "pricing",
    from: "Marco Bellini",
    initials: "MB",
    time: "8:02",
    subject: "Option Cards in the pricing page",
    body: [
      "We tried the cards on the pricing page prototype. Arrow keys selecting as you move felt right.",
      "One ask: a way to mark a card as recommended without hardcoding the badge.",
    ],
  },
  {
    id: "rules",
    from: "Priya Natarajan",
    initials: "PN",
    time: "Yesterday",
    subject: "Agent can read password rules",
    body: [
      "The strength checklist exposes each rule to the agent bridge. The agent asked which rules failed and fixed the password on its own.",
      "Screenshots in the thread.",
    ],
  },
  {
    id: "week-strip",
    from: "Tomás Herrera",
    initials: "TH",
    time: "Yesterday",
    subject: "Week Strip on Listbox",
    body: ["Ported week-strip to the Listbox primitive. Deleted about 120 lines of roving focus code.", "Typeahead now works on day names for free."],
  },
  {
    id: "timezones",
    from: "Lena Fischer",
    initials: "LF",
    time: "Mon",
    subject: "Timezone aliases",
    body: ['Should the timezone picker match "CET" to Berlin as well as Paris? Today it only matches the first.'],
  },
]

export function ListDetailInboxExample() {
  const [value, setValue] = React.useState<string | null>("tokens")
  const [unread, setUnread] = React.useState(() => new Set(["pricing", "rules"]))

  const open = (id: string | null) => {
    setValue(id)
    if (id) setUnread((prev) => new Set([...prev].filter((u) => u !== id)))
  }

  return (
    <ListDetail value={value} onValueChange={open} className="w-full max-w-3xl">
      <ListDetailList aria-label="Inbox">
        {threads.map((t) => (
          <ListDetailItem key={t.id} value={t.id}>
            <ListDetailItemTitle>{t.from}</ListDetailItemTitle>
            <ListDetailItemMeta>
              {unread.has(t.id) && (
                <>
                  <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-primary" />
                  <span className="sr-only">Unread,</span>
                </>
              )}
              {t.time}
            </ListDetailItemMeta>
            <ListDetailItemPreview>{t.subject}</ListDetailItemPreview>
          </ListDetailItem>
        ))}
      </ListDetailList>
      <ListDetailPanel>
        <ListDetailBack />
        {threads.map((t) => (
          <ListDetailContent key={t.id} value={t.id}>
            <h3 className="text-xl font-semibold tracking-tight">{t.subject}</h3>
            <p className="mb-4 mt-1.5 flex items-center gap-2 text-xs text-muted-foreground">
              <span aria-hidden className="grid h-6 w-6 place-items-center rounded-full bg-secondary text-[10px] font-semibold text-secondary-foreground">
                {t.initials}
              </span>
              {t.from} · {t.time}
            </p>
            {t.body.map((p) => (
              <p key={p} className="mb-2.5 leading-relaxed">
                {p}
              </p>
            ))}
          </ListDetailContent>
        ))}
        <ListDetailEmpty>Select a message to read it.</ListDetailEmpty>
      </ListDetailPanel>
    </ListDetail>
  )
}

const releases = [
  { id: "2.4", title: "Orbit 2.4", date: "Dec 22", summary: "Saved views and a faster search.", notes: ["Save any filter as a view and pin it to the sidebar.", "Search returns in under 100 ms on workspaces of any size."] },
  { id: "2.3", title: "Orbit 2.3", date: "Nov 30", summary: "Recurring tasks.", notes: ["Tasks can repeat daily, weekly or on chosen weekdays.", "A finished recurring task schedules the next one."] },
  { id: "2.2", title: "Orbit 2.2", date: "Nov 2", summary: "Guest access for clients.", notes: ["Invite guests to a single project.", "Guests see only what is shared with them."] },
]

export function ListDetailOpenOnEnterExample() {
  return (
    <ListDetail activateOnFocus={false} className="h-72 w-full max-w-2xl">
      <ListDetailList aria-label="Releases">
        {releases.map((r) => (
          <ListDetailItem key={r.id} value={r.id}>
            <ListDetailItemTitle>{r.title}</ListDetailItemTitle>
            <ListDetailItemMeta>{r.date}</ListDetailItemMeta>
            <ListDetailItemPreview>{r.summary}</ListDetailItemPreview>
          </ListDetailItem>
        ))}
      </ListDetailList>
      <ListDetailPanel>
        <ListDetailBack />
        {releases.map((r) => (
          <ListDetailContent key={r.id} value={r.id}>
            <h3 className="mb-3 text-lg font-semibold">{r.title}</h3>
            <ul className="list-disc space-y-1.5 pl-5">
              {r.notes.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
          </ListDetailContent>
        ))}
        <ListDetailEmpty>
          <p className="font-medium text-foreground">No release open</p>
          <p>Press Enter or click a release to read its notes.</p>
        </ListDetailEmpty>
      </ListDetailPanel>
    </ListDetail>
  )
}

const people = [
  { id: "ada", name: "Ada Obi", role: "Design", email: "ada@orbit.dev" },
  { id: "sam", name: "Sam Okafor", role: "Engineering", email: "sam@orbit.dev" },
  { id: "noor", name: "Noor Haddad", role: "Support", email: "noor@orbit.dev" },
  { id: "jo", name: "Jo Lindqvist", role: "Engineering", email: "jo@orbit.dev", disabled: true },
]

export function ListDetailControlledExample() {
  const [value, setValue] = React.useState<string | null>("sam")
  const enabled = people.filter((p) => !p.disabled)
  const index = enabled.findIndex((p) => p.id === value)
  const step = (by: number) => setValue(enabled[(index + by + enabled.length) % enabled.length].id)

  return (
    <div className="flex w-full max-w-2xl flex-col gap-3">
      <div className="flex items-center gap-2">
        <Button variant="outline" size="sm" onClick={() => step(-1)}>
          Previous
        </Button>
        <Button variant="outline" size="sm" onClick={() => step(1)}>
          Next
        </Button>
        <Button variant="ghost" size="sm" onClick={() => setValue(null)}>
          Clear
        </Button>
      </div>
      <ListDetail value={value} onValueChange={setValue} className="h-64">
        <ListDetailList aria-label="Team">
          {people.map((p) => (
            <ListDetailItem key={p.id} value={p.id} disabled={p.disabled}>
              <ListDetailItemTitle>{p.name}</ListDetailItemTitle>
              <ListDetailItemMeta>{p.disabled ? "Invited" : null}</ListDetailItemMeta>
              <ListDetailItemPreview>{p.role}</ListDetailItemPreview>
            </ListDetailItem>
          ))}
        </ListDetailList>
        <ListDetailPanel>
          <ListDetailBack />
          {people.map((p) => (
            <ListDetailContent key={p.id} value={p.id}>
              <h3 className="text-lg font-semibold">{p.name}</h3>
              <p className="text-muted-foreground">{p.role}</p>
              <p className="mt-4">{p.email}</p>
            </ListDetailContent>
          ))}
          <ListDetailEmpty>Pick someone to see their details.</ListDetailEmpty>
        </ListDetailPanel>
      </ListDetail>
    </div>
  )
}
