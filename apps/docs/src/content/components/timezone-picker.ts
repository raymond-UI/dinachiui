import type { ComponentDoc } from "@/lib/component-pages/types";

export default {
  slug: "timezone-picker",
  description: "A searchable list of timezones by region, with each one's offset and local time.",
  roles: ["pick-one", "search"],
  usage: `import { useState } from "react"
import { TimezonePicker } from "@/components/ui/timezone-picker"

export function ZoneSetting() {
  const [zone, setZone] = useState<string | null>(null)
  return (
    <>
      <TimezonePicker label="Timezone" onValueChange={setZone} />
      <p>{zone ?? "Your own zone"}</p>
    </>
  )
}`,

  examples: ["timezone-picker-default", "timezone-picker-offices"],

  parts: [
    {
      name: "TimezonePicker",
      summary: "A filterable Select of IANA zones, grouped by region.",
      props: [
        { name: "value", type: "string | null", description: "Controlled IANA id, such as `Europe/Paris`. `null` means none, so leave it out to start on the person's zone.", agent: true },
        { name: "defaultValue", type: "string | null", default: "the person's zone", description: "Starting value when uncontrolled." },
        { name: "onValueChange", type: "(value, details) => void", description: "Runs for people and agents with the current IANA name, such as `Asia/Kolkata`, even when the value or list used an older one like `Asia/Calcutta`. details.cancel() refuses it.", agent: true },
        { name: "timeZones", type: "string[]", default: "every supported zone", description: "The zones to offer, as IANA ids. Older names show under the current one." },
        { name: "aliases", type: "Record<string, string[]>", description: "More names a zone answers to in the search, by IANA id." },
        { name: "label", type: "ReactNode", description: "A visible label, also the name the agent reads. Without one, pass `aria-label`.", agent: true },
        { name: "placeholder", type: "ReactNode", default: '"Select a timezone"', description: "Shown while there is no value." },
        { name: "searchPlaceholder", type: "string", default: '"City, abbreviation or offset"', description: "Hint in the search field." },
        { name: "portal", type: "boolean", default: "false", description: "Renders the popup into the body." },
        { name: "className", type: "string", description: "Styles the trigger." },
        { name: "disabled, readOnly, required, name, open, onOpenChange", type: "As Select", description: "Passed to the select.", agent: true },
      ],
    },
  ],

  notes: [
    {
      title: "Searching",
      body: "The search matches a city (`new york`), an IANA id (`america/new`), an abbreviation (`pst`, `cet`) or an offset (`+9`, `-5`, `utc+5:30`). A zone found by its abbreviation shows it as a tag. Add your own names with `aliases`.",
    },
    {
      title: "Zone list",
      body: "By default the list is every zone `Intl.supportedValuesOf(\"timeZone\")` returns, under current IANA names. Where that is missing, it falls back to about 60 major zones plus `UTC`.",
    },
    {
      title: "Server rendering",
      body: "The person's zone and the clock are only known in the browser. The server renders the trigger alone, with the placeholder or a controlled zone's city, and no list, offsets or times. The browser fills them in after hydrating, so the two never disagree. Times move on each minute.",
    },
  ],

  agent: {
    kind: "select",
    reads: [
      { field: "label", means: "The label, or the trigger's aria-label." },
      { field: "value", means: "The chosen city, or null." },
      { field: "items", means: "City names, the first 50. `more` counts the rest." },
      { field: "disabled", means: "True when the picker is blocked." },
    ],
    actions: [
      { call: 'select("Asia/Tokyo")', does: "Picks by IANA id or by city, including zones past the first 50. A miss names the first 50 options and counts the rest." },
      { call: "open() / close()", does: "Whichever fits the current state." },
    ],
    refusal:
      "An agent's change runs through onValueChange like anyone's. isAgentChange(details) is true for it, and details.cancel() refuses it. A disabled or readOnly picker refuses on its own.",
    example: `await agent.act({
  steps: [{ ref: "Timezone", action: "select", args: ["Asia/Tokyo"] }],
})`,
  },

  keyboard: [
    { keys: ["Enter", "Space", "↓"], does: "Opens the list with focus in the search" },
    { keys: ["↑", "↓"], does: "Moves the highlight while typing" },
    { keys: ["Enter"], does: "Picks the highlighted zone, the first match by default" },
    { keys: ["Esc"], does: "Closes the list" },
  ],

  accessibility: [
    "The search is a searchbox that drives the list with aria-activedescendant, so focus stays in it.",
    "Each zone's accessible name is its city, offset and time; the region headings group them.",
    "\"No timezones found\" is a polite live region.",
  ],
} satisfies ComponentDoc;
