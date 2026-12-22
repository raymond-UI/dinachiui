import React from "react"
import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, it, expect, vi } from "vitest"
import {
  SplitView,
  SplitViewBack,
  SplitViewContent,
  SplitViewEmpty,
  SplitViewItem,
  SplitViewItemMeta,
  SplitViewItemPreview,
  SplitViewItemTitle,
  SplitViewList,
  SplitViewPanel,
  type SplitViewProps,
} from "./split-view"
import { AgentProvider, createAgent, isAgentChange } from "../agent"
import { agentConformance } from "../test/agent-conformance"

const THREADS = [
  { value: "token", from: "Adaeze Okafor", time: "9:41", subject: "Token review", body: "Two failures in Slider." },
  { value: "cards", from: "Marco Bellini", time: "8:02", subject: "Option Cards", body: "Arrow keys felt right." },
  { value: "rules", from: "Priya Natarajan", time: "Mon", subject: "Password rules", body: "Screenshots in the thread.", disabled: true },
  { value: "strip", from: "Tomás Herrera", time: "Mon", subject: "Week Strip", body: "Typeahead works on day names." },
]

function Inbox({ back = true, ...props }: Omit<SplitViewProps, "children"> & { back?: boolean }) {
  return (
    <SplitView {...props}>
      <SplitViewList aria-label="Inbox">
        {THREADS.map((t) => (
          <SplitViewItem key={t.value} value={t.value} disabled={t.disabled}>
            <SplitViewItemTitle>{t.from}</SplitViewItemTitle>
            <SplitViewItemMeta>{t.time}</SplitViewItemMeta>
            <SplitViewItemPreview>{t.subject}</SplitViewItemPreview>
          </SplitViewItem>
        ))}
      </SplitViewList>
      <SplitViewPanel>
        {back && <SplitViewBack />}
        {THREADS.map((t) => (
          <SplitViewContent key={t.value} value={t.value}>
            <h2>{t.subject}</h2>
            <p>{t.body}</p>
            <button type="button">Reply</button>
          </SplitViewContent>
        ))}
        <SplitViewEmpty>No message selected</SplitViewEmpty>
      </SplitViewPanel>
    </SplitView>
  )
}

/** Stands in for the `md` breakpoint: below it, one pane hides while the other shows. */
function narrow() {
  const style = document.createElement("style")
  style.setAttribute("data-narrow", "")
  style.textContent = [
    '[data-slot="split-view-list"][data-view="detail"] { display: none; }',
    '[data-slot="split-view-panel"][data-view="list"] { display: none; }',
    '[data-slot="split-view-back"] { display: block; }',
  ].join("\n")
  document.head.appendChild(style)
  return () => style.remove()
}

afterEach(() => document.head.querySelectorAll("style[data-narrow]").forEach((s) => s.remove()))

const option = (name: string) => screen.getByRole("option", { name })
const detail = () => screen.queryByRole("region")

describe("SplitView", () => {
  it("renders every part's slot", () => {
    const { container } = render(<Inbox defaultValue="token" />)
    for (const slot of [
      "split-view",
      "split-view-list",
      "split-view-item",
      "split-view-item-title",
      "split-view-item-preview",
      "split-view-item-meta",
      "split-view-panel",
      "split-view-content",
      "split-view-back",
    ]) {
      expect(container.querySelector(`[data-slot="${slot}"]`), slot).not.toBeNull()
    }
  })

  it("renders the empty slot while nothing is selected", () => {
    const { container } = render(<Inbox />)
    expect(container.querySelector('[data-slot="split-view-empty"]')).not.toBeNull()
  })

  it("describes an item only by the parts it renders", () => {
    render(
      <SplitView>
        <SplitViewList aria-label="Inbox">
          <SplitViewItem value="a">
            <SplitViewItemTitle>Adaeze Okafor</SplitViewItemTitle>
            <SplitViewItemPreview>Token review</SplitViewItemPreview>
          </SplitViewItem>
          <SplitViewItem value="b">
            <SplitViewItemTitle>Marco Bellini</SplitViewItemTitle>
          </SplitViewItem>
        </SplitViewList>
      </SplitView>
    )
    const withPreview = option("Adaeze Okafor")
    expect(withPreview).toHaveAccessibleDescription("Token review")
    expect(withPreview.getAttribute("aria-describedby")?.split(" ")).toHaveLength(1)
    expect(option("Marco Bellini")).not.toHaveAttribute("aria-describedby")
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
      const root = container.querySelector('[data-slot="split-view"]')!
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
      const root = container.querySelector('[data-slot="split-view"]')!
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
      expect(container.querySelector('[data-slot="split-view"]')).toHaveAttribute("data-view", "detail")
      restore()
    })

    it("does not open a refused item when the arrows reach it later", async () => {
      narrow()
      const user = userEvent.setup()
      let refuse = true
      const { container } = render(
        <Inbox
          defaultValue="token"
          onValueChange={(_, details) => {
            if (refuse) details.cancel()
          }}
        />
      )
      await user.click(option("Marco Bellini"))
      refuse = false
      option("Adaeze Okafor").focus()
      await user.keyboard("{ArrowDown}")
      expect(option("Marco Bellini")).toHaveAttribute("aria-selected", "true")
      expect(container.querySelector('[data-slot="split-view"]')).toHaveAttribute("data-view", "list")
      expect(option("Marco Bellini")).toHaveFocus()
    })

    it("does not reopen an item a controlled value leaves and returns to", async () => {
      narrow()
      const user = userEvent.setup()
      const { container, rerender } = render(<Inbox value="token" />)
      await user.click(option("Adaeze Okafor"))
      const root = container.querySelector('[data-slot="split-view"]')!
      expect(root).toHaveAttribute("data-view", "detail")
      rerender(<Inbox value="cards" />)
      expect(root).toHaveAttribute("data-view", "list")
      rerender(<Inbox value="token" />)
      expect(root).toHaveAttribute("data-view", "list")
    })

    it("moves focus to the content when an agent opens an item from the list", async () => {
      narrow()
      const user = userEvent.setup()
      const agent = createAgent()
      render(
        <AgentProvider agent={agent}>
          <Inbox defaultValue="token" />
        </AgentProvider>
      )
      await user.tab()
      expect(option("Adaeze Okafor")).toHaveFocus()
      await agent.act({ steps: [{ ref: "Inbox", action: "select", args: ["Marco Bellini"] }] })
      expect(screen.getByRole("region", { name: "Marco Bellini" })).toHaveFocus()
    })

    it("returns focus to the list when the detail closes under it", async () => {
      narrow()
      const user = userEvent.setup()
      function Deletable() {
        const [value, setValue] = React.useState<string | null>("token")
        return (
          <SplitView value={value} onValueChange={setValue}>
            <SplitViewList aria-label="Inbox">
              {THREADS.map((t) => (
                <SplitViewItem key={t.value} value={t.value}>
                  <SplitViewItemTitle>{t.from}</SplitViewItemTitle>
                </SplitViewItem>
              ))}
            </SplitViewList>
            <SplitViewPanel>
              {THREADS.map((t) => (
                <SplitViewContent key={t.value} value={t.value}>
                  <button type="button" onClick={() => setValue(null)}>
                    Delete
                  </button>
                </SplitViewContent>
              ))}
            </SplitViewPanel>
          </SplitView>
        )
      }
      render(<Deletable />)
      await user.click(option("Marco Bellini"))
      await user.click(screen.getByRole("button", { name: "Delete" }))
      expect(screen.queryByRole("region")).toBeNull()
      expect(screen.getByRole("listbox", { name: "Inbox" }).contains(document.activeElement)).toBe(true)
    })

    it("focuses Back when the opened item has no content", async () => {
      narrow()
      const user = userEvent.setup()
      render(
        <SplitView>
          <SplitViewList aria-label="Inbox">
            <SplitViewItem value="a">
              <SplitViewItemTitle>Adaeze Okafor</SplitViewItemTitle>
            </SplitViewItem>
          </SplitViewList>
          <SplitViewPanel>
            <SplitViewBack />
          </SplitViewPanel>
        </SplitView>
      )
      await user.click(option("Adaeze Okafor"))
      expect(screen.getByRole("button", { name: "Back" })).toHaveFocus()
    })

    it("focuses the list from Back when the root is disabled", async () => {
      narrow()
      const user = userEvent.setup()
      const { rerender } = render(<Inbox defaultValue="token" />)
      await user.click(option("Adaeze Okafor"))
      rerender(<Inbox defaultValue="token" disabled />)
      await user.click(screen.getByRole("button", { name: "Back" }))
      expect(screen.getByRole("listbox", { name: "Inbox" }).contains(document.activeElement)).toBe(true)
    })

    it("stays on the list when the app refuses the press", async () => {
      const restore = narrow()
      const user = userEvent.setup()
      const { container } = render(<Inbox defaultValue="token" onValueChange={(_, d) => d.cancel()} />)
      await user.click(option("Marco Bellini"))
      expect(container.querySelector('[data-slot="split-view"]')).toHaveAttribute("data-view", "list")
      restore()
    })
  })

  it("leaves focus in the list when both panes show", async () => {
    const user = userEvent.setup()
    render(<Inbox />)
    await user.click(option("Marco Bellini"))
    expect(option("Marco Bellini")).toHaveFocus()
  })

  it("does not reopen a pressed item as the arrows leave and return to it", async () => {
    const user = userEvent.setup()
    const { container } = render(<Inbox defaultValue="token" />)
    const root = container.querySelector('[data-slot="split-view"]')!
    await user.click(option("Marco Bellini"))
    expect(root).toHaveAttribute("data-view", "detail")
    await user.keyboard("{ArrowUp}")
    expect(root).toHaveAttribute("data-view", "list")
    await user.keyboard("{ArrowDown}")
    expect(root).toHaveAttribute("data-view", "list")
    expect(option("Marco Bellini")).toHaveFocus()
  })

  it("names the item by its title for agents when label is set for typeahead", () => {
    const agent = createAgent()
    render(
      <AgentProvider agent={agent}>
        <SplitView>
          <SplitViewList aria-label="Inbox">
            <SplitViewItem value="a" label="Okafor">
              <SplitViewItemTitle>Adaeze Okafor</SplitViewItemTitle>
            </SplitViewItem>
          </SplitViewList>
        </SplitView>
      </AgentProvider>
    )
    expect(agent.snapshot().find((c) => c.label === "Inbox")?.items).toEqual(["Adaeze Okafor"])
  })

  it("throws when a part is used outside SplitView", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {})
    expect(() => render(<SplitViewEmpty />)).toThrow(/inside SplitView/)
    spy.mockRestore()
  })
})

describe("SplitView with an agent", () => {
  function agentInbox(props: Omit<SplitViewProps, "children"> = {}) {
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
      value: "Token reviewTwo failures in Slider.Reply",
      actions: [],
    })
    expect(snapshot.find((c) => c.label === "Reply")).toMatchObject({ component: "button", in: "Adaeze Okafor" })
  })

  it("leaves secrets out of the content it reads", () => {
    const agent = createAgent()
    render(
      <AgentProvider agent={agent}>
        <SplitView defaultValue="a">
          <SplitViewList aria-label="Inbox">
            <SplitViewItem value="a">
              <SplitViewItemTitle>Adaeze Okafor</SplitViewItemTitle>
            </SplitViewItem>
          </SplitViewList>
          <SplitViewPanel>
            <SplitViewContent value="a">
              <p>Your code is</p>
              <p data-agent-secret>493021</p>
            </SplitViewContent>
          </SplitViewPanel>
        </SplitView>
      </AgentProvider>
    )
    const region = agent.snapshot().find((c) => c.component === "region")
    expect(region?.value).toBe("Your code is")
  })

  it("leaves the pane a narrow screen hides out of the snapshot", async () => {
    narrow()
    // jsdom has no checkVisibility; this one reads the stylesheet as a browser would.
    const proto = Element.prototype as { checkVisibility?: (this: Element) => boolean }
    proto.checkVisibility = function (this: Element) {
      for (let el: Element | null = this; el; el = el.parentElement) {
        if (getComputedStyle(el).display === "none") return false
      }
      return true
    }
    try {
      const user = userEvent.setup()
      const { agent } = agentInbox({ defaultValue: "token" })
      expect(agent.snapshot().some((c) => c.component === "region")).toBe(false)
      expect(agent.snapshot().some((c) => c.label === "Inbox")).toBe(true)

      await user.click(option("Marco Bellini"))
      expect(agent.snapshot().some((c) => c.label === "Inbox")).toBe(false)
      expect(agent.snapshot().find((c) => c.component === "region")?.label).toBe("Marco Bellini")
    } finally {
      delete proto.checkVisibility
    }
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

  it("shows what the agent opened on a narrow screen, without taking focus from elsewhere", async () => {
    const restore = narrow()
    const { act, container } = agentInbox({ defaultValue: "token" })
    await act("select", "Marco Bellini")
    expect(container.querySelector('[data-slot="split-view"]')).toHaveAttribute("data-view", "detail")
    expect(screen.getByRole("region", { name: "Marco Bellini" })).not.toHaveFocus()
    restore()
  })
})

agentConformance({
  name: "SplitView",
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
