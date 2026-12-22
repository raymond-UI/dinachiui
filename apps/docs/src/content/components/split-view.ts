import type { ComponentDoc } from "@/lib/component-pages/types";

export default {
  slug: "split-view",
  description: "A list beside a pane that shows the selected item, following the keyboard as it moves.",
  roles: ["pick-one", "layout"],
  usage: `import {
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
} from "@/components/ui/split-view"

export function Inbox({ threads }) {
  return (
    <SplitView defaultValue={threads[0].id}>
      <SplitViewList aria-label="Inbox">
        {threads.map((t) => (
          <SplitViewItem key={t.id} value={t.id}>
            <SplitViewItemTitle>{t.from}</SplitViewItemTitle>
            <SplitViewItemMeta>{t.time}</SplitViewItemMeta>
            <SplitViewItemPreview>{t.subject}</SplitViewItemPreview>
          </SplitViewItem>
        ))}
      </SplitViewList>
      <SplitViewPanel>
        <SplitViewBack />
        {threads.map((t) => (
          <SplitViewContent key={t.id} value={t.id}>
            <h3>{t.subject}</h3>
            <p>{t.body}</p>
          </SplitViewContent>
        ))}
        <SplitViewEmpty>Select a message to read it.</SplitViewEmpty>
      </SplitViewPanel>
    </SplitView>
  )
}`,
  anatomy: `<SplitView>
  <SplitViewList>
    <SplitViewItem>
      <SplitViewItemTitle />
      <SplitViewItemMeta />
      <SplitViewItemPreview />
    </SplitViewItem>
  </SplitViewList>
  <SplitViewPanel>
    <SplitViewBack />
    <SplitViewContent />
    <SplitViewEmpty />
  </SplitViewPanel>
</SplitView>`,

  examples: ["split-view-inbox", "split-view-open-on-enter", "split-view-controlled"],

  parts: [
    {
      name: "SplitView",
      summary: "The bordered two-pane frame. Holds the value. Its `data-view`, `\"list\"` or `\"detail\"`, says which pane shows below `md`.",
      props: [
        { name: "value", type: "string | null", description: "Controlled value: the open item." },
        { name: "defaultValue", type: "string | null", default: "null", description: "Starting value when uncontrolled. `null` starts on the empty state." },
        { name: "onValueChange", type: "(value, details) => void", description: "Runs for people and agents. details.cancel() refuses the change.", agent: true },
        { name: "activateOnFocus", type: "boolean", default: "true", description: "Opens the item focus moves to, so the pane follows the arrows, Home, End and typeahead. Turn off when opening an item is costly; Enter or a click opens it then." },
        { name: "disabled", type: "boolean", default: "false", description: "Blocks people and agents.", agent: true },
      ],
    },
    {
      name: "SplitViewList",
      summary: "The listbox in the first pane. Scrolls on its own.",
      props: [
        { name: "aria-label", type: "string", description: "Names the list. The agent finds it by this name.", agent: true },
      ],
    },
    {
      name: "SplitViewItem",
      summary: "One item, laid out as title and meta over a preview line.",
      props: [
        { name: "value", type: "string", description: "Identifies the item and the SplitViewContent it opens." },
        { name: "label", type: "string", description: "Text typeahead matches. Defaults to the item's text, which starts with its title. The title still names the item, for agents too." },
        { name: "disabled", type: "boolean", default: "false", description: "Blocks this item, for agents too.", agent: true },
      ],
    },
    {
      name: "SplitViewItemTitle",
      summary: "The item's name. It names the item for screen readers and agents, and names the detail pane while the item is open.",
      props: [],
    },
    {
      name: "SplitViewItemPreview",
      summary: "One line of content, cut with an ellipsis. Read as the item's description.",
      props: [],
    },
    {
      name: "SplitViewItemMeta",
      summary: "A time, a count or an unread mark beside the title. Read after the preview.",
      props: [],
    },
    {
      name: "SplitViewPanel",
      summary: "The second pane and the scroll container for the detail.",
      props: [],
    },
    {
      name: "SplitViewContent",
      summary: "One item's full content, rendered only while that item is selected.",
      props: [
        { name: "value", type: "string", description: "The item it belongs to." },
      ],
    },
    {
      name: "SplitViewEmpty",
      summary: "Shows in the pane while nothing is selected.",
      props: [],
    },
    {
      name: "SplitViewBack",
      summary: "Returns to the list on narrow screens. Hidden from `md` up. Defaults to a chevron and Back.",
      props: [],
    },
  ],

  notes: [
    {
      title: "Narrow screens",
      body: "Below `md` the panes take turns. Pressing an item with a tap, a click, Enter or Space opens its detail and moves focus to it; SplitViewBack returns to the list with focus on that item. Arrow keys still move through the list without leaving it. If the detail closes while focus is in it, focus returns to the list. The root, list and panel carry `data-view`, `\"list\"` or `\"detail\"`: which pane shows below `md`. From `md` up both show whatever it says.",
    },
    {
      title: "The open content, for agents",
      body: "The agent also sees the open content, as a `region` named by the item's title with its text as the value. Controls inside it report that title as `in`. Text marked `data-agent-secret` or `aria-hidden` is left out. Below `md` the agent sees only the pane a person sees: the list, or the open content.",
    },
    {
      title: "Not a live region",
      body: "The pane is not `aria-live`. Each arrow press already announces the item's title, preview and meta, so a live pane would read a whole message on every key and talk over the list. The open content is the next Tab stop, named by the item's title.",
    },
    {
      title: "Unread marks",
      body: "Put an unread mark in SplitViewItemMeta with screen reader text, as the Inbox example does. Keeping it out of the title keeps the item's name, and the agent's label for it, the same once it is read.",
    },
    {
      title: "Disabled items",
      body: "Disabled items stay focusable so they can be read. With `activateOnFocus`, moving onto one clears the selection and the empty state shows.",
    },
    {
      title: "Height",
      body: "The frame is `h-96` by default so each pane scrolls on its own. Set a height through `className`.",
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
      { call: 'select("Marco Bellini")', does: "Opens an item by title, then by value. A miss lists the items. On a narrow screen the detail shows, and takes focus only if it was in the list." },
    ],
    refusal:
      "An agent's change runs through onValueChange. isAgentChange(details) is true for it, and details.cancel() refuses it; the agent is told the app refused. Disabled items and a disabled root refuse on their own.",
    example: `await agent.act({
  steps: [{ ref: "Inbox", action: "select", args: ["Marco Bellini"] }],
})`,
  },

  keyboard: [
    { keys: ["↑", "↓"], does: "Moves to the previous or next item and opens it" },
    { keys: ["Home", "End"], does: "Moves to the first or last item and opens it" },
    { keys: ["A", "Z"], range: true, does: "Moves to the next item starting with that text and opens it" },
    { keys: ["Enter", "Space"], does: "Opens the focused item, and on narrow screens shows its detail" },
    { keys: ["Tab"], does: "Moves from the list to the open content" },
  ],

  accessibility: [
    "The list has role listbox; each item is an option with aria-selected, named by its title and described by its preview and meta.",
    "The open content is a region named by the selected item's title, and a Tab stop so a long detail can be scrolled from the keyboard.",
    "The pane is not a live region; the list's own announcements say what opened.",
    "On narrow screens focus moves to the content when a press opens it, and back to the item from SplitViewBack.",
  ],
} satisfies ComponentDoc;
