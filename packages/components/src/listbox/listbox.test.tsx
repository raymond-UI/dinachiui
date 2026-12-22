import React from "react"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, it, expect, vi } from "vitest"
import {
  Listbox,
  ListboxGroup,
  ListboxGroupLabel,
  ListboxItem,
  ListboxLabel,
  ListboxList,
  ListboxSeparator,
} from "./listbox"
import { AgentProvider, createAgent } from "../agent"
import { agentConformance } from "../test/agent-conformance"

function Fruits(props: Omit<React.ComponentProps<typeof Listbox<string, boolean | "opt-in">>, "children">) {
  return (
    <Listbox {...props}>
      <ListboxLabel>Fruit</ListboxLabel>
      <ListboxList>
        <ListboxItem value="apple">Apple</ListboxItem>
        <ListboxItem value="banana" disabled>
          Banana
        </ListboxItem>
        <ListboxItem value="cherry">Cherry</ListboxItem>
      </ListboxList>
    </Listbox>
  )
}

function Letters(props: Omit<React.ComponentProps<typeof Listbox<string, boolean | "opt-in">>, "children">) {
  return (
    <Listbox {...props}>
      <ListboxList aria-label="Letters">
        <ListboxItem value="a">A</ListboxItem>
        <ListboxItem value="b">B</ListboxItem>
        <ListboxItem value="c">C</ListboxItem>
      </ListboxList>
    </Listbox>
  )
}

function agentFruits(props: Omit<React.ComponentProps<typeof Listbox<string, boolean | "opt-in">>, "children">) {
  const agent = createAgent()
  const onValueChange = vi.fn()
  render(
    <AgentProvider agent={agent}>
      <Fruits {...props} onValueChange={onValueChange} />
    </AgentProvider>
  )
  const act = (action: string, ...args: unknown[]) => agent.act({ steps: [{ ref: "Fruit", action, args }] })
  return { agent, onValueChange, act }
}

describe("Listbox", () => {
  it("renders a labelled listbox with every part's slot", () => {
    render(
      <Listbox defaultValue="a">
        <ListboxLabel>Letters</ListboxLabel>
        <ListboxList>
          <ListboxGroup>
            <ListboxGroupLabel>First</ListboxGroupLabel>
            <ListboxItem value="a">A</ListboxItem>
          </ListboxGroup>
          <ListboxSeparator />
          <ListboxItem value="b">B</ListboxItem>
        </ListboxList>
      </Listbox>
    )
    const list = screen.getByRole("listbox", { name: "Letters" })
    expect(list).toHaveAttribute("data-slot", "listbox-list")
    for (const slot of ["label", "group", "group-label", "item", "item-indicator", "separator"]) {
      expect(document.querySelector(`[data-slot="listbox-${slot}"]`)).not.toBeNull()
    }
    expect(screen.getByRole("option", { name: "A" })).toHaveAttribute("data-selected")
  })

  it("selects one item at a time", async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    render(<Fruits defaultValue="apple" onValueChange={onValueChange} />)
    await user.click(screen.getByRole("option", { name: "Cherry" }))
    expect(onValueChange).toHaveBeenLastCalledWith("cherry", expect.anything())
    expect(screen.getByRole("option", { name: "Cherry" })).toHaveAttribute("aria-selected", "true")
    expect(screen.getByRole("option", { name: "Apple" })).toHaveAttribute("aria-selected", "false")
  })

  it("toggles items independently when multiple", async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    render(<Fruits multiple defaultValue={["apple"]} onValueChange={onValueChange} />)
    await user.click(screen.getByRole("option", { name: "Cherry" }))
    expect(onValueChange).toHaveBeenLastCalledWith(["apple", "cherry"], expect.anything())
    await user.click(screen.getByRole("option", { name: "Apple" }))
    expect(onValueChange).toHaveBeenLastCalledWith(["cherry"], expect.anything())
  })

  it("replaces the selection on a plain click when opt-in", async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    render(<Fruits multiple="opt-in" defaultValue={["apple"]} onValueChange={onValueChange} />)
    await user.click(screen.getByRole("option", { name: "Cherry" }))
    expect(onValueChange).toHaveBeenLastCalledWith(["cherry"], expect.anything())
  })

  it("does not select a disabled item on click", async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    render(<Fruits onValueChange={onValueChange} />)
    const banana = screen.getByRole("option", { name: "Banana" })
    expect(banana).toHaveAttribute("data-disabled")
    await user.click(banana)
    expect(onValueChange).not.toHaveBeenCalled()
  })

  it("selects on focus with activateOnFocus", async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    render(<Fruits activateOnFocus defaultValue="apple" onValueChange={onValueChange} />)
    await user.click(screen.getByRole("option", { name: "Apple" }))
    await user.keyboard("{ArrowDown}")
    expect(onValueChange).toHaveBeenLastCalledWith(null, expect.anything())
    await user.keyboard("{ArrowDown}")
    expect(onValueChange).toHaveBeenLastCalledWith("cherry", expect.anything())
  })

  it("reports its orientation", () => {
    render(<Fruits orientation="horizontal" />)
    expect(screen.getByRole("listbox")).toHaveAttribute("data-orientation", "horizontal")
  })

  it("hides the check when showIndicator is false", () => {
    render(
      <Listbox defaultValue="a">
        <ListboxList aria-label="Letters">
          <ListboxItem value="a" showIndicator={false}>
            A
          </ListboxItem>
        </ListboxList>
      </Listbox>
    )
    expect(document.querySelector('[data-slot="listbox-item-indicator"]')).toBeNull()
  })

  it("selects the focused item with Space and Enter", async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    render(<Fruits onValueChange={onValueChange} />)
    screen.getByRole("option", { name: "Apple" }).focus()
    await user.keyboard(" ")
    expect(onValueChange).toHaveBeenLastCalledWith("apple", expect.anything())
    await user.keyboard("{End}{Enter}")
    expect(onValueChange).toHaveBeenLastCalledWith("cherry", expect.anything())
  })

  it("moves focus with Home and End", async () => {
    const user = userEvent.setup()
    render(<Fruits />)
    screen.getByRole("option", { name: "Apple" }).focus()
    await user.keyboard("{End}")
    expect(screen.getByRole("option", { name: "Cherry" })).toHaveFocus()
    await user.keyboard("{Home}")
    expect(screen.getByRole("option", { name: "Apple" })).toHaveFocus()
  })

  it("does not select a disabled item with Enter, though it takes focus", async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    render(<Fruits onValueChange={onValueChange} />)
    screen.getByRole("option", { name: "Apple" }).focus()
    await user.keyboard("{ArrowDown}")
    expect(screen.getByRole("option", { name: "Banana" })).toHaveFocus()
    await user.keyboard("{Enter}")
    expect(onValueChange).not.toHaveBeenCalled()
  })

  it("extends the selection with Shift and an arrow when multiple", async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    render(<Letters multiple onValueChange={onValueChange} />)
    await user.click(screen.getByRole("option", { name: "A" }))
    await user.keyboard("{Shift>}{ArrowDown}{/Shift}")
    expect(onValueChange).toHaveBeenLastCalledWith(["a", "b"], expect.anything())
  })

  it("selects every item with Ctrl+A when multiple", async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    render(<Letters multiple onValueChange={onValueChange} />)
    screen.getByRole("option", { name: "A" }).focus()
    await user.keyboard("{Control>}a{/Control}")
    expect(onValueChange).toHaveBeenLastCalledWith(["a", "b", "c"], expect.anything())
  })

  it("moves with the left and right arrows when horizontal", async () => {
    const user = userEvent.setup()
    render(<Letters orientation="horizontal" />)
    screen.getByRole("option", { name: "A" }).focus()
    await user.keyboard("{ArrowRight}")
    expect(screen.getByRole("option", { name: "B" })).toHaveFocus()
    await user.keyboard("{ArrowDown}")
    expect(screen.getByRole("option", { name: "B" })).toHaveFocus()
  })

  it("lays groups and separators along a horizontal list", () => {
    render(
      <Listbox orientation="horizontal">
        <ListboxList aria-label="Letters">
          <ListboxGroup>
            <ListboxItem value="a">A</ListboxItem>
          </ListboxGroup>
          <ListboxSeparator />
        </ListboxList>
      </Listbox>
    )
    expect(document.querySelector('[data-slot="listbox-group"]')).toHaveAttribute("data-orientation", "horizontal")
    const separator = document.querySelector('[data-slot="listbox-separator"]')!
    expect(separator).toHaveAttribute("data-orientation", "horizontal")
    expect(separator).toHaveAttribute("aria-hidden", "true")
    expect(separator).not.toHaveAttribute("role")
  })

  it("leaves dimming disabled items to the items, so a disabled root does not compound it", () => {
    render(<Fruits disabled />)
    expect(screen.getByRole("listbox").className).not.toMatch(/opacity/)
    expect(screen.getByRole("option", { name: "Apple" })).toHaveAttribute("data-disabled")
  })

  it("keeps a controlled value the parent does not apply", async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    render(<Fruits value="apple" onValueChange={onValueChange} />)
    await user.click(screen.getByRole("option", { name: "Cherry" }))
    expect(onValueChange).toHaveBeenCalledWith("cherry", expect.anything())
    expect(screen.getByRole("option", { name: "Apple" })).toHaveAttribute("aria-selected", "true")
    expect(screen.getByRole("option", { name: "Cherry" })).toHaveAttribute("aria-selected", "false")
  })

  it("keeps an uncontrolled selection when multiple is turned on and off", () => {
    const agent = createAgent()
    const view = (multiple: boolean) => (
      <AgentProvider agent={agent}>
        <Fruits defaultValue={multiple ? undefined : "apple"} multiple={multiple} />
      </AgentProvider>
    )
    const { rerender } = render(view(false))
    rerender(view(true))
    expect(screen.getByRole("option", { name: "Apple" })).toHaveAttribute("aria-selected", "true")
    expect(agent.snapshot().find((c) => c.label === "Fruit")).toMatchObject({ value: ["Apple"] })
    rerender(view(false))
    expect(screen.getByRole("option", { name: "Apple" })).toHaveAttribute("aria-selected", "true")
    expect(agent.snapshot().find((c) => c.label === "Fruit")).toMatchObject({ value: "Apple" })
  })

  it("reads a value of the wrong shape without breaking the snapshot", () => {
    const agent = createAgent()
    render(
      <AgentProvider agent={agent}>
        <Fruits multiple value={"apple" as unknown as string[]} />
      </AgentProvider>
    )
    expect(agent.snapshot().find((c) => c.label === "Fruit")).toMatchObject({ value: ["Apple"] })
  })

  it("names an item to the agent by its label prop when given", () => {
    const agent = createAgent()
    render(
      <AgentProvider agent={agent}>
        <Listbox>
          <ListboxList aria-label="Topics">
            <ListboxItem value="mentions" label="Mentions">
              Mentions <span>Instant</span>
            </ListboxItem>
          </ListboxList>
        </Listbox>
      </AgentProvider>
    )
    expect(agent.snapshot().find((c) => c.label === "Topics")).toMatchObject({ items: ["Mentions"] })
  })

  it("lets the agent replace a multiple selection, keeping selected disabled items", async () => {
    const agent = createAgent()
    const onValueChange = vi.fn()
    render(
      <AgentProvider agent={agent}>
        <Listbox multiple defaultValue={["apple", "banana"]} onValueChange={onValueChange}>
          <ListboxLabel>Fruit</ListboxLabel>
          <ListboxList>
            <ListboxItem value="apple">Apple</ListboxItem>
            <ListboxItem value="banana" disabled>
              Banana
            </ListboxItem>
            <ListboxItem value="cherry">Cherry</ListboxItem>
          </ListboxList>
        </Listbox>
      </AgentProvider>
    )
    expect(agent.snapshot().find((c) => c.label === "Fruit")).toMatchObject({
      component: "select",
      multiple: true,
      value: ["Apple", "Banana"],
      actions: ["select", "setValue"],
    })
    const result = await agent.act({ steps: [{ ref: "Fruit", action: "setValue", args: [["Cherry"]] }] })
    expect(result.ok).toBe(true)
    expect(onValueChange).toHaveBeenLastCalledWith(["banana", "cherry"], expect.anything())
  })

  it("adds to a multiple selection when the agent selects", async () => {
    const { act, onValueChange } = agentFruits({ multiple: true, defaultValue: ["apple"] })
    expect((await act("select", "Cherry")).ok).toBe(true)
    expect(onValueChange).toHaveBeenLastCalledWith(["apple", "cherry"], expect.anything())
  })

  it("does nothing when the agent selects the selected item", async () => {
    const { act, onValueChange } = agentFruits({ defaultValue: "apple" })
    expect((await act("select", "Apple")).ok).toBe(true)
    expect(onValueChange).not.toHaveBeenCalled()
  })

  it("lets the agent name a selected disabled item in setValue", async () => {
    const { act, onValueChange } = agentFruits({ multiple: true, defaultValue: ["banana"] })
    expect((await act("setValue", ["Banana", "Cherry"])).ok).toBe(true)
    expect(onValueChange).toHaveBeenLastCalledWith(["banana", "cherry"], expect.anything())
  })

  it("refuses an unselected disabled item in setValue", async () => {
    const { act, onValueChange } = agentFruits({ multiple: true, defaultValue: ["apple"] })
    const result = await act("setValue", ["Banana"])
    expect(result.ok).toBe(false)
    expect(result.error?.message).toMatch(/disabled/)
    expect(onValueChange).not.toHaveBeenCalled()
  })

  it("refuses a disabled item for the agent", async () => {
    const agent = createAgent()
    render(
      <AgentProvider agent={agent}>
        <Fruits />
      </AgentProvider>
    )
    const result = await agent.act({ steps: [{ ref: "Fruit", action: "select", args: ["Banana"] }] })
    expect(result.ok).toBe(false)
    expect(result.error?.message).toMatch(/disabled/)
  })
})

agentConformance({
  name: "Listbox",
  label: "Fruit",
  render: ({ onChange, disabled }) => <Fruits defaultValue="apple" disabled={disabled} onValueChange={onChange} />,
  entry: { component: "select", value: "Apple", items: ["Apple", "Banana", "Cherry"], actions: ["select"] },
  act: { action: "select", args: ["Cherry"], result: { value: "Cherry" } },
  invalid: { action: "select", args: ["Mango"], lists: ["Apple", "Banana", "Cherry"] },
  commits: 2,
  person: async (user) => {
    await user.click(screen.getByRole("option", { name: "Cherry" }))
  },
})
