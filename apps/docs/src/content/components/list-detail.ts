import type { ComponentDoc } from "@/lib/component-pages/types";

export default {
  slug: "list-detail",
  description: "A list beside a pane that shows the selected item, following the keyboard as it moves.",
  usage: `import {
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
} from "@/components/ui/list-detail"

export function Inbox({ threads }) {
  return (
    <ListDetail defaultValue={threads[0].id}>
      <ListDetailList aria-label="Inbox">
        {threads.map((t) => (
          <ListDetailItem key={t.id} value={t.id}>
            <ListDetailItemTitle>{t.from}</ListDetailItemTitle>
            <ListDetailItemMeta>{t.time}</ListDetailItemMeta>
            <ListDetailItemPreview>{t.subject}</ListDetailItemPreview>
          </ListDetailItem>
        ))}
      </ListDetailList>
      <ListDetailPanel>
        <ListDetailBack />
        {threads.map((t) => (
          <ListDetailContent key={t.id} value={t.id}>
            <h3>{t.subject}</h3>
            <p>{t.body}</p>
          </ListDetailContent>
        ))}
        <ListDetailEmpty>Select a message to read it.</ListDetailEmpty>
      </ListDetailPanel>
    </ListDetail>
  )
}`,
  anatomy: `<ListDetail>
  <ListDetailList>
    <ListDetailItem>
      <ListDetailItemTitle />
      <ListDetailItemMeta />
      <ListDetailItemPreview />
    </ListDetailItem>
  </ListDetailList>
  <ListDetailPanel>
    <ListDetailBack />
    <ListDetailContent />
    <ListDetailEmpty />
  </ListDetailPanel>
</ListDetail>`,

  examples: ["list-detail-inbox", "list-detail-open-on-enter", "list-detail-controlled"],

  parts: [
    {
      name: "ListDetail",
      summary: "The bordered two-pane frame. Holds the value and carries `data-view`.",
      props: [
        { name: "value", type: "string | null", description: "Controlled value: the open item." },
        { name: "defaultValue", type: "string | null", default: "null", description: "Starting value when uncontrolled. `null` starts on the empty state." },
        { name: "onValueChange", type: "(value, details) => void", description: "Runs for people and agents. details.cancel() refuses the change.", agent: true },
        { name: "activateOnFocus", type: "boolean", default: "true", description: "Opens the item focus moves to, so the pane follows the arrows, Home, End and typeahead. Turn off when opening an item is costly; Enter or a click opens it then." },
        { name: "disabled", type: "boolean", default: "false", description: "Blocks people and agents.", agent: true },
      ],
    },
    {
      name: "ListDetailList",
      summary: "The listbox in the first pane. Scrolls on its own.",
      props: [
        { name: "aria-label", type: "string", description: "Names the list. The agent finds it by this name.", agent: true },
      ],
    },
    {
      name: "ListDetailItem",
      summary: "One item, laid out as title and meta over a preview line.",
      props: [
        { name: "value", type: "string", description: "Identifies the item and the ListDetailContent it opens." },
        { name: "label", type: "string", description: "Text typeahead matches. Defaults to the item's text, which starts with its title." },
        { name: "disabled", type: "boolean", default: "false", description: "Blocks this item, for agents too.", agent: true },
      ],
    },
    {
      name: "ListDetailItemTitle",
      summary: "The item's name. It names the item for screen readers and agents, and names the detail pane while the item is open.",
      props: [],
    },
    {
      name: "ListDetailItemPreview",
      summary: "One line of content, cut with an ellipsis. Read as the item's description.",
      props: [],
    },
    {
      name: "ListDetailItemMeta",
      summary: "A time, a count or an unread mark beside the title. Read after the preview.",
      props: [],
    },
    {
      name: "ListDetailPanel",
      summary: "The second pane and the scroll container for the detail.",
      props: [],
    },
    {
      name: "ListDetailContent",
      summary: "One item's full content, rendered only while that item is selected.",
      props: [
        { name: "value", type: "string", description: "The item it belongs to." },
      ],
    },
    {
      name: "ListDetailEmpty",
      summary: "Shows in the pane while nothing is selected.",
      props: [],
    },
    {
      name: "ListDetailBack",
      summary: "Returns to the list on narrow screens. Hidden from `md` up. Defaults to a chevron and Back.",
      props: [],
    },
  ],

  notes: [
    {
      title: "Narrow screens",
      body: "Below `md` the panes take turns. Pressing an item with a tap, a click, Enter or Space opens its detail and moves focus to it; ListDetailBack returns to the list with focus on that item. Arrow keys still move through the list without leaving it. The root, list and panel carry `data-view=\"list\"` or `\"detail\"` for styling.",
    },
    {
      title: "Not a live region",
      body: "The pane is not `aria-live`. Each arrow press already announces the item's title, preview and meta, so a live pane would read a whole message on every key and talk over the list. The open content is the next Tab stop, named by the item's title.",
    },
    {
      title: "Unread marks",
      body: "Put an unread mark in ListDetailItemMeta with screen reader text, as the Inbox example does. Keeping it out of the title keeps the item's name, and the agent's label for it, the same once it is read.",
    },
    {
      title: "Disabled items",
      body: "Disabled items stay focusable so they can be read. With `activateOnFocus`, moving onto one clears the selection and the empty state shows.",
    },
    {
      title: "Height",
      body: "The frame is `h-96` by default so each pane scrolls on its own. Set a height through `className`.",
    },
    {
      title: "Detail List",
      body: "A different component: Detail List shows labelled values in a `dl`. List Detail is the two-pane list.",
    },
  ],

  agent: {
    kind: "select",
    reads: [
      { field: "label", means: "The list's aria-label." },
      { field: "value", means: "The open item's title, or empty when nothing is open." },
      { field: "items", means: "Every item's title." },
      { field: "disabled", means: "True when the whole component is blocked." },
    ],
    actions: [
      { call: 'select("Marco Bellini")', does: "Opens an item by title, then by value. A miss lists the items. On a narrow screen the detail shows, without taking focus." },
    ],
    refusal:
      "An agent's change runs through onValueChange. isAgentChange(details) is true for it, and details.cancel() refuses it; the agent is told the app refused. Disabled items and a disabled root refuse on their own. The open content is also listed, as a `region` named by the item's title with its text as the value, and controls inside it report that title as `in`.",
    example: `await agent.act({
  steps: [{ ref: "Inbox", action: "select", args: ["Marco Bellini"] }],
})`,
  },

  keyboard: [
    { keys: ["↑", "↓"], does: "Moves to the previous or next item and opens it" },
    { keys: ["Home", "End"], does: "Moves to the first or last item and opens it" },
    { keys: ["A", "Z"], range: true, does: "Moves to the next item starting with that text and opens it" },
    { keys: ["Enter", "Space"], does: "Opens the focused item, and on narrow screens shows its detail" },
    { keys: ["Ctrl", "↓"], does: "Moves focus without opening. Option+arrow on macOS" },
    { keys: ["Tab"], does: "Moves from the list to the open content" },
  ],

  accessibility: [
    "The list has role listbox; each item is an option with aria-selected, named by its title and described by its preview and meta.",
    "The open content is a region named by the selected item's title, and a Tab stop so a long detail can be scrolled from the keyboard.",
    "The pane is not a live region; the list's own announcements say what opened.",
    "On narrow screens focus moves to the content when a press opens it, and back to the item from ListDetailBack.",
  ],
} satisfies ComponentDoc;
