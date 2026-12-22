import type { ComponentDoc } from "@/lib/component-pages/types";

export default {
  slug: "hold-to-reveal",
  description: "A read-only secret that shows only while its eye toggle is pressed and held.",
  roles: ["secret", "disclose"],
  usage: `import { Field, FieldLabel } from "@/components/ui/field"
import { HoldToReveal } from "@/components/ui/hold-to-reveal"

export function ApiKey({ secret }: { secret: string }) {
  return (
    <Field>
      <FieldLabel>Secret key</FieldLabel>
      <HoldToReveal value={secret} />
    </Field>
  )
}`,

  examples: ["hold-to-reveal-default", "hold-to-reveal-slow"],

  parts: [
    {
      name: "HoldToReveal",
      summary: "A read-only input and a hold toggle. The ref goes to the input.",
      props: [
        { name: "value", type: "string", description: "The secret. In the DOM, but an agent only ever reads `[redacted]`.", agent: true },
        { name: "duration", type: "number", default: "400", description: "Milliseconds to hold before the secret shows." },
        { name: "onRevealedChange", type: "(revealed) => void", description: "Runs when the secret shows and when it hides again." },
        { name: "toggleLabel", type: "string", default: '"Hold to reveal"', description: "The toggle's accessible name." },
        { name: "holdHint", type: "string", default: '"Press and hold to show"', description: "The toggle's description for assistive tech." },
        { name: "disabled", type: "boolean", default: "false", description: "Blocks the hold.", agent: true },
        { name: "className", type: "string", description: "Classes for the box around the input and toggle." },
        { name: "inputClassName", type: "string", description: "Classes for the input." },
      ],
    },
  ],

  notes: [
    {
      title: "The hold",
      body: "A ring closes around the eye over `duration`, then the secret shows until release. It unwinds in 200ms. Releasing early, a click, or moving focus away reveals nothing. A re-press resumes from where the ring is.",
    },
    {
      title: "Reduced motion",
      body: "The hold is just as long, so the guard against a stray tap stays. The ring still shows how long is left, as it does on Hold to Confirm, but snaps back on release instead of unwinding.",
    },
    {
      title: "Masking is visual",
      body: "The secret is in the page: in the input's value, and in server-rendered HTML. Masking stops someone reading it over a shoulder, not someone with devtools. The input tells password managers not to offer to save it.",
    },
    {
      title: "Styling",
      body: "The box, input and toggle carry `data-revealed` while the secret shows, and the toggle carries `data-holding` while pressed.",
    },
  ],

  agent: {
    kind: "input",
    reads: [
      { field: "label", means: "The FieldLabel, aria-label or associated label." },
      { field: "value", means: "Always `[redacted]`." },
      { field: "hint", means: "That the value is secret." },
      { field: "disabled", means: "True when the field is disabled." },
    ],
    actions: [],
    refusal:
      "There is no action to refuse. The field offers none, and under `AgentProvider` the toggle is not offered either. Without one, an agent can press the toggle like any button, but a press is not a hold, so nothing shows; and while a person holds it the value still reads as `[redacted]`.",
    example: `const key = agent.snapshot().find((c) => c.label === "Secret key")
// { component: "input", value: "[redacted]", actions: [], hint: "..." }`,
  },

  keyboard: [
    { keys: ["Space", "Enter"], does: "On the toggle, hold to show the secret; release to hide it" },
    { keys: ["Tab"], does: "Moving focus away hides it" },
  ],

  accessibility: [
    "The toggle is a button with `aria-pressed` and `aria-controls` pointing at the input, and a description saying to hold it.",
    "The input is read-only, so it can be focused and read while shown.",
  ],
} satisfies ComponentDoc;
