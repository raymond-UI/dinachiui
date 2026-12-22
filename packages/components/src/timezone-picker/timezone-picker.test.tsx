import { renderToString } from "react-dom/server"
import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { TimezonePicker } from "./timezone-picker"
import { AgentProvider, createAgent } from "../agent"
import { agentConformance } from "../test/agent-conformance"

const ZONES = ["Africa/Lagos", "America/Los_Angeles", "America/New_York", "Asia/Tokyo", "Europe/Paris", "UTC"]

function inZone(timeZone: string) {
  const real = Intl.DateTimeFormat.prototype.resolvedOptions
  vi.spyOn(Intl.DateTimeFormat.prototype, "resolvedOptions").mockImplementation(function (this: Intl.DateTimeFormat) {
    return { ...real.call(this), timeZone }
  })
}

async function search(text: string) {
  const user = userEvent.setup()
  await user.click(screen.getByRole("combobox"))
  await waitFor(() => expect(screen.getByRole("searchbox")).toHaveFocus())
  if (text) await user.keyboard(text)
  return user
}

const cities = () => screen.queryAllByRole("option").map((o) => o.querySelector(".truncate")?.textContent)

afterEach(() => vi.restoreAllMocks())

describe("TimezonePicker", () => {
  it("starts on the person's own zone and shows its offset", () => {
    inZone("Asia/Tokyo")
    render(<TimezonePicker aria-label="Timezone" timeZones={ZONES} />)
    expect(screen.getByRole("combobox")).toHaveTextContent("TokyoUTC+9")
  })

  it("renders no local zone, offset or time on the server", () => {
    inZone("Asia/Tokyo")
    const html = renderToString(<TimezonePicker aria-label="Timezone" placeholder="Pick one" timeZones={ZONES} />)
    const trigger = html.slice(0, html.indexOf("</button>"))
    expect(trigger).toContain("Pick one")
    expect(trigger).not.toContain("Tokyo")
    expect(html).not.toMatch(/UTC[+-]\d|\d\d:\d\d/)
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
