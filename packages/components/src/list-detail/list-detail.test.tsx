import React from "react"
import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, it, expect, vi } from "vitest"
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
  type ListDetailProps,
} from "./list-detail"
import { AgentProvider, createAgent, isAgentChange } from "../agent"
import { agentConformance } from "../test/agent-conformance"

const THREADS = [
  { value: "token", from: "Adaeze Okafor", time: "9:41", subject: "Token review", body: "Two failures in Slider." },
  { value: "cards", from: "Marco Bellini", time: "8:02", subject: "Option Cards", body: "Arrow keys felt right." },
  { value: "rules", from: "Priya Natarajan", time: "Mon", subject: "Password rules", body: "Screenshots in the thread.", disabled: true },
  { value: "strip", from: "Tomás Herrera", time: "Mon", subject: "Week Strip", body: "Typeahead works on day names." },
]

function Inbox({ back = true, ...props }: Omit<ListDetailProps, "children"> & { back?: boolean }) {
  return (
    <ListDetail {...props}>
      <ListDetailList aria-label="Inbox">
        {THREADS.map((t) => (
          <ListDetailItem key={t.value} value={t.value} disabled={t.disabled}>
            <ListDetailItemTitle>{t.from}</ListDetailItemTitle>
            <ListDetailItemMeta>{t.time}</ListDetailItemMeta>
            <ListDetailItemPreview>{t.subject}</ListDetailItemPreview>
          </ListDetailItem>
        ))}
      </ListDetailList>
      <ListDetailPanel>
        {back && <ListDetailBack />}
        {THREADS.map((t) => (
          <ListDetailContent key={t.value} value={t.value}>
            <h2>{t.subject}</h2>
            <p>{t.body}</p>
            <button type="button">Reply</button>
          </ListDetailContent>
        ))}
        <ListDetailEmpty>No message selected</ListDetailEmpty>
      </ListDetailPanel>
    </ListDetail>
  )
}

/** Stands in for the `md` breakpoint: below it, the open detail hides the list. */
function narrow() {
  const style = document.createElement("style")
  style.textContent = '[data-slot="list-detail-list"][data-view="detail"] { display: none; }'
  document.head.appendChild(style)
  return () => style.remove()
}

const option = (name: string) => screen.getByRole("option", { name })
const detail = () => screen.queryByRole("region")

describe("ListDetail", () => {
  it("renders every part's slot", () => {
    const { container } = render(<Inbox defaultValue="token" />)
    for (const slot of [
      "list-detail",
      "list-detail-list",
      "list-detail-item",
      "list-detail-item-title",
      "list-detail-item-preview",
      "list-detail-item-meta",
      "list-detail-panel",
      "list-detail-content",
      "list-detail-back",
    ]) {
      expect(container.querySelector(`[data-slot="${slot}"]`), slot).not.toBeNull()
    }
  })

  it("names each item by its title and describes it by its preview and meta", () => {
    render(<Inbox />)
    const item = option("Adaeze Okafor")
    expect(item).toHaveAccessibleDescription("Token review 9:41")
  })

  it("shows the empty state until an item is selected", async () => {
    const user = userEvent.setup()
    render(<Inbox />)
    expect(screen.getByText("No message selected")).toBeInTheDocument()
    expect(detail()).toBeNull()
    await user.click(option("Marco Bellini"))
    expect(screen.queryByText("No message selected")).toBeNull()
    expect(screen.getByRole("region", { name: "Marco Bellini" })).toHaveTextContent("Arrow keys felt right.")
  })

  it("labels the detail by the selected item's title", () => {
    render(<Inbox defaultValue="token" />)
    const region = screen.getByRole("region", { name: "Adaeze Okafor" })
    expect(region).toHaveAttribute("tabindex", "0")
    expect(region).not.toHaveAttribute("aria-live")
  })

  it("marks the selected item with data-selected and aria-selected", async () => {
    const user = userEvent.setup()
    render(<Inbox defaultValue="token" />)
    expect(option("Adaeze Okafor")).toHaveAttribute("data-selected")
    expect(option("Adaeze Okafor")).toHaveAttribute("aria-selected", "true")
    await user.click(option("Marco Bellini"))
    expect(option("Adaeze Okafor")).not.toHaveAttribute("data-selected")
    expect(option("Marco Bellini")).toHaveAttribute("data-selected")
  })

  it("follows the keyboard: arrows, Home, End and typeahead open each item", async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    render(<Inbox defaultValue="token" onValueChange={onValueChange} />)
    await user.tab()
    expect(option("Adaeze Okafor")).toHaveFocus()

    await user.keyboard("{ArrowDown}")
    expect(screen.getByRole("region", { name: "Marco Bellini" })).toBeInTheDocument()
    expect(onValueChange).toHaveBeenLastCalledWith("cards", expect.anything())

    await user.keyboard("{End}")
    expect(screen.getByRole("region", { name: "Tomás Herrera" })).toBeInTheDocument()

    await user.keyboard("{Home}")
    expect(screen.getByRole("region", { name: "Adaeze Okafor" })).toBeInTheDocument()

    await user.keyboard("t")
    expect(option("Tomás Herrera")).toHaveFocus()
    expect(screen.getByRole("region", { name: "Tomás Herrera" })).toBeInTheDocument()
  })

  it("does not select as focus moves when activateOnFocus is off", async () => {
    const user = userEvent.setup()
    render(<Inbox defaultValue="token" activateOnFocus={false} />)
    await user.tab()
    await user.keyboard("{ArrowDown}")
    expect(option("Marco Bellini")).toHaveFocus()
    expect(screen.getByRole("region", { name: "Adaeze Okafor" })).toBeInTheDocument()
    await user.keyboard("{Enter}")
    expect(screen.getByRole("region", { name: "Marco Bellini" })).toBeInTheDocument()
  })

  it("moves Tab from the list to the open detail", async () => {
    const user = userEvent.setup()
    render(<Inbox defaultValue="token" back={false} />)
    await user.tab()
    await user.tab()
    expect(screen.getByRole("region", { name: "Adaeze Okafor" })).toHaveFocus()
  })

  it("shows the empty state when focus moves onto a disabled item", async () => {
    const user = userEvent.setup()
    render(<Inbox defaultValue="cards" />)
    await user.tab()
    await user.keyboard("{ArrowDown}")
    expect(option("Priya Natarajan")).toHaveFocus()
    expect(screen.getByText("No message selected")).toBeInTheDocument()
  })

  it("does not open a disabled item on click", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 })
    const onValueChange = vi.fn()
    render(<Inbox defaultValue="token" onValueChange={onValueChange} />)
    expect(option("Priya Natarajan")).toHaveAttribute("data-disabled")
    await user.click(option("Priya Natarajan"))
    expect(onValueChange).not.toHaveBeenCalled()
    expect(screen.getByRole("region", { name: "Adaeze Okafor" })).toBeInTheDocument()
  })

  it("blocks every item when disabled", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 })
    const onValueChange = vi.fn()
    render(<Inbox defaultValue="token" disabled onValueChange={onValueChange} />)
    await user.click(option("Marco Bellini"))
    expect(onValueChange).not.toHaveBeenCalled()
  })

  it("is controlled by value", async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    const { rerender } = render(<Inbox value="token" onValueChange={onValueChange} />)
    await user.click(option("Marco Bellini"))
    expect(onValueChange).toHaveBeenCalledWith("cards", expect.anything())
    expect(screen.getByRole("region", { name: "Adaeze Okafor" })).toBeInTheDocument()
    rerender(<Inbox value="cards" onValueChange={onValueChange} />)
    expect(screen.getByRole("region", { name: "Marco Bellini" })).toBeInTheDocument()
    rerender(<Inbox value={null} onValueChange={onValueChange} />)
    expect(screen.getByText("No message selected")).toBeInTheDocument()
  })

  it("keeps the selection when onValueChange cancels", async () => {
    const user = userEvent.setup()
    render(<Inbox defaultValue="token" onValueChange={(_, details) => details.cancel()} />)
    await user.click(option("Marco Bellini"))
    expect(screen.getByRole("region", { name: "Adaeze Okafor" })).toBeInTheDocument()
  })

  describe("on a narrow screen", () => {
    it("opens the detail on press, focuses it, and goes back to the item", async () => {
      const restore = narrow()
      const user = userEvent.setup()
      const { container } = render(<Inbox />)
      const root = container.querySelector('[data-slot="list-detail"]')!
      expect(root).toHaveAttribute("data-view", "list")

      await user.click(option("Marco Bellini"))
      expect(root).toHaveAttribute("data-view", "detail")
      expect(screen.getByRole("region", { name: "Marco Bellini" })).toHaveFocus()

      await user.click(screen.getByRole("button", { name: "Back" }))
      expect(root).toHaveAttribute("data-view", "list")
      expect(option("Marco Bellini")).toHaveFocus()
      expect(option("Marco Bellini")).toHaveAttribute("aria-selected", "true")
      restore()
    })

    it("opens the detail with Enter, but not as the arrows move", async () => {
      const restore = narrow()
      const user = userEvent.setup()
      const { container } = render(<Inbox defaultValue="token" />)
      const root = container.querySelector('[data-slot="list-detail"]')!
      await user.tab()
      await user.keyboard("{ArrowDown}")
      expect(root).toHaveAttribute("data-view", "list")
      expect(option("Marco Bellini")).toHaveFocus()

      await user.keyboard("{Enter}")
      expect(root).toHaveAttribute("data-view", "detail")
      expect(screen.getByRole("region", { name: "Marco Bellini" })).toHaveFocus()
      restore()
    })

    it("reopens the selected item on press", async () => {
      const restore = narrow()
      const user = userEvent.setup()
      const { container } = render(<Inbox defaultValue="token" />)
      await user.click(option("Adaeze Okafor"))
      expect(container.querySelector('[data-slot="list-detail"]')).toHaveAttribute("data-view", "detail")
      restore()
    })

    it("stays on the list when the app refuses the press", async () => {
      const restore = narrow()
      const user = userEvent.setup()
      const { container } = render(<Inbox defaultValue="token" onValueChange={(_, d) => d.cancel()} />)
      await user.click(option("Marco Bellini"))
      expect(container.querySelector('[data-slot="list-detail"]')).toHaveAttribute("data-view", "list")
      restore()
    })
  })

  it("leaves focus in the list when both panes show", async () => {
    const user = userEvent.setup()
    render(<Inbox />)
    await user.click(option("Marco Bellini"))
    expect(option("Marco Bellini")).toHaveFocus()
  })

  it("throws when a part is used outside ListDetail", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {})
    expect(() => render(<ListDetailEmpty />)).toThrow(/inside ListDetail/)
    spy.mockRestore()
  })
})

describe("ListDetail with an agent", () => {
  function agentInbox(props: Omit<ListDetailProps, "children"> = {}) {
    const agent = createAgent()
    const onValueChange = vi.fn()
    const result = render(
      <AgentProvider agent={agent}>
        <Inbox onValueChange={onValueChange} {...props} />
      </AgentProvider>
    )
    const act = (action: string, ...args: unknown[]) => agent.act({ steps: [{ ref: "Inbox", action, args }] })
    return { agent, onValueChange, act, ...result }
  }

  it("reports the list as a select named by item titles", () => {
    const { agent } = agentInbox({ defaultValue: "token" })
    expect(agent.snapshot().find((c) => c.label === "Inbox")).toMatchObject({
      component: "select",
      value: "Adaeze Okafor",
      items: ["Adaeze Okafor", "Marco Bellini", "Priya Natarajan", "Tomás Herrera"],
      actions: ["select"],
    })
  })

  it("reads the open item's content as a region, and places its controls in it", () => {
    const { agent } = agentInbox({ defaultValue: "token" })
    const snapshot = agent.snapshot()
    expect(snapshot.find((c) => c.component === "region")).toMatchObject({
      label: "Adaeze Okafor",
      value: "Token review Two failures in Slider. Reply",
      actions: [],
    })
    expect(snapshot.find((c) => c.label === "Reply")).toMatchObject({ component: "button", in: "Adaeze Okafor" })
  })

  it("reports no region while nothing is selected", () => {
    const { agent } = agentInbox()
    expect(agent.snapshot().some((c) => c.component === "region")).toBe(false)
    expect(agent.snapshot().find((c) => c.label === "Inbox")?.value).toBe("")
  })

  it("selects by title, then by value, and the step reports the new content", async () => {
    const { agent, act, onValueChange } = agentInbox({ defaultValue: "token" })
    expect(await act("select", "Marco Bellini")).toMatchObject({ ok: true, steps: [{ value: "Marco Bellini" }] })
    expect(onValueChange).toHaveBeenLastCalledWith("cards", expect.anything())
    expect(isAgentChange(onValueChange.mock.calls[0][1])).toBe(true)
    expect(agent.snapshot().find((c) => c.component === "region")).toMatchObject({ label: "Marco Bellini" })

    expect(await act("select", "strip")).toMatchObject({ ok: true, steps: [{ value: "Tomás Herrera" }] })
  })

  it("refuses a disabled item, a missing one, and an action it does not have", async () => {
    const { act, onValueChange } = agentInbox({ defaultValue: "token" })
    const disabled = await act("select", "Priya Natarajan")
    expect(disabled.ok).toBe(false)
    expect(disabled.error?.message).toMatch(/disabled/)

    const missing = await act("select", "Nobody")
    expect(missing.ok).toBe(false)
    expect(missing.error?.message).toContain("Marco Bellini")

    const unsupported = await act("setValue", ["Marco Bellini"])
    expect(unsupported.ok).toBe(false)
    expect(onValueChange).not.toHaveBeenCalled()
  })

  it("refuses everything when the root is disabled", async () => {
    const { act, onValueChange } = agentInbox({ defaultValue: "token", disabled: true })
    const result = await act("select", "Marco Bellini")
    expect(result.error?.message).toMatch(/disabled/)
    expect(onValueChange).not.toHaveBeenCalled()
  })

  it("lets the app cancel the agent's change", async () => {
    const { agent, act } = agentInbox({
      defaultValue: "token",
      onValueChange: (_, details) => {
        if (isAgentChange(details)) details.cancel()
      },
    })
    const result = await act("select", "Marco Bellini")
    expect(result.ok).toBe(false)
    expect(result.error?.message).toMatch(/refused/i)
    expect(agent.snapshot().find((c) => c.component === "region")?.label).toBe("Adaeze Okafor")
  })

  it("works controlled", async () => {
    function Controlled() {
      const [value, setValue] = React.useState<string | null>("token")
      return <Inbox value={value} onValueChange={setValue} />
    }
    const agent = createAgent()
    render(
      <AgentProvider agent={agent}>
        <Controlled />
      </AgentProvider>
    )
    await agent.act({ steps: [{ ref: "Inbox", action: "select", args: ["Tomás Herrera"] }] })
    await waitFor(() => expect(screen.getByRole("region", { name: "Tomás Herrera" })).toBeInTheDocument())
  })

  it("shows what the agent opened on a narrow screen, without taking focus", async () => {
    const restore = narrow()
    const { act, container } = agentInbox({ defaultValue: "token" })
    await act("select", "Marco Bellini")
    expect(container.querySelector('[data-slot="list-detail"]')).toHaveAttribute("data-view", "detail")
    expect(screen.getByRole("region", { name: "Marco Bellini" })).not.toHaveFocus()
    restore()
  })
})

agentConformance({
  name: "ListDetail",
  label: "Inbox",
  render: ({ onChange, disabled }) => <Inbox defaultValue="token" disabled={disabled} onValueChange={onChange} />,
  entry: {
    component: "select",
    value: "Adaeze Okafor",
    items: ["Adaeze Okafor", "Marco Bellini", "Priya Natarajan", "Tomás Herrera"],
    actions: ["select"],
  },
  act: { action: "select", args: ["Tomás Herrera"], result: { value: "Tomás Herrera" } },
  invalid: { action: "select", args: ["Nobody"], lists: ["Adaeze Okafor", "Marco Bellini", "Tomás Herrera"] },
  commits: 2,
  person: async (user) => {
    await user.click(screen.getByRole("option", { name: "Marco Bellini" }))
  },
})
