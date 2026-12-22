import React from "react"
import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, it, expect, vi } from "vitest"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select"
import { agentConformance } from "../test/agent-conformance"
import { AgentProvider, createAgent } from "../agent"

describe("Select", () => {
  it("renders correctly", () => {
    render(
      <Select>
        <SelectTrigger>
          <SelectValue>{(value) => value ?? "Select an option"}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="test">Test</SelectItem>
        </SelectContent>
      </Select>
    )
    expect(screen.getByRole("combobox")).toBeInTheDocument()
  })

  it("opens and closes the select content", async () => {
    render(
      <Select>
        <SelectTrigger>
          <SelectValue>{(value) => value ?? "Select an option"}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="test">Test</SelectItem>
        </SelectContent>
      </Select>
    )

    const trigger = screen.getByRole("combobox")
    await userEvent.click(trigger)
    expect(screen.getByText("Test")).toBeInTheDocument()

    await userEvent.click(trigger)
    expect(screen.getByRole("listbox", { hidden: true })).toBeInTheDocument()
  })

  it("selects an item", async () => {
    const handleChange = vi.fn()
    render(
      <Select onValueChange={handleChange}>
        <SelectTrigger>
          <SelectValue>{(value) => value ?? "Select an option"}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="apple">Apple</SelectItem>
          <SelectItem value="banana">Banana</SelectItem>
        </SelectContent>
      </Select>
    )

    const trigger = screen.getByRole("combobox")
    await userEvent.click(trigger)
    await screen.findByRole("listbox") // Wait for the listbox to be visible

    const appleItem = screen.getByRole("option", { name: "Apple" })
    await userEvent.click(appleItem)

    expect(handleChange).toHaveBeenCalledWith("apple", expect.anything())
    expect(screen.getByRole("combobox")).toHaveTextContent("apple")
    expect(appleItem).toHaveAttribute("data-selected", "")
  })

  it("forwards ref correctly to trigger", () => {
    const ref = React.createRef<HTMLButtonElement>()
    render(
      <Select>
        <SelectTrigger ref={ref}>
          <SelectValue>{(value) => value ?? "Select an option"}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="test">Test</SelectItem>
        </SelectContent>
      </Select>
    )
    expect(ref.current).toBeInstanceOf(HTMLButtonElement)
  })

  it("handles custom className on trigger", () => {
    render(
      <Select>
        <SelectTrigger className="custom-trigger-class">
          <SelectValue>{(value) => value ?? "Select an option"}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="test">Test</SelectItem>
        </SelectContent>
      </Select>
    )
    expect(screen.getByRole("combobox")).toHaveClass("custom-trigger-class")
  })
})

agentConformance({
  name: "Select",
  label: "Region",
  render: ({ onChange, disabled }) => (
    <Select defaultValue="eu" disabled={disabled} onValueChange={onChange}>
      <SelectTrigger aria-label="Region">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="us">United States</SelectItem>
        <SelectItem value="eu">Europe</SelectItem>
      </SelectContent>
    </Select>
  ),
  entry: { component: "select", value: "Europe", items: ["United States", "Europe"], actions: ["select", "open"] },
  act: { action: "select", args: ["United States"], result: { value: "United States" } },
  invalid: { action: "select", args: ["Mars"], lists: ["United States", "Europe"] },
  commits: 3,
  person: async (user) => {
    await user.click(screen.getByRole("combobox"))
    await user.click(await screen.findByRole("option", { name: "United States" }))
  },
})

describe("Select filtering", () => {
  const fruits = ["Apple", "Banana", "Cherry"]
  function Fruits(props: Partial<React.ComponentProps<typeof Select>>) {
    return (
      <Select filter defaultValue="apple" {...props}>
        <SelectTrigger aria-label="Fruit">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {fruits.map((f) => (
            <SelectItem key={f} value={f.toLowerCase()}>
              {f}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    )
  }

  async function openAndType(text: string) {
    const user = userEvent.setup()
    await user.click(screen.getByRole("combobox"))
    await waitFor(() => expect(screen.getByRole("searchbox")).toHaveFocus())
    if (text) await user.keyboard(text)
    return user
  }

  it("narrows the items to the query and marks the match", async () => {
    render(<Fruits />)
    await openAndType("an")
    expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual(["Banana"])
    expect(screen.getByRole("option").querySelector("mark")).toHaveTextContent("an")
  })

  it("shows the clear button only while there is a query", async () => {
    render(<Fruits />)
    const user = await openAndType("")
    expect(document.querySelector('[data-slot="select-clear"]')).toBeNull()
    await user.keyboard("ch")
    const clear = document.querySelector('[data-slot="select-clear"]') as HTMLElement
    expect(clear).not.toBeNull()
    await user.click(clear)
    expect(screen.getByRole("searchbox")).toHaveValue("")
    expect(screen.getAllByRole("option")).toHaveLength(3)
  })

  it("says so when nothing matches", async () => {
    render(<Fruits />)
    await openAndType("zzz")
    expect(screen.queryAllByRole("option")).toHaveLength(0)
    expect(screen.getByRole("status")).toHaveTextContent("No results")
  })

  it("picks the first match with Enter", async () => {
    const onValueChange = vi.fn()
    render(<Fruits onValueChange={onValueChange} />)
    const user = await openAndType("che")
    await user.keyboard("{Enter}")
    expect(onValueChange).toHaveBeenCalledWith("cherry", expect.anything())
  })

  it("takes a custom filter and a controlled query", async () => {
    const onQueryChange = vi.fn()
    render(<Fruits filter={(text, query) => text.startsWith(query.toUpperCase())} onQueryChange={onQueryChange} />)
    await openAndType("b")
    expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual(["Banana"])
    expect(onQueryChange).toHaveBeenLastCalledWith("b", expect.anything())
  })

  it("lists every choice to an agent while the list is filtered", async () => {
    const agent = createAgent()
    render(
      <AgentProvider agent={agent}>
        <Fruits />
      </AgentProvider>
    )
    await openAndType("an")
    const entries = agent.snapshot().filter((c) => c.label === "Fruit")
    expect(entries).toHaveLength(1)
    expect(entries[0]).toMatchObject({ component: "select", items: fruits, value: "Apple" })
    const result = await agent.act({ steps: [{ ref: "Fruit", action: "select", args: ["Cherry"] }] })
    expect(result).toMatchObject({ ok: true, steps: [{ value: "Cherry" }] })
  })
})
