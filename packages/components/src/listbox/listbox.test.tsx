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

  it("skips disabled items and does not select them", async () => {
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
