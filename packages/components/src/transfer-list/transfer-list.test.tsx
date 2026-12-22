import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, it, expect, vi } from "vitest"
import {
  TransferList,
  TransferListColumn,
  TransferListCount,
  TransferListHeader,
  TransferListLabel,
  TransferListList,
  TransferListMove,
  TransferListMoves,
  type TransferListProps,
} from "./transfer-list"
import { AgentProvider, createAgent, isAgentChange, useAgentAction } from "../agent"
import { agentConformance } from "../test/agent-conformance"

const PERMISSIONS = [
  { value: "view", label: "View projects" },
  { value: "edit", label: "Edit components" },
  { value: "publish", label: "Publish themes" },
  { value: "billing", label: "View billing", disabled: true },
  { value: "invite", label: "Invite members" },
]

type Props = Omit<TransferListProps, "items" | "children"> & { items?: TransferListProps["items"] }

function Permissions({ items = PERMISSIONS, ...props }: Props) {
  return (
    <TransferList items={items} {...props}>
      <TransferListColumn side="source">
        <TransferListHeader>
          <TransferListLabel>Available</TransferListLabel>
          <TransferListCount />
        </TransferListHeader>
        <TransferListList empty="Everything is granted" />
      </TransferListColumn>
      <TransferListMoves />
      <TransferListColumn side="target">
        <TransferListHeader>
          <TransferListLabel>Granted</TransferListLabel>
          <TransferListCount />
        </TransferListHeader>
        <TransferListList empty="Nothing granted yet" />
      </TransferListColumn>
    </TransferList>
  )
}

const source = () => screen.getByRole("listbox", { name: "Available" })
const target = () => screen.getByRole("listbox", { name: "Granted" })
const optionsIn = (list: HTMLElement) => within(list).queryAllByRole("option").map((o) => o.textContent)
const option = (list: HTMLElement, name: string) => within(list).getByRole("option", { name })
const button = (name: string) => screen.getByRole("button", { name })

function agentPermissions(props: Props = {}) {
  const agent = createAgent()
  const onValueChange = vi.fn()
  render(
    <AgentProvider agent={agent}>
      <Permissions onValueChange={onValueChange} {...props} />
    </AgentProvider>
  )
  const act = (action: string, ...args: unknown[]) => agent.act({ steps: [{ ref: "Granted", action, args }] })
  const entry = () => agent.snapshot().find((c) => c.label === "Granted")
  return { agent, onValueChange, act, entry }
}

describe("TransferList", () => {
  it("renders two labelled lists with counts, every part's slot, and the item order", () => {
    render(<Permissions defaultValue={["invite", "view"]} />)
    expect(optionsIn(source())).toEqual(["Edit components", "Publish themes", "View billing"])
    expect(optionsIn(target())).toEqual(["View projects", "Invite members"])
    expect(source()).toHaveAttribute("aria-multiselectable", "true")
    const counts = document.querySelectorAll('[data-slot="transfer-list-count"]')
    expect([...counts].map((c) => c.textContent)).toEqual(["3", "2"])
    for (const slot of ["", "-column", "-header", "-label", "-count", "-list", "-moves", "-move"]) {
      expect(document.querySelector(`[data-slot="transfer-list${slot}"]`)).not.toBeNull()
    }
    expect(document.querySelector('[data-side="target"]')).toHaveAttribute("data-slot", "transfer-list-column")
  })

  it("names each move button after the column it moves to", () => {
    render(<Permissions />)
    for (const name of ["Move selected to Granted", "Move selected to Available", "Move all to Granted", "Move all to Available"]) {
      expect(button(name)).toBeInTheDocument()
    }
  })

  it("takes a plain click as one item, Ctrl-click to toggle and Shift-click for a range", async () => {
    const user = userEvent.setup()
    render(<Permissions />)
    await user.click(option(source(), "View projects"))
    await user.click(option(source(), "Edit components"))
    expect(option(source(), "View projects")).toHaveAttribute("aria-selected", "false")
    await user.keyboard("{Control>}")
    await user.click(option(source(), "View projects"))
    await user.keyboard("{/Control}")
    expect(option(source(), "View projects")).toHaveAttribute("aria-selected", "true")
    expect(option(source(), "Edit components")).toHaveAttribute("aria-selected", "true")

    await user.click(option(source(), "View projects"))
    await user.keyboard("{Shift>}")
    await user.click(option(source(), "Publish themes"))
    await user.keyboard("{/Shift}")
    expect(optionsIn(source()).filter((_, i) => within(source()).getAllByRole("option")[i].getAttribute("aria-selected") === "true")).toEqual([
      "View projects",
      "Edit components",
      "Publish themes",
    ])
  })

  it("moves the selection across, in item order, and deselects what moved", async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    render(<Permissions defaultValue={["publish"]} onValueChange={onValueChange} />)
    const moveRight = button("Move selected to Granted")
    expect(moveRight).toHaveAttribute("aria-disabled", "true")
    expect(moveRight).toHaveAttribute("data-disabled")

    await user.click(option(source(), "Invite members"))
    await user.keyboard("{Control>}")
    await user.click(option(source(), "View projects"))
    await user.keyboard("{/Control}")
    expect(moveRight).not.toHaveAttribute("data-disabled")
    await user.click(moveRight)

    expect(onValueChange).toHaveBeenLastCalledWith(["view", "publish", "invite"], expect.objectContaining({ reason: "move" }))
    expect(isAgentChange(onValueChange.mock.calls[0][1])).toBe(false)
    expect(optionsIn(target())).toEqual(["View projects", "Publish themes", "Invite members"])
    expect(option(target(), "View projects")).toHaveAttribute("aria-selected", "false")
    expect(moveRight).toHaveAttribute("data-disabled")
    expect(moveRight).toHaveFocus()
  })

  it("moves the selection back to the source", async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    render(<Permissions defaultValue={["view", "edit"]} onValueChange={onValueChange} />)
    await user.click(option(target(), "Edit components"))
    await user.click(button("Move selected to Available"))
    expect(onValueChange).toHaveBeenLastCalledWith(["view"], expect.anything())
    expect(optionsIn(source())).toEqual(["Edit components", "Publish themes", "View billing", "Invite members"])
  })

  it("moves every enabled item with move all, leaving disabled items where they are", async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    render(<Permissions onValueChange={onValueChange} />)
    await user.click(button("Move all to Granted"))
    expect(onValueChange).toHaveBeenLastCalledWith(["view", "edit", "publish", "invite"], expect.objectContaining({ reason: "move-all" }))
    expect(optionsIn(source())).toEqual(["View billing"])
    expect(button("Move all to Granted")).toHaveAttribute("data-disabled")
    expect(button("Move all to Granted")).toHaveFocus()
  })

  it("keeps a disabled item in the target through move all", async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    render(<Permissions defaultValue={["view", "billing"]} onValueChange={onValueChange} />)
    await user.click(button("Move all to Available"))
    expect(onValueChange).toHaveBeenLastCalledWith(["billing"], expect.anything())
    expect(optionsIn(target())).toEqual(["View billing"])
    expect(button("Move all to Available")).toHaveAttribute("data-disabled")
  })

  it("does not select a disabled item, and leaves it out when everything is selected", async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    render(<Permissions onValueChange={onValueChange} />)
    const billing = option(source(), "View billing")
    expect(billing).toHaveAttribute("data-disabled")
    await user.click(billing)
    expect(billing).toHaveAttribute("aria-selected", "false")
    expect(button("Move selected to Granted")).toHaveAttribute("data-disabled")

    option(source(), "View projects").focus()
    await user.keyboard("{Control>}a{/Control}")
    await user.click(button("Move selected to Granted"))
    expect(onValueChange).toHaveBeenLastCalledWith(["view", "edit", "publish", "invite"], expect.anything())
  })

  it("moves the selection with Enter, and the focused item when nothing is selected", async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    render(<Permissions onValueChange={onValueChange} />)
    await user.click(option(source(), "Edit components"))
    await user.keyboard("{ArrowDown}{Enter}")
    expect(onValueChange).toHaveBeenLastCalledWith(["edit"], expect.objectContaining({ reason: "move" }))
    expect(source()).toContainElement(document.activeElement as HTMLElement)

    option(source(), "Invite members").focus()
    await user.keyboard("{Enter}")
    expect(onValueChange).toHaveBeenLastCalledWith(["edit", "invite"], expect.anything())
  })

  it("selects with Space rather than moving", async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    render(<Permissions onValueChange={onValueChange} />)
    option(source(), "View projects").focus()
    await user.keyboard(" ")
    expect(option(source(), "View projects")).toHaveAttribute("aria-selected", "true")
    expect(onValueChange).not.toHaveBeenCalled()
  })

  it("extends the selection with Shift and an arrow, then moves it with Enter", async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    render(<Permissions onValueChange={onValueChange} />)
    await user.click(option(source(), "View projects"))
    await user.keyboard("{Shift>}{ArrowDown}{/Shift}{Enter}")
    expect(onValueChange).toHaveBeenLastCalledWith(["view", "edit"], expect.anything())
  })

  it("does not move a focused disabled item with Enter", async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    render(<Permissions onValueChange={onValueChange} />)
    option(source(), "View billing").focus()
    await user.keyboard("{Enter}")
    expect(onValueChange).not.toHaveBeenCalled()
  })

  it("moves an item on double-click, keeping focus in its list", async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    render(<Permissions onValueChange={onValueChange} />)
    await user.dblClick(option(source(), "Publish themes"))
    expect(onValueChange).toHaveBeenLastCalledWith(["publish"], expect.anything())
    expect(optionsIn(target())).toEqual(["Publish themes"])
    expect(source()).toContainElement(document.activeElement as HTMLElement)
    expect(document.activeElement).toHaveAttribute("role", "option")
  })

  it("hands focus to the other list when a move empties its own", async () => {
    const user = userEvent.setup()
    render(<Permissions defaultValue={["edit"]} />)
    option(target(), "Edit components").focus()
    await user.keyboard("{Enter}")
    expect(option(source(), "Edit components")).toHaveFocus()
    expect(document.activeElement).not.toBe(document.body)
  })

  it("describes an empty list by its empty message", () => {
    render(<Permissions />)
    const empty = screen.getByText("Nothing granted yet")
    expect(empty).toHaveAttribute("data-slot", "transfer-list-empty")
    expect(target()).toHaveAttribute("aria-describedby", empty.id)
    expect(source()).not.toHaveAttribute("aria-describedby")
  })

  it("keeps the value a controlled parent does not apply", async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    render(<Permissions value={["view"]} onValueChange={onValueChange} />)
    await user.click(button("Move all to Granted"))
    expect(onValueChange).toHaveBeenCalledWith(["view", "edit", "publish", "invite"], expect.anything())
    expect(optionsIn(target())).toEqual(["View projects"])
  })

  it("follows a controlled value", () => {
    const { rerender } = render(<Permissions value={["view"]} />)
    rerender(<Permissions value={["view", "invite"]} />)
    expect(optionsIn(target())).toEqual(["View projects", "Invite members"])
  })

  it("keeps items and their selection where they are when the app cancels", async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn((_: string[], details: { cancel(): void }) => details.cancel())
    render(<Permissions onValueChange={onValueChange} />)
    await user.click(option(source(), "View projects"))
    await user.click(button("Move selected to Granted"))
    expect(onValueChange).toHaveBeenCalled()
    expect(optionsIn(target())).toEqual([])
    expect(option(source(), "View projects")).toHaveAttribute("aria-selected", "true")
  })

  it("keeps values no item has yet", async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    render(<Permissions defaultValue={["later", "view"]} onValueChange={onValueChange} />)
    await user.click(button("Move all to Available"))
    expect(onValueChange).toHaveBeenLastCalledWith(["later"], expect.anything())
  })

  it("blocks everything when disabled", async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    render(<Permissions disabled defaultValue={["view"]} onValueChange={onValueChange} />)
    expect(document.querySelector('[data-slot="transfer-list"]')).toHaveAttribute("data-disabled")
    expect(source()).toHaveAttribute("aria-disabled", "true")
    for (const b of screen.getAllByRole("button")) expect(b).toHaveAttribute("data-disabled")
    await user.click(button("Move all to Granted"))
    expect(onValueChange).not.toHaveBeenCalled()
  })

  it("takes custom button names, item content and counts", async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    render(
      <TransferList items={PERMISSIONS} onValueChange={onValueChange}>
        <TransferListColumn side="source">
          <TransferListLabel>Available</TransferListLabel>
          <TransferListCount>{(n) => `${n} left`}</TransferListCount>
          <TransferListList renderItem={(item) => <span data-testid="row">{item.label.toUpperCase()}</span>} />
        </TransferListColumn>
        <TransferListMoves>
          <TransferListMove to="target" all aria-label="Grant all" />
          <TransferListMove to="source">Revoke</TransferListMove>
        </TransferListMoves>
        <TransferListColumn side="target">
          <TransferListLabel>Granted</TransferListLabel>
          <TransferListList />
        </TransferListColumn>
      </TransferList>
    )
    expect(screen.getByText("5 left")).toBeInTheDocument()
    expect(screen.getAllByTestId("row")[0]).toHaveTextContent("VIEW PROJECTS")
    expect(button("Revoke")).toHaveAttribute("data-disabled")
    await user.click(button("Grant all"))
    expect(onValueChange).toHaveBeenCalled()
  })

  it("names the group after both column labels", () => {
    render(<Permissions />)
    expect(screen.getByRole("group", { name: "Available Granted" })).toHaveAttribute("data-slot", "transfer-list")
  })

  it("toggles a row from its check box rather than replacing the selection", async () => {
    const user = userEvent.setup()
    render(<Permissions />)
    const box = (name: string) => option(source(), name).querySelector("[aria-hidden]") as HTMLElement
    await user.click(option(source(), "View projects"))
    await user.click(box("Edit components"))
    expect(option(source(), "View projects")).toHaveAttribute("aria-selected", "true")
    expect(option(source(), "Edit components")).toHaveAttribute("aria-selected", "true")
    await user.click(box("View projects"))
    expect(option(source(), "View projects")).toHaveAttribute("aria-selected", "false")
    await user.click(box("View billing"))
    expect(option(source(), "View billing")).toHaveAttribute("aria-selected", "false")
  })

  describe("on a coarse pointer", () => {
    const original = window.matchMedia
    afterEach(() => {
      window.matchMedia = original
    })

    it("toggles items on a tap", async () => {
      window.matchMedia = ((query: string) => ({
        ...original(query),
        matches: query === "(pointer: coarse)",
      })) as typeof window.matchMedia
      const user = userEvent.setup()
      render(<Permissions />)
      await user.click(option(source(), "View projects"))
      await user.click(option(source(), "Edit components"))
      expect(option(source(), "View projects")).toHaveAttribute("aria-selected", "true")
      expect(option(source(), "Edit components")).toHaveAttribute("aria-selected", "true")
      await user.click(option(source(), "View projects"))
      expect(option(source(), "View projects")).toHaveAttribute("aria-selected", "false")
    })
  })

  it("drops a selection whose item left the column some other way", async () => {
    const user = userEvent.setup()
    const { rerender } = render(<Permissions value={[]} />)
    await user.click(option(source(), "View projects"))
    rerender(<Permissions value={["view"]} />)
    rerender(<Permissions value={[]} />)
    expect(option(source(), "View projects")).toHaveAttribute("aria-selected", "false")
    expect(button("Move selected to Granted")).toHaveAttribute("data-disabled")
  })

  it("hands focus to the other list when a double-click empties its own", async () => {
    const user = userEvent.setup()
    render(<Permissions defaultValue={["edit"]} />)
    await user.dblClick(option(target(), "Edit components"))
    expect(option(source(), "Edit components")).toHaveFocus()
  })

  it("adds the empty message to a description the list already has", () => {
    render(
      <TransferList items={PERMISSIONS}>
        <TransferListColumn side="target">
          <TransferListLabel>Granted</TransferListLabel>
          <TransferListList empty="Nothing granted yet" aria-describedby="hint" />
        </TransferListColumn>
        <p id="hint">Pick from the left</p>
      </TransferList>
    )
    expect(target().getAttribute("aria-describedby")).toBe(`hint ${screen.getByText("Nothing granted yet").id}`)
  })

  it("throws a clear error outside TransferList", () => {
    vi.spyOn(console, "error").mockImplementation(() => {})
    expect(() => render(<TransferListMove to="target" />)).toThrow(/inside <TransferList>/)
    vi.mocked(console.error).mockRestore()
  })
})

describe("TransferList: agent", () => {
  it("reports one select control over the target, with both sides readable", () => {
    const { agent, entry } = agentPermissions({ defaultValue: ["invite", "view"] })
    expect(entry()).toMatchObject({
      component: "select",
      multiple: true,
      value: ["View projects", "Invite members"],
      items: ["View projects", "Edit components", "Publish themes", "View billing", "Invite members"],
      actions: ["select", "setValue"],
      hint: expect.stringContaining("Available"),
    })
    const labels = agent.snapshot().map((c) => c.label)
    expect(labels).not.toContain("Available")
    expect(agent.snapshot().some((c) => c.component === "button")).toBe(false)
  })

  it("moves a named item to the target with select", async () => {
    const { act, onValueChange, entry } = agentPermissions({ defaultValue: ["invite"] })
    expect((await act("select", "Edit components")).ok).toBe(true)
    expect(onValueChange).toHaveBeenLastCalledWith(["edit", "invite"], expect.anything())
    expect(isAgentChange(onValueChange.mock.calls[0][1])).toBe(true)
    expect(entry()?.value).toEqual(["Edit components", "Invite members"])
  })

  it("does nothing when select names an item already in the target", async () => {
    const { act, onValueChange } = agentPermissions({ defaultValue: ["view"] })
    expect((await act("select", "View projects")).ok).toBe(true)
    expect(onValueChange).not.toHaveBeenCalled()
  })

  it("sets the whole target with setValue, moving items both ways", async () => {
    const { act, onValueChange, entry } = agentPermissions({ defaultValue: ["view", "edit"] })
    expect((await act("setValue", ["Invite members", "edit"])).ok).toBe(true)
    expect(onValueChange).toHaveBeenLastCalledWith(["edit", "invite"], expect.anything())
    expect(entry()?.value).toEqual(["Edit components", "Invite members"])
  })

  it("does nothing when setValue names the target as it is", async () => {
    const { act, onValueChange } = agentPermissions({ defaultValue: ["view", "edit"] })
    expect((await act("setValue", ["Edit components", "View projects"])).ok).toBe(true)
    expect(onValueChange).not.toHaveBeenCalled()
  })

  it("refuses to move a disabled item into the target", async () => {
    const { act, onValueChange } = agentPermissions()
    for (const result of [await act("select", "View billing"), await act("setValue", ["View billing"])]) {
      expect(result.ok).toBe(false)
      expect(result.error?.message).toMatch(/disabled/)
    }
    expect(onValueChange).not.toHaveBeenCalled()
  })

  it("refuses to move a disabled item out of the target, and lets it be named again", async () => {
    const { act, onValueChange } = agentPermissions({ defaultValue: ["billing", "view"] })
    const dropped = await act("setValue", ["View projects"])
    expect(dropped.ok).toBe(false)
    expect(dropped.error?.message).toMatch(/"View billing" is disabled and stays in Granted/)
    expect(onValueChange).not.toHaveBeenCalled()

    expect((await act("setValue", ["View billing", "Invite members"])).ok).toBe(true)
    expect(onValueChange).toHaveBeenLastCalledWith(["billing", "invite"], expect.anything())
    expect((await act("select", "View billing")).ok).toBe(true)
  })

  it("lists every item when a choice does not exist", async () => {
    const { act } = agentPermissions()
    const result = await act("setValue", ["Delete projects"])
    expect(result.ok).toBe(false)
    expect(result.error?.message).toContain("Invite members")
  })

  it("keeps values no item has through setValue", async () => {
    const { act, onValueChange } = agentPermissions({ defaultValue: ["later", "view"] })
    expect((await act("setValue", ["Edit components"])).ok).toBe(true)
    expect(onValueChange).toHaveBeenLastCalledWith(["edit", "later"], expect.anything())
  })

  it("is named by the list's aria-label when there is no label", () => {
    const agent = createAgent()
    render(
      <AgentProvider agent={agent}>
        <TransferList items={PERMISSIONS}>
          <TransferListColumn side="source">
            <TransferListList aria-label="Available" />
          </TransferListColumn>
          <TransferListColumn side="target">
            <TransferListList aria-label="Granted" />
          </TransferListColumn>
        </TransferList>
      </AgentProvider>
    )
    expect(agent.snapshot().find((c) => c.component === "select")).toMatchObject({
      label: "Granted",
      hint: expect.stringContaining("Available"),
    })
  })

  it("leaves an action registered in a column header to the bridge", async () => {
    const run = vi.fn(() => "sorted")
    function SortAction() {
      useAgentAction({ name: "sortGranted", description: "Sort the granted list.", run })
      return null
    }
    const agent = createAgent()
    render(
      <AgentProvider agent={agent}>
        <TransferList items={PERMISSIONS}>
          <TransferListColumn side="target">
            <TransferListHeader>
              <TransferListLabel>Granted</TransferListLabel>
              <SortAction />
            </TransferListHeader>
            <TransferListList />
          </TransferListColumn>
        </TransferList>
      </AgentProvider>
    )
    expect(agent.actions().map((a) => a.name)).toContain("sortGranted")
  })

  it("renders no agent markup on the move buttons outside AgentProvider", () => {
    render(<Permissions />)
    expect(document.querySelector("[data-agent-part]")).toBeNull()
  })
})

agentConformance({
  name: "TransferList",
  label: "Granted",
  render: ({ onChange, disabled }) => (
    <Permissions defaultValue={["view"]} disabled={disabled} onValueChange={onChange} />
  ),
  entry: { component: "select", value: ["View projects"], multiple: true, actions: ["select", "setValue"] },
  act: { action: "select", args: ["Publish themes"], result: { value: ["View projects", "Publish themes"] } },
  invalid: { action: "select", args: ["Delete projects"], lists: ["View projects", "Invite members"] },
  commits: 2,
  person: async (user) => {
    await user.click(screen.getByRole("button", { name: "Move all to Granted" }))
  },
})
