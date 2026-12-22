import { renderToString } from "react-dom/server"
import { act, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { TimezonePicker } from "./timezone-picker"
import { AgentProvider, createAgent } from "../agent"
import { agentConformance } from "../test/agent-conformance"

const ZONES = ["Africa/Lagos", "America/Los_Angeles", "America/New_York", "Asia/Tokyo", "Europe/Paris", "UTC"]

/** Puts the person in `timeZone`: formatters made without a zone of their own report it. */
function inZone(timeZone: string) {
  const Real = Intl.DateTimeFormat
  vi.spyOn(Intl, "DateTimeFormat").mockImplementation(function (locales, options) {
    return new Real(locales, { timeZone, ...options })
  } as typeof Intl.DateTimeFormat)
}

async function search(text: string) {
  const user = userEvent.setup()
  await user.click(screen.getByRole("combobox"))
  await waitFor(() => expect(screen.getByRole("searchbox")).toHaveFocus())
  if (text) await user.keyboard(text)
  return user
}

const cities = () => screen.queryAllByRole("option").map((o) => o.querySelector(".truncate")?.textContent)

afterEach(() => {
  vi.restoreAllMocks()
  vi.useRealTimers()
})

const trigger = () => screen.getByRole("combobox")
const optionText = (city: RegExp) => screen.getByRole("option", { name: city }).textContent

describe("TimezonePicker", () => {
  it("starts on the person's own zone and shows its offset", () => {
    inZone("Asia/Tokyo")
    render(<TimezonePicker aria-label="Timezone" timeZones={ZONES} />)
    expect(screen.getByRole("combobox")).toHaveTextContent("TokyoUTC+9")
  })

  it("renders no zone data on the server, inside AgentProvider too", () => {
    inZone("Asia/Tokyo")
    const html = renderToString(
      <AgentProvider agent={createAgent()}>
        <TimezonePicker aria-label="Timezone" placeholder="Pick one" />
      </AgentProvider>
    )
    expect(html).toContain("Pick one")
    expect(html).not.toMatch(/Tokyo|Lagos|role="option"|UTC[+-]\d|\d\d:\d\d/)
    expect(html.length).toBeLessThan(10_000)
  })

  it("names a controlled zone on the server without its offset", () => {
    const html = renderToString(<TimezonePicker aria-label="Timezone" value="Asia/Calcutta" />)
    expect(html).toContain("Kolkata")
    expect(html).not.toMatch(/UTC[+-]\d/)
  })

  it("resolves legacy and alias ids to the current IANA name", async () => {
    const onValueChange = vi.fn()
    render(<TimezonePicker aria-label="Timezone" defaultValue="Asia/Calcutta" onValueChange={onValueChange} />)
    expect(trigger()).toHaveTextContent("KolkataUTC+5:30")
    const user = await search("kyiv")
    expect(cities()).toEqual(["Kyiv"])
    await user.keyboard("{Enter}")
    expect(onValueChange).toHaveBeenCalledWith("Europe/Kyiv", expect.anything())
  })

  it("lists current names only, with a custom list in legacy form too", async () => {
    const onValueChange = vi.fn()
    render(
      <TimezonePicker
        aria-label="Timezone"
        timeZones={["Asia/Calcutta", "Asia/Kolkata", "US/Pacific"]}
        value="Asia/Kolkata"
        onValueChange={onValueChange}
      />
    )
    expect(trigger()).toHaveTextContent("Kolkata")
    const user = await search("")
    expect(cities()).toEqual(["Los Angeles", "Kolkata"])
    await user.keyboard("los{Enter}")
    expect(onValueChange).toHaveBeenCalledWith("America/Los_Angeles", expect.anything())
  })

  it("shows half-hour and 45-minute offsets and finds them", async () => {
    render(<TimezonePicker aria-label="Timezone" timeZones={["Asia/Kolkata", "Asia/Kathmandu", "Australia/Eucla", "Asia/Dhaka"]} />)
    const user = await search("")
    expect(optionText(/Kolkata/)).toMatch(/UTC\+5:30 ·/)
    expect(optionText(/Kathmandu/)).toMatch(/UTC\+5:45 ·/)
    expect(optionText(/Eucla/)).toMatch(/UTC\+8:45 ·/)
    await user.keyboard("+5:45")
    expect(cities()).toEqual(["Kathmandu"])
    await user.clear(screen.getByRole("searchbox"))
    await user.keyboard("+5")
    expect(cities()).toEqual(["Kathmandu", "Kolkata"])
  })

  it("moves the times on each minute", () => {
    vi.useFakeTimers({ now: new Date("2026-06-01T09:59:30Z") })
    render(<TimezonePicker aria-label="Timezone" timeZones={["UTC"]} defaultValue="UTC" defaultOpen />)
    expect(optionText(/UTC/)).toContain("09:59")
    act(() => vi.advanceTimersByTime(30_000))
    expect(optionText(/UTC/)).toContain("10:00")
  })

  it("follows a daylight saving change", () => {
    // New York moves to UTC-4 at 07:00 UTC on 8 March 2026.
    vi.useFakeTimers({ now: new Date("2026-03-08T06:59:00Z") })
    render(<TimezonePicker aria-label="Timezone" timeZones={["America/New_York"]} defaultValue="America/New_York" />)
    expect(trigger()).toHaveTextContent("New YorkUTC-5")
    act(() => vi.advanceTimersByTime(60_000))
    expect(trigger()).toHaveTextContent("New YorkUTC-4")
  })

  it("offers the zones it has abbreviations for when the runtime lists none", async () => {
    const intl = Intl as { supportedValuesOf?: unknown }
    const original = intl.supportedValuesOf
    delete intl.supportedValuesOf
    try {
      render(<TimezonePicker aria-label="Timezone" defaultValue="UTC" />)
      await search("")
      expect(screen.getAllByRole("option").length).toBeGreaterThan(40)
      expect(screen.getByRole("option", { name: /Tokyo/ })).toBeInTheDocument()
    } finally {
      intl.supportedValuesOf = original
    }
  })

  it("renders no options until the trigger is hovered, focused or opened", async () => {
    const user = userEvent.setup()
    render(<TimezonePicker aria-label="Timezone" timeZones={ZONES} />)
    expect(document.querySelectorAll('[role="option"]')).toHaveLength(0)
    await user.hover(trigger())
    await waitFor(() => expect(document.querySelectorAll('[role="option"]').length).toBeGreaterThan(0))
  })

  it("groups zones by region with the offset and time beside each", async () => {
    render(<TimezonePicker aria-label="Timezone" timeZones={ZONES} defaultValue="UTC" />)
    await search("")
    expect(screen.getAllByRole("group").map((g) => g.firstElementChild?.textContent)).toEqual([
      "Africa",
      "America",
      "Asia",
      "Europe",
      "UTC",
    ])
    const tokyo = screen.getByRole("option", { name: /Tokyo/ })
    expect(tokyo).toHaveTextContent(/UTC\+9 · \d\d:\d\d/)
  })

  it("matches city names and IANA ids", async () => {
    render(<TimezonePicker aria-label="Timezone" timeZones={ZONES} />)
    const user = await search("new y")
    expect(cities()).toEqual(["New York"])
    await user.clear(screen.getByRole("searchbox"))
    await user.keyboard("asia/to")
    expect(cities()).toEqual(["Tokyo"])
  })

  it("matches abbreviations and tags the one that matched", async () => {
    render(<TimezonePicker aria-label="Timezone" timeZones={ZONES} />)
    await search("pst")
    expect(cities()).toEqual(["Los Angeles"])
    expect(screen.getByRole("option")).toHaveTextContent("PST")
  })

  it("matches typed offsets", async () => {
    render(<TimezonePicker aria-label="Timezone" timeZones={ZONES} />)
    const user = await search("+9")
    expect(cities()).toEqual(["Tokyo"])
    await user.clear(screen.getByRole("searchbox"))
    await user.keyboard("utc+0")
    expect(cities()).toEqual(["UTC"])
  })

  it("takes extra aliases", async () => {
    render(<TimezonePicker aria-label="Timezone" timeZones={ZONES} aliases={{ "Africa/Lagos": ["Abuja"] }} />)
    await search("abuja")
    expect(cities()).toEqual(["Lagos"])
  })

  it("reports the IANA id", async () => {
    const onValueChange = vi.fn()
    render(<TimezonePicker aria-label="Timezone" timeZones={ZONES} onValueChange={onValueChange} />)
    const user = await search("paris")
    await user.keyboard("{Enter}")
    expect(onValueChange).toHaveBeenCalledWith("Europe/Paris", expect.anything())
    expect(screen.getByRole("combobox")).toHaveTextContent("Paris")
  })

  it("lets an agent pick any zone by IANA id or city, past the listed choices", async () => {
    const agent = createAgent()
    render(
      <AgentProvider agent={agent}>
        <TimezonePicker aria-label="Timezone" defaultValue="UTC" />
      </AgentProvider>
    )
    const entry = agent.snapshot().find((c) => c.label === "Timezone")
    expect(entry).toMatchObject({ component: "select", value: "UTC" })
    expect(entry?.items).toHaveLength(50)
    expect(entry?.more).toBeGreaterThan(300)

    const byId = await agent.act({ steps: [{ ref: "Timezone", action: "select", args: ["Pacific/Auckland"] }] })
    expect(byId).toMatchObject({ ok: true, steps: [{ value: "Auckland" }] })
    const byCity = await agent.act({ steps: [{ ref: "Timezone", action: "select", args: ["Lagos"] }] })
    expect(byCity).toMatchObject({ ok: true, steps: [{ value: "Lagos" }] })
    const modern = await agent.act({ steps: [{ ref: "Timezone", action: "select", args: ["Asia/Kolkata"] }] })
    expect(modern).toMatchObject({ ok: true, steps: [{ value: "Kolkata" }] })

    const miss = await agent.act({ steps: [{ ref: "Timezone", action: "select", args: ["Mars"] }] })
    const error = JSON.stringify(miss)
    expect(error).toMatch(/and \d{3} more\./)
    expect(error.length).toBeLessThan(1500)
  })
})

agentConformance({
  name: "TimezonePicker",
  label: "Timezone",
  render: ({ onChange, disabled }) => (
    <TimezonePicker
      aria-label="Timezone"
      timeZones={["Europe/Paris", "Asia/Tokyo"]}
      defaultValue="Europe/Paris"
      disabled={disabled}
      onValueChange={onChange}
    />
  ),
  entry: { component: "select", value: "Paris", items: ["Tokyo", "Paris"], actions: ["select", "open"] },
  act: { action: "select", args: ["Asia/Tokyo"], result: { value: "Tokyo" } },
  invalid: { action: "select", args: ["Mars"], lists: ["Tokyo", "Paris"] },
  commits: 3,
  person: async (user) => {
    await user.click(screen.getByRole("combobox"))
    await user.click(await screen.findByRole("option", { name: /Tokyo/ }))
  },
})
