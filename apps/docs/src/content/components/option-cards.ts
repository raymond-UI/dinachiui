import type { ComponentDoc } from "@/lib/component-pages/types";

export default {
  slug: "option-cards",
  description: "A row of rich cards to pick one option from, such as a plan, by a person or an agent.",
  roles: ["pick-one"],
  usage: `import { OptionCard, OptionCardDescription, OptionCardPrice, OptionCards, OptionCardTitle } from "@/components/ui/option-cards"

export function PlanPicker() {
  return (
    <OptionCards label="Plan" defaultValue="pro">
      <OptionCard value="hobby">
        <OptionCardTitle>Hobby</OptionCardTitle>
        <OptionCardDescription>1 project</OptionCardDescription>
        <OptionCardPrice>$0 <small>/ month</small></OptionCardPrice>
      </OptionCard>
      <OptionCard value="pro">
        <OptionCardTitle>Pro</OptionCardTitle>
        <OptionCardDescription>Unlimited projects</OptionCardDescription>
        <OptionCardPrice>$20 <small>/ month</small></OptionCardPrice>
      </OptionCard>
    </OptionCards>
  )
}`,
  anatomy: `<OptionCards>
  <OptionCard>
    <OptionCardIndicator />
    <OptionCardTitle />
    <OptionCardBadge />
    <OptionCardDescription />
    <OptionCardPrice />
    <OptionCardDetail />
  </OptionCard>
</OptionCards>`,

  examples: ["option-cards-contrast", "option-cards-rows", "option-cards-spotlight", "option-cards-controlled"],

  parts: [
    {
      name: "OptionCards",
      summary: "Holds the value and lays out the cards. Selects as focus moves, like a radio group.",
      props: [
        { name: "value", type: "Value | null", description: "Controlled value." },
        { name: "defaultValue", type: "Value | null", description: "Starting value when uncontrolled." },
        { name: "onValueChange", type: "(value, details) => void", description: "Runs for people and agents. details.cancel() refuses the change.", agent: true },
        { name: "layout", type: '"contrast" | "rows" | "spotlight"', default: '"contrast"', description: "Cards side by side, stacked rows, or compact cards over a panel for the selected one. Rows move with ↑ ↓, the others with ← →." },
        { name: "label", type: "ReactNode", description: "Names the cards. The agent finds them by it. Without it, pass `aria-label`.", agent: true },
        { name: "disabled", type: "boolean", default: "false", description: "Blocks people and agents.", agent: true },
      ],
    },
    {
      name: "OptionCard",
      summary: "One option. Named by its title and described by its badge, description and price.",
      props: [
        { name: "value", type: "Value", description: "Identifies the card. Keep it stable across renders." },
        { name: "showIndicator", type: "boolean", default: "true", description: "Renders the radio dot. Spotlight never shows it." },
        { name: "label", type: "string", description: "Text matched by typeahead, and the name the agent uses. Without it, typeahead matches the card's text, which starts with the title when the title comes first, and the agent uses the title.", agent: true },
        { name: "disabled", type: "boolean", default: "false", description: "Blocks this card, for agents too.", agent: true },
      ],
    },
    {
      name: "OptionCardIndicator",
      summary: "The radio dot, filled while the card is selected. OptionCard renders it for you.",
      props: [],
    },
    {
      name: "OptionCardTitle",
      summary: "The card's name, and the option's accessible name.",
      props: [],
    },
    {
      name: "OptionCardBadge",
      summary: "A short tag beside the title, such as Recommended. Moves to the panel in spotlight.",
      props: [],
    },
    {
      name: "OptionCardDescription",
      summary: "A one-line fact under the title. Hidden in spotlight.",
      props: [],
    },
    {
      name: "OptionCardPrice",
      summary: "The price, set large. Wrap the period in `<small>`. Moves to the panel in spotlight.",
      props: [],
    },
    {
      name: "OptionCardDetail",
      summary: "Extra content, such as a feature list, shown only in spotlight, in the panel for the selected card.",
      props: [],
    },
  ],

  notes: [
    {
      title: "Layouts",
      body: "`contrast` raises the selected card and fades the rest. Below the `sm` breakpoint contrast cards stack and move with the up and down arrows. `rows` stacks the options as rows with the price on the right, up to 420px wide. `spotlight` turns the cards into a compact segmented row, up to 360px wide, and shows the selected card's price, badge and detail in a panel below. Widen either with `className`. The root carries `data-layout`, so you can style per layout.",
    },
    {
      title: "The spotlight panel",
      body: "In spotlight, `OptionCardPrice`, `OptionCardBadge` and `OptionCardDetail` render in the panel for the selected card only, in that order, so nothing is in the page twice. The selected card is described by the panel, so its content is read once, with the option. In the other layouts `OptionCardDetail` renders nothing.",
    },
    {
      title: "Always one selected",
      body: "Clicking the selected card or moving onto a disabled one keeps the selection, so `onValueChange` only ever receives a value, never `null`. Start with `defaultValue` so a card is selected from the first render.",
    },
    {
      title: "Styling selection",
      body: "Cards carry `data-selected`, `data-highlighted` and `data-disabled`, and the indicator carries `data-selected`. Every part takes `className`.",
    },
    {
      title: "Preview API",
      body: "Built on [Listbox](/docs/components/listbox), which uses Base UI's preview listbox. Its API may change in a minor Base UI release.",
    },
  ],

  agent: {
    kind: "select",
    reads: [
      { field: "label", means: "The `label` text, or the list's aria-label." },
      { field: "value", means: "The selected card's title." },
      { field: "items", means: "Every card's title." },
      { field: "disabled", means: "True when every card is blocked." },
    ],
    actions: [
      { call: 'select("Team")', does: "Picks a card by title, then by value. A miss lists the cards." },
    ],
    refusal:
      "An agent's change runs through onValueChange. isAgentChange(details) is true for it, and details.cancel() refuses it; the agent is told the app refused. A disabled card and a disabled root refuse on their own.",
    example: `await agent.act({
  steps: [{ ref: "Plan", action: "select", args: ["Team"] }],
})`,
  },

  keyboard: [
    { keys: ["←", "→"], does: "Selects the previous or next card, or ↑ ↓ in rows and in stacked contrast" },
    { keys: ["Home", "End"], does: "Selects the first or last card" },
    { keys: ["A", "Z"], range: true, does: "Moves to the next card whose text starts with what you type" },
    { keys: ["Tab"], does: "Moves focus into and out of the cards as one stop" },
  ],

  accessibility: [
    "The cards are a listbox with aria-orientation, vertical whenever they stack; each card is an option with aria-selected.",
    "A card is named by OptionCardTitle and described by its badge, description and price, so its name stays short.",
    "The radio dot is aria-hidden; aria-selected carries the state.",
    "In spotlight, the panel holds only the selected card's content and describes the selected card.",
    "Disabled cards stay focusable so they can be read, but are never selected.",
  ],
} satisfies ComponentDoc;
