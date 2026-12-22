import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, it, expect, vi } from "vitest"
import {
  type OptionCardsLayout,
  OptionCard,
  OptionCardBadge,
  OptionCardDescription,
  OptionCardDetail,
  OptionCardPrice,
  OptionCards,
  OptionCardTitle,
  type OptionCardsProps,
} from "./option-cards"
import { AgentProvider, createAgent } from "../agent"
import { agentConformance } from "../test/agent-conformance"

const PLANS = [
  { value: "hobby", name: "Hobby", fact: "1 project", price: "$0", features: ["1 project", "Community support"] },
  { value: "pro", name: "Pro", fact: "Unlimited projects", price: "$20", features: ["Unlimited projects", "Agent access"] },
  { value: "team", name: "Team", fact: "5 seats included", price: "$48", features: ["5 seats included", "Priority support"] },
]

function Plans({ disabledPlan, ...props }: Omit<OptionCardsProps<string>, "children"> & { disabledPlan?: string }) {
  return (
    <OptionCards label="Plan" {...props}>
      {PLANS.map((p) => (
        <OptionCard key={p.value} value={p.value} disabled={p.value === disabledPlan}>
          <OptionCardTitle>{p.name}</OptionCardTitle>
          {p.value === "pro" && <OptionCardBadge>Recommended</OptionCardBadge>}
          <OptionCardDescription>{p.fact}</OptionCardDescription>
          <OptionCardPrice>
            {p.price} <small>/ month</small>
          </OptionCardPrice>
          <OptionCardDetail>
            <ul>
              {p.features.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
          </OptionCardDetail>
        </OptionCard>
      ))}
    </OptionCards>
  )
}

const option = (name: string) => screen.getByRole("option", { name })

function agentPlans(props: Omit<OptionCardsProps<string>, "children"> & { disabledPlan?: string } = {}) {
  const agent = createAgent()
  const onValueChange = vi.fn()
  render(
    <AgentProvider agent={agent}>
      <Plans defaultValue="pro" {...props} onValueChange={onValueChange} />
    </AgentProvider>
  )
  const act = (action: string, ...args: unknown[]) => agent.act({ steps: [{ ref: "Plan", action, args }] })
  return { agent, onValueChange, act }
}

describe("OptionCards", () => {
  it("renders a labelled horizontal listbox of cards with every part's slot", () => {
    render(<Plans defaultValue="pro" />)
    const list = screen.getByRole("listbox", { name: "Plan" })
    expect(list).toHaveAttribute("aria-orientation", "horizontal")
    const root = document.querySelector('[data-slot="option-cards"]')!
    expect(root).toHaveAttribute("data-layout", "contrast")
    for (const slot of ["option-card", "option-card-indicator", "option-card-title", "option-card-badge", "option-card-description", "option-card-price"]) {
      expect(document.querySelector(`[data-slot="${slot}"]`)).not.toBeNull()
    }
    expect(screen.getAllByRole("option")).toHaveLength(3)
  })

  it("names each card by its title and describes it by the rest", () => {
    render(<Plans defaultValue="pro" />)
    const pro = option("Pro")
    expect(pro).toHaveAccessibleDescription("Recommended Unlimited projects $20 / month")
    expect(option("Hobby")).toHaveAccessibleDescription("1 project $0 / month")
  })

  it("marks the selected card and its indicator", () => {
    render(<Plans defaultValue="pro" />)
    const pro = option("Pro")
    expect(pro).toHaveAttribute("aria-selected", "true")
    expect(pro).toHaveAttribute("data-selected")
    expect(pro.querySelector('[data-slot="option-card-indicator"]')).toHaveAttribute("data-selected")
    expect(option("Hobby").querySelector('[data-slot="option-card-indicator"]')).not.toHaveAttribute("data-selected")
    expect(pro.querySelector('[data-slot="option-card-indicator"]')).toHaveAttribute("aria-hidden", "true")
  })

  it("selects a card on click", async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    render(<Plans defaultValue="pro" onValueChange={onValueChange} />)
    await user.click(option("Team"))
    expect(onValueChange).toHaveBeenLastCalledWith("team", expect.anything())
    expect(option("Team")).toHaveAttribute("aria-selected", "true")
    expect(option("Pro")).toHaveAttribute("aria-selected", "false")
  })

  it("keeps the selection when the selected card is clicked again", async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    render(<Plans defaultValue="pro" onValueChange={onValueChange} />)
    await user.click(option("Pro"))
    expect(onValueChange).not.toHaveBeenCalled()
    expect(option("Pro")).toHaveAttribute("aria-selected", "true")
  })

  it("selects as the left and right arrows move focus", async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    render(<Plans defaultValue="hobby" onValueChange={onValueChange} />)
    option("Hobby").focus()
    await user.keyboard("{ArrowRight}")
    expect(option("Pro")).toHaveFocus()
    expect(onValueChange).toHaveBeenLastCalledWith("pro", expect.anything())
    await user.keyboard("{End}")
    expect(onValueChange).toHaveBeenLastCalledWith("team", expect.anything())
    await user.keyboard("{ArrowLeft}")
    expect(option("Pro")).toHaveAttribute("aria-selected", "true")
    await user.keyboard("{ArrowDown}")
    expect(option("Pro")).toHaveFocus()
  })

  it("moves with the up and down arrows in rows", async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    render(<Plans layout="rows" defaultValue="hobby" onValueChange={onValueChange} />)
    expect(screen.getByRole("listbox")).toHaveAttribute("aria-orientation", "vertical")
    expect(document.querySelector('[data-slot="option-cards"]')).toHaveAttribute("data-layout", "rows")
    option("Hobby").focus()
    await user.keyboard("{ArrowDown}")
    expect(onValueChange).toHaveBeenLastCalledWith("pro", expect.anything())
    await user.keyboard("{ArrowRight}")
    expect(option("Pro")).toHaveFocus()
  })

  it("keeps the selection when focus moves onto a disabled card", async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    render(<Plans defaultValue="hobby" disabledPlan="pro" onValueChange={onValueChange} />)
    expect(option("Pro")).toHaveAttribute("data-disabled")
    option("Hobby").focus()
    await user.keyboard("{ArrowRight}")
    expect(onValueChange).not.toHaveBeenCalled()
    expect(option("Hobby")).toHaveAttribute("aria-selected", "true")
    await user.click(option("Pro"))
    expect(onValueChange).not.toHaveBeenCalled()
  })

  it("blocks every card when disabled", async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    render(<Plans defaultValue="hobby" disabled onValueChange={onValueChange} />)
    await user.click(option("Team"))
    expect(onValueChange).not.toHaveBeenCalled()
    expect(option("Team")).toHaveAttribute("data-disabled")
  })

  it("keeps a controlled value the parent does not apply", async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    render(<Plans value="hobby" onValueChange={onValueChange} />)
    await user.click(option("Team"))
    expect(onValueChange).toHaveBeenCalledWith("team", expect.anything())
    expect(option("Hobby")).toHaveAttribute("aria-selected", "true")
  })

  it("follows a controlled value", () => {
    const { rerender } = render(<Plans value="hobby" />)
    rerender(<Plans value="team" />)
    expect(option("Team")).toHaveAttribute("aria-selected", "true")
  })

  it("starts with nothing selected without a value", () => {
    render(<Plans />)
    for (const o of screen.getAllByRole("option")) expect(o).toHaveAttribute("aria-selected", "false")
  })

  it("renders the detail only in spotlight", () => {
    const { rerender } = render(<Plans defaultValue="pro" layout="rows" />)
    expect(document.querySelector('[data-slot="option-card-detail"]')).toBeNull()
    expect(document.querySelector('[data-slot="option-cards-panel"]')).toBeNull()
    rerender(<Plans defaultValue="pro" layout="contrast" />)
    expect(document.querySelector('[data-slot="option-card-detail"]')).toBeNull()
  })

  it("shows the selected card's price, badge and detail in the spotlight panel, once", async () => {
    const user = userEvent.setup()
    render(<Plans defaultValue="pro" layout="spotlight" />)
    const panel = document.querySelector('[data-slot="option-cards-panel"]')!
    expect(panel).not.toHaveAttribute("aria-live")
    expect(panel).toHaveAttribute("id")
    expect(panel).toHaveTextContent("$20 / month")
    expect(panel).toHaveTextContent("Recommended")
    expect(panel).toHaveTextContent("Agent access")
    expect(document.querySelectorAll('[data-slot="option-card-detail"]')).toHaveLength(1)
    expect(document.querySelectorAll('[data-slot="option-card-price"]')).toHaveLength(1)
    expect(document.querySelectorAll('[data-slot="option-card-indicator"]')).toHaveLength(0)
    expect(document.querySelectorAll('[data-slot="option-card-description"]')).toHaveLength(0)

    const pro = option("Pro")
    expect(pro).toHaveAttribute("aria-describedby", panel.id)
    expect(pro).toHaveAccessibleDescription(/^\$20 \/ month\s*Recommended\s*Unlimited projects\s*Agent access$/)
    expect(option("Team")).not.toHaveAttribute("aria-describedby")
    expect(pro).toHaveTextContent(/^Pro$/)

    await user.click(option("Team"))
    expect(option("Team")).toHaveAttribute("aria-describedby", panel.id)
    expect(option("Pro")).not.toHaveAttribute("aria-describedby")
    expect(panel).toHaveTextContent("$48 / month")
    expect(panel).toHaveTextContent("Priority support")
    expect(panel).not.toHaveTextContent("Recommended")
    expect(document.querySelectorAll('[data-slot="option-card-detail"]')).toHaveLength(1)
  })

  it("orders the spotlight panel price, badge, detail whatever the card's order", () => {
    render(
      <OptionCards label="Plan" layout="spotlight" defaultValue="pro">
        <OptionCard value="pro">
          <OptionCardDetail>Features</OptionCardDetail>
          <OptionCardBadge>Recommended</OptionCardBadge>
          <OptionCardTitle>Pro</OptionCardTitle>
          <OptionCardPrice>$20</OptionCardPrice>
        </OptionCard>
      </OptionCards>
    )
    expect(document.querySelector('[data-slot="option-cards-panel"]')).toHaveTextContent(/^\$20RecommendedFeatures$/)
  })

  it("hides the indicator with showIndicator false", () => {
    render(
      <OptionCards aria-label="Plan">
        <OptionCard value="pro" showIndicator={false}>
          <OptionCardTitle>Pro</OptionCardTitle>
        </OptionCard>
      </OptionCards>
    )
    expect(screen.getByRole("listbox", { name: "Plan" })).toBeInTheDocument()
    expect(document.querySelector('[data-slot="option-card-indicator"]')).toBeNull()
  })

  it("names a card by its text when it has no title", () => {
    render(
      <OptionCards aria-label="Plan">
        <OptionCard value="pro">Pro plan</OptionCard>
      </OptionCards>
    )
    expect(option("Pro plan")).not.toHaveAttribute("aria-labelledby")
  })

  it("reports to the agent as a single select named by the label, with card titles as items", () => {
    const { agent } = agentPlans()
    expect(agent.snapshot().find((c) => c.label === "Plan")).toMatchObject({
      component: "select",
      value: "Pro",
      items: ["Hobby", "Pro", "Team"],
      actions: ["select"],
    })
  })

  it("lets the agent select a card by title or value", async () => {
    const { act, onValueChange, agent } = agentPlans()
    expect((await act("select", "Team")).ok).toBe(true)
    expect(onValueChange).toHaveBeenLastCalledWith("team", expect.anything())
    expect(option("Team")).toHaveAttribute("aria-selected", "true")
    expect((await act("select", "hobby")).ok).toBe(true)
    expect(agent.snapshot().find((c) => c.label === "Plan")).toMatchObject({ value: "Hobby" })
  })

  it("updates the spotlight panel when the agent selects", async () => {
    const { act } = agentPlans({ layout: "spotlight" })
    await act("select", "Hobby")
    expect(document.querySelector('[data-slot="option-cards-panel"]')).toHaveTextContent("Community support")
  })

  it("refuses a disabled card for the agent", async () => {
    const { act, onValueChange } = agentPlans({ disabledPlan: "team" })
    const result = await act("select", "Team")
    expect(result.ok).toBe(false)
    expect(result.error?.message).toMatch(/disabled/)
    expect(onValueChange).not.toHaveBeenCalled()
  })

  it("does nothing when the agent selects the selected card", async () => {
    const { act, onValueChange } = agentPlans()
    expect((await act("select", "Pro")).ok).toBe(true)
    expect(onValueChange).not.toHaveBeenCalled()
  })

  it("lists the cards when the agent names one that does not exist", async () => {
    const { act } = agentPlans()
    const result = await act("select", "Enterprise")
    expect(result.ok).toBe(false)
    expect(result.error?.message).toContain("Hobby")
  })

  it("lands Tab on the selected card", async () => {
    const user = userEvent.setup()
    render(
      <>
        <button>Before</button>
        <Plans defaultValue="team" />
      </>
    )
    await user.click(screen.getByRole("button", { name: "Before" }))
    await user.tab()
    expect(option("Team")).toHaveFocus()
  })

  it("selects by typeahead on the card's text", async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    render(<Plans defaultValue="hobby" onValueChange={onValueChange} />)
    option("Hobby").focus()
    await user.keyboard("t")
    expect(option("Team")).toHaveFocus()
    expect(onValueChange).toHaveBeenLastCalledWith("team", expect.anything())
  })

  it("names and describes each row in rows", () => {
    render(<Plans layout="rows" defaultValue="pro" />)
    expect(option("Pro")).toHaveAccessibleDescription("Recommended Unlimited projects $20 / month")
    expect(option("Team")).toHaveAccessibleDescription("5 seats included $48 / month")
  })

  it("keeps the price's line height in every layout", () => {
    for (const layout of ["contrast", "rows", "spotlight"] as const) {
      const { unmount } = render(<Plans layout={layout} defaultValue="pro" />)
      expect(document.querySelector('[data-slot="option-card-price"]')).toHaveClass("leading-none")
      unmount()
    }
  })

  it("orders the badge after the title in contrast", () => {
    render(<Plans defaultValue="pro" />)
    expect(document.querySelector('[data-slot="option-card-badge"]')).toHaveClass("order-1")
  })

  it("fades a disabled card once, not its parts again", () => {
    render(<Plans defaultValue="hobby" disabledPlan="team" />)
    const title = (name: string) => option(name).querySelector('[data-slot="option-card-title"]')
    expect(title("Team")!.className).not.toMatch(/opacity-\[\.55\]/)
    expect(title("Pro")!.className).toMatch(/opacity-\[\.55\]/)
  })

  it("caps rows and spotlight widths and truncates spotlight titles", () => {
    const { rerender } = render(<Plans layout="rows" defaultValue="pro" />)
    const root = () => document.querySelector('[data-slot="option-cards"]')
    expect(root()).toHaveClass("max-w-[420px]")
    rerender(<Plans layout="spotlight" defaultValue="pro" />)
    expect(root()).toHaveClass("max-w-[360px]")
    expect(document.querySelector('[data-slot="option-card-title"]')).toHaveClass("truncate")
    rerender(<Plans defaultValue="pro" />)
    expect(root()!.className).not.toMatch(/max-w-/)
  })

  describe("below sm", () => {
    afterEach(() => vi.restoreAllMocks())
    const narrow = () =>
      vi.spyOn(window, "matchMedia").mockImplementation(
        (query: string) =>
          ({
            matches: query.includes("max-width"),
            media: query,
            addEventListener: () => {},
            removeEventListener: () => {},
          }) as unknown as MediaQueryList
      )

    it("stacks contrast vertically, so up and down move between cards", async () => {
      narrow()
      const user = userEvent.setup()
      const onValueChange = vi.fn()
      render(<Plans defaultValue="hobby" onValueChange={onValueChange} />)
      expect(screen.getByRole("listbox")).toHaveAttribute("aria-orientation", "vertical")
      option("Hobby").focus()
      await user.keyboard("{ArrowDown}")
      expect(onValueChange).toHaveBeenLastCalledWith("pro", expect.anything())
    })

    it("keeps spotlight horizontal", () => {
      narrow()
      render(<Plans layout="spotlight" defaultValue="hobby" />)
      expect(screen.getByRole("listbox")).toHaveAttribute("aria-orientation", "horizontal")
    })
  })

  it("rejects an action it does not have", async () => {
    const { act } = agentPlans()
    const result = await act("setValue", ["Team"])
    expect(result.ok).toBe(false)
  })
})

for (const layout of ["contrast", "rows", "spotlight"] satisfies OptionCardsLayout[]) {
  agentConformance({
    name: `OptionCards (${layout})`,
    label: "Plan",
    render: ({ onChange, disabled }) => (
      <Plans layout={layout} defaultValue="pro" disabled={disabled} onValueChange={onChange} />
    ),
    entry: { component: "select", value: "Pro", items: ["Hobby", "Pro", "Team"], actions: ["select"] },
    act: { action: "select", args: ["Team"], result: { value: "Team" } },
    invalid: { action: "select", args: ["Enterprise"], lists: ["Hobby", "Pro", "Team"] },
    commits: 2,
    person: async (user) => {
      await user.click(screen.getByRole("option", { name: "Team" }))
    },
  })
}
