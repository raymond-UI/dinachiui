import type { ComponentDoc } from "@/lib/component-pages/types";

export default {
  slug: "listbox",
  description: "An inline list to select one item or many from, by a person or an agent.",
  roles: ["pick-one", "pick-many"],
  usage: `import { Listbox, ListboxItem, ListboxLabel, ListboxList } from "@/components/ui/listbox"

export function Timezone() {
  return (
    <Listbox defaultValue="cet">
      <ListboxLabel>Timezone</ListboxLabel>
      <ListboxList>
        <ListboxItem value="utc">UTC</ListboxItem>
        <ListboxItem value="cet">Central European (CET)</ListboxItem>
        <ListboxItem value="jst">Japan (JST)</ListboxItem>
      </ListboxList>
    </Listbox>
  )
}`,
  anatomy: `<Listbox>
  <ListboxLabel />
  <ListboxList>
    <ListboxGroup>
      <ListboxGroupLabel />
      <ListboxItem>
        <ListboxItemIndicator />
      </ListboxItem>
    </ListboxGroup>
    <ListboxSeparator />
  </ListboxList>
</Listbox>`,

  examples: ["listbox-groups", "listbox-opt-in", "listbox-horizontal", "listbox-controlled"],

  parts: [
    {
      name: "Listbox",
      summary: "Holds the value and the selection mode. Renders no element.",
      props: [
        { name: "value", type: "Value | Value[] | null", description: "Controlled value. An array when `multiple` is set." },
        { name: "defaultValue", type: "Value | Value[] | null", description: "Starting value when uncontrolled." },
        { name: "onValueChange", type: "(value, details) => void", description: "Runs for people and agents. details.cancel() refuses the change.", agent: true },
        { name: "multiple", type: 'boolean | "opt-in"', default: "false", description: "`true` toggles each item. `\"opt-in\"` replaces on a plain click or Space; Shift selects a range and Ctrl or Cmd toggles one. Agents also get setValue.", agent: true },
        { name: "orientation", type: '"vertical" | "horizontal"', default: '"vertical"', description: "Which arrow keys move focus. Horizontal also lays the items in a row." },
        { name: "activateOnFocus", type: "boolean", default: "false", description: "Selects the item focus moves to, as a radio group does." },
        { name: "disabled", type: "boolean", default: "false", description: "Blocks people and agents.", agent: true },
        { name: "onItemHighlighted", type: "(value, details) => void", description: "Runs when the highlighted item changes." },
      ],
    },
    {
      name: "ListboxLabel",
      summary: "Names the list. Wired to it with aria-labelledby.",
      props: [],
    },
    {
      name: "ListboxList",
      summary: "The bordered list that holds the items and takes the arrow keys.",
      props: [
        { name: "aria-label", type: "string", description: "Names the list when there is no ListboxLabel. The agent finds it by this name.", agent: true },
      ],
    },
    {
      name: "ListboxItem",
      summary: "One selectable item.",
      props: [
        { name: "value", type: "Value", description: "Identifies the item. Keep it stable across renders." },
        { name: "showIndicator", type: "boolean", default: "true", description: "Renders a check at the start while selected. Selected items are also tinted, so the state shows without it." },
        { name: "label", type: "string", description: "Text matched by typeahead, and the name the agent uses. Defaults to the item's text.", agent: true },
        { name: "disabled", type: "boolean", default: "false", description: "Blocks this item, for agents too.", agent: true },
      ],
    },
    {
      name: "ListboxItemIndicator",
      summary: "Shows its children while the item is selected. Defaults to a check.",
      props: [
        { name: "keepMounted", type: "boolean", default: "false", description: "Keeps the element in the DOM while unselected." },
      ],
    },
    {
      name: "ListboxGroup",
      summary: "Groups related items under a label.",
      props: [],
    },
    {
      name: "ListboxGroupLabel",
      summary: "Names its group.",
      props: [],
    },
    {
      name: "ListboxSeparator",
      summary: "A line between groups.",
      props: [],
    },
  ],

  notes: [
    {
      title: "Styling selection",
      body: "Items carry `data-selected`, `data-highlighted` and `data-disabled`; the list carries `data-orientation` and `data-disabled`. Selected items take `bg-accent`; override it through `className`, for example `data-[selected]:bg-primary`. Keyboard focus shows as an inset ring.",
    },
    {
      title: "Disabled items",
      body: "Disabled items stay focusable so they can be read. With `activateOnFocus`, moving onto one clears the selection.",
    },
    {
      title: "Building on it",
      body: "Every part takes `className` and Base UI's `render` prop, so a card picker or a two-pane list can reuse the root, list and items and replace only the look.",
    },
    {
      title: "Horizontal",
      body: "With `orientation=\"horizontal\"`, the list is one row that scrolls sideways when it runs out of room, groups lay their items in that row and `ListboxSeparator` becomes a vertical line.",
    },
    {
      title: "Preview API",
      body: "Built on Base UI's listbox, which Base UI still marks as a preview (`ListboxPreview` from `@base-ui/react/listbox`). Its API may change in a minor Base UI release.",
    },
  ],

  agent: {
    kind: "select",
    reads: [
      { field: "label", means: "The ListboxLabel text, or the list's aria-label." },
      { field: "value", means: "The selected item's label, or a list of labels when multiple." },
      { field: "items", means: "Every item's label." },
      { field: "multiple", means: "Present when several items can be selected." },
      { field: "disabled", means: "True when the whole listbox is blocked." },
    ],
    actions: [
      { call: 'select("Replies")', does: "Picks by label, then by value. Replaces in single mode, adds in multiple. A miss lists the items." },
      { call: 'setValue(["Mentions", "Weekly digest"])', does: "Replaces the selection, keeping selected disabled items. Only when multiple." },
    ],
    refusal:
      "An agent's change runs through onValueChange. isAgentChange(details) is true for it, and details.cancel() refuses it; the agent is told the app refused. A disabled item and a disabled listbox refuse on their own.",
    example: `await agent.act({
  steps: [{ ref: "Notify me about", action: "select", args: ["Replies"] }],
})`,
  },

  keyboard: [
    { keys: ["↑", "↓"], does: "Moves focus between items, or ← → when horizontal" },
    { keys: ["Home", "End"], does: "Moves focus to the first or last item" },
    { keys: ["Space", "Enter"], does: "Selects the focused item. Toggles it when `multiple`; replaces the selection when opt-in" },
    { keys: ["Shift", "↓"], does: "Extends the selection from the anchor when multiple" },
    { keys: ["Ctrl", "Shift", "Home"], does: "Selects from the focused item to the first, or to the last with End. Cmd on macOS" },
    { keys: ["Ctrl", "A"], does: "Selects every item when multiple. Cmd+A on macOS" },
    { keys: ["Ctrl", "↓"], does: "Moves focus without changing the selection, when opt-in or `activateOnFocus`. Option+arrow on macOS" },
    { keys: ["Option", "Space"], does: "Toggles the focused item when multiple, on macOS" },
    { keys: ["A", "Z"], range: true, does: "Moves focus to the next item starting with that text" },
    { keys: ["Tab"], does: "Moves focus into and out of the list as one stop" },
  ],

  accessibility: [
    "The list has role listbox, with aria-multiselectable when multiple; each item is an option with aria-selected.",
    "Name the list with ListboxLabel or aria-label. The agent finds it by that name.",
    "Groups have role group, named by their ListboxGroupLabel.",
    "The check indicator is aria-hidden, so an item's name is its text.",
    "ListboxSeparator is aria-hidden, since a listbox may hold only options and groups.",
  ],
} satisfies ComponentDoc;
