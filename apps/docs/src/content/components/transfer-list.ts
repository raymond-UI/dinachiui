import type { ComponentDoc } from "@/lib/component-pages/types";

export default {
  slug: "transfer-list",
  description: "Two lists side by side, with buttons that move selected items between them, by a person or an agent.",
  roles: ["pick-many"],
  usage: `import {
  TransferList,
  TransferListColumn,
  TransferListCount,
  TransferListHeader,
  TransferListLabel,
  TransferListList,
  TransferListMoves,
} from "@/components/ui/transfer-list"

const permissions = [
  { value: "view-projects", label: "View projects" },
  { value: "edit-components", label: "Edit components" },
  { value: "publish-themes", label: "Publish themes" },
  { value: "view-billing", label: "View billing", disabled: true },
]

export function Permissions() {
  return (
    <TransferList items={permissions} defaultValue={["view-projects"]}>
      <TransferListColumn side="source">
        <TransferListHeader>
          <TransferListLabel>Available permissions</TransferListLabel>
          <TransferListCount />
        </TransferListHeader>
        <TransferListList empty="Everything is granted" />
      </TransferListColumn>
      <TransferListMoves />
      <TransferListColumn side="target">
        <TransferListHeader>
          <TransferListLabel>Granted to Design team</TransferListLabel>
          <TransferListCount />
        </TransferListHeader>
        <TransferListList empty="Nothing granted yet" />
      </TransferListColumn>
    </TransferList>
  )
}`,
  anatomy: `<TransferList>
  <TransferListColumn side="source">
    <TransferListHeader>
      <TransferListLabel />
      <TransferListCount />
    </TransferListHeader>
    <TransferListList />
  </TransferListColumn>
  <TransferListMoves>
    <TransferListMove />
  </TransferListMoves>
  <TransferListColumn side="target" />
</TransferList>`,

  examples: ["transfer-list-permissions", "transfer-list-custom", "transfer-list-controlled"],

  parts: [
    {
      name: "TransferList",
      summary: "Holds the value, the items and the selection on each side.",
      props: [
        { name: "items", type: "{ value: string; label: string; disabled?: boolean }[]", description: "Every item. Both lists keep this order." },
        { name: "value", type: "string[]", description: "Controlled values of the items in the target list." },
        { name: "defaultValue", type: "string[]", default: "[]", description: "Starting target values when uncontrolled." },
        { name: "onValueChange", type: "(value, details) => void", description: "Runs before a move, for people and agents. details.reason is move, move-all or imperative-action; details.cancel() refuses it.", agent: true },
        { name: "disabled", type: "boolean", default: "false", description: "Blocks both lists and every button, for agents too.", agent: true },
      ],
    },
    {
      name: "TransferListColumn",
      summary: "One side, holding its header and list. Carries data-side.",
      props: [
        { name: "side", type: '"source" | "target"', description: "Which side this column shows. The value is what the target holds." },
      ],
    },
    {
      name: "TransferListHeader",
      summary: "The row above a list, for its label and count.",
      props: [],
    },
    {
      name: "TransferListLabel",
      summary: "Names its column's list, and the move buttons pointing at it. The target's label names the agent control.",
      props: [],
    },
    {
      name: "TransferListCount",
      summary: "How many items are on its side.",
      props: [
        { name: "children", type: "ReactNode | (count: number) => ReactNode", description: "Replaces the number, or formats it." },
      ],
    },
    {
      name: "TransferListList",
      summary: "The list of items on its side, built on Listbox.",
      props: [
        { name: "renderItem", type: "(item) => ReactNode", description: "Content for each row, after the check box. Defaults to the label. On long lists keep it stable, defined outside render or in useCallback, so rows skip renders." },
        { name: "empty", type: "ReactNode", description: "Shown over the list while it is empty, and wired to it with aria-describedby." },
        { name: "aria-label", type: "string", description: "Names the list instead of the column's label." },
      ],
    },
    {
      name: "TransferListMoves",
      summary: "The column of move buttons. Defaults to move selected and move all, each way.",
      props: [],
    },
    {
      name: "TransferListMove",
      summary: "One move button. Disabled while there is nothing it can move.",
      props: [
        { name: "to", type: '"source" | "target"', description: "The side it moves items to." },
        { name: "all", type: "boolean", default: "false", description: "Moves every enabled item instead of the selection." },
        { name: "children", type: "ReactNode", description: "Replaces the arrow and the default name." },
        { name: "aria-label", type: "string", description: "Replaces the default name, \"Move selected to\" or \"Move all to\" followed by the label it points at." },
      ],
    },
  ],

  notes: [
    {
      title: "Selection",
      body: "Each list is a multiple Listbox: a click anywhere on a row toggles it, as the check box shows, and Shift + click selects a range. Moved items arrive deselected, so the next move starts clean.",
    },
    {
      title: "Disabled items",
      body: "A disabled item cannot be selected or moved, so it stays on its side through move all and through an agent's setValue. Use it for permissions a role always has, or never may have.",
    },
    {
      title: "Focus",
      body: "Move buttons stay focusable while disabled, so focus stays on the button after a move. Moving the last item out of a list with Enter or a double-click hands focus to the item in the other list.",
    },
    {
      title: "Small screens",
      body: "Below the sm breakpoint the columns stack, and the move buttons sit in a row between them with their arrows turned to point up and down.",
    },
    {
      title: "Styling",
      body: "Columns carry `data-side`; move buttons carry `data-to`, `data-all` and `data-disabled`; items carry Listbox's `data-selected`, `data-highlighted` and `data-disabled`. Set the list height through `className` on TransferListList.",
    },
  ],

  agent: {
    kind: "select",
    reads: [
      { field: "label", means: "The target column's TransferListLabel text." },
      { field: "value", means: "The labels of the items in the target list." },
      { field: "items", means: "Every item's label. Those not in value are in the source list." },
      { field: "multiple", means: "Always present." },
      { field: "hint", means: "Names both columns." },
      { field: "disabled", means: "True when the whole transfer list is blocked." },
    ],
    actions: [
      { call: 'select("Publish themes")', does: "Moves one item into the target, by label then value. A miss lists the items." },
      { call: 'setValue(["View projects", "Publish themes"])', does: "Sets the whole target, moving items both ways." },
    ],
    refusal:
      "An agent's move runs through onValueChange. isAgentChange(details) is true for it, and details.cancel() refuses it; the agent is told the app refused. Naming a disabled item, or leaving out a disabled item already in the target, fails, as does any action while disabled.",
    example: `await agent.act({
  steps: [{ ref: "Granted to Design team", action: "setValue", args: [["View projects", "Publish themes"]] }],
})`,
  },

  keyboard: [
    { keys: ["↑", "↓"], does: "Moves focus between items in a list" },
    { keys: ["Space"], does: "Selects the focused item, replacing the selection" },
    { keys: ["Shift", "↓"], does: "Extends the selection" },
    { keys: ["Ctrl", "A"], does: "Selects every item in the list. Cmd+A on macOS" },
    { keys: ["Enter"], does: "Moves the selection to the other list, or the focused item when nothing is selected" },
    { keys: ["Tab"], does: "Moves between the two lists and the move buttons" },
  ],

  accessibility: [
    "The root is a group named by both column labels, unless given aria-label or aria-labelledby. Each list is a multiselectable listbox named by its column's label.",
    "Move buttons are named after the column they point at, such as \"Move selected to Granted to Design team\". Pass aria-label or children to change it.",
    "Disabled move buttons keep focus and announce as disabled with aria-disabled.",
    "The empty message describes its list through aria-describedby.",
    "The check boxes are aria-hidden; the selected state comes from aria-selected.",
  ],
} satisfies ComponentDoc;
