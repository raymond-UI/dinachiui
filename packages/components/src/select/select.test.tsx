import React from "react"
import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, it, expect, vi } from "vitest"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectHighlight,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "./select"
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

  const shown = () => screen.queryAllByRole("option").map((o) => o.textContent)

  it("takes a custom filter", async () => {
    const onQueryChange = vi.fn()
    render(<Fruits filter={(text, query) => text.startsWith(query.toUpperCase())} onQueryChange={onQueryChange} />)
    await openAndType("b")
    expect(shown()).toEqual(["Banana"])
    expect(onQueryChange).toHaveBeenLastCalledWith("b", expect.anything())
  })

  it("follows a controlled query", async () => {
    function Controlled() {
      const [query, setQuery] = React.useState("ch")
      return (
        <>
          <button onClick={() => setQuery("ban")}>Set</button>
          <output data-testid="query">{query}</output>
          <Fruits query={query} onQueryChange={setQuery} />
        </>
      )
    }
    render(<Controlled />)
    const user = await openAndType("")
    expect(screen.getByRole("searchbox")).toHaveValue("ch")
    expect(shown()).toEqual(["Cherry"])
    await user.keyboard("{Backspace}{Backspace}a")
    expect(screen.getByTestId("query")).toHaveTextContent(/^a$/)
    expect(shown()).toEqual(["Apple", "Banana"])
  })

  it("keeps a query the parent does not take", async () => {
    render(<Fruits query="ch" onQueryChange={() => {}} />)
    const user = await openAndType("x")
    expect(screen.getByRole("searchbox")).toHaveValue("ch")
    await user.keyboard("{Backspace}")
    expect(shown()).toEqual(["Cherry"])
  })

  it("starts from defaultQuery", async () => {
    render(<Fruits defaultQuery="err" />)
    await openAndType("")
    expect(shown()).toEqual(["Cherry"])
  })

  it("clears the query each time it reopens", async () => {
    render(<Fruits />)
    const user = await openAndType("ban")
    await user.keyboard("{Escape}")
    await waitFor(() => expect(screen.queryByRole("searchbox")).toBeNull())
    await openAndType("")
    expect(screen.getByRole("searchbox")).toHaveValue("")
    expect(shown()).toHaveLength(3)
  })

  it("closes on Escape and returns focus to the trigger", async () => {
    render(<Fruits />)
    const user = await openAndType("ch")
    await user.keyboard("{Escape}")
    await waitFor(() => expect(screen.queryByRole("searchbox")).toBeNull())
    expect(screen.getByRole("combobox")).toHaveFocus()
    expect(screen.getByRole("combobox")).toHaveTextContent("apple")
  })

  it("waits for a pick when autoHighlight is off", async () => {
    const onValueChange = vi.fn()
    render(<Fruits autoHighlight={false} onValueChange={onValueChange} />)
    const user = await openAndType("che")
    await user.keyboard("{Enter}")
    expect(onValueChange).not.toHaveBeenCalled()
    await user.keyboard("{ArrowDown}{Enter}")
    expect(onValueChange).toHaveBeenCalledWith("cherry", expect.anything())
  })

  it("hides a group with no matches", async () => {
    render(
      <Select filter>
        <SelectTrigger aria-label="Food">
          <SelectValue placeholder="Pick" />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectLabel>Fruit</SelectLabel>
            <SelectItem value="apple">Apple</SelectItem>
          </SelectGroup>
          <SelectGroup>
            <SelectLabel>Vegetable</SelectLabel>
            <SelectItem value="leek">Leek</SelectItem>
          </SelectGroup>
        </SelectContent>
      </Select>
    )
    await openAndType("lee")
    expect(screen.getByText("Fruit").closest('[role="group"]')).not.toBeVisible()
    expect(screen.getByText("Vegetable").closest('[role="group"]')).toBeVisible()
  })

  it("marks a match that differs in accents and case", async () => {
    render(
      <Select filter>
        <SelectTrigger aria-label="Language">
          <SelectValue placeholder="Pick" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="yo" label="Yorùbá">
            <SelectHighlight text="Yorùbá" />
          </SelectItem>
        </SelectContent>
      </Select>
    )
    await openAndType("ruba")
    expect(screen.getByRole("option").querySelector("mark")).toHaveTextContent(/^rùbá$/)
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

  it("names at most 50 choices when an agent asks for one that does not exist", async () => {
    const agent = createAgent()
    const many = Array.from({ length: 60 }, (_, i) => `Item ${i + 1}`)
    render(
      <AgentProvider agent={agent}>
        <Select filter>
          <SelectTrigger aria-label="Many">
            <SelectValue placeholder="Pick" />
          </SelectTrigger>
          <SelectContent>
            {many.map((m) => (
              <SelectItem key={m} value={m}>
                {m}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </AgentProvider>
    )
    const result = await agent.act({ steps: [{ ref: "Many", action: "select", args: ["Mars"] }] })
    const error = JSON.stringify(result)
    expect(error).toContain("Item 50 and 10 more.")
    expect(error).not.toContain("Item 51")
  })
})
