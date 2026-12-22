import type { ComponentDoc } from "@/lib/component-pages/types";

export default {
  slug: "password-input",
  description: "A password field with a show and hide toggle that hides again when its form submits.",
  roles: ["secret", "text"],
  usage: `import { Field, FieldLabel } from "@/components/ui/field"
import { PasswordInput } from "@/components/ui/password-input"

export function SignInPassword() {
  return (
    <Field>
      <FieldLabel>Password</FieldLabel>
      <PasswordInput name="password" />
    </Field>
  )
}`,

  examples: ["password-input-default", "password-input-new", "password-input-controlled"],

  parts: [
    {
      name: "PasswordInput",
      summary: "The input and its toggle in one box. The ref goes to the input.",
      props: [
        { name: "value", type: "string", description: "Controlled value." },
        { name: "defaultValue", type: "string", description: "Starting value when uncontrolled." },
        { name: "onValueChange", type: "(value, details) => void", description: "Runs for people and agents. `details.cancel()` refuses an agent's change.", agent: true },
        { name: "revealed", type: "boolean", description: "Controlled reveal state." },
        { name: "defaultRevealed", type: "boolean", default: "false", description: "Starts the password shown." },
        { name: "onRevealedChange", type: "(revealed, details) => void", description: "Runs on the toggle, and when the form submits or resets. `details.reason` says which." },
        { name: "autoComplete", type: "string", default: '"current-password"', description: 'Use `"new-password"` on sign-up and change forms. Turned off while revealed.' },
        { name: "toggleLabel", type: "string", default: '"Show password"', description: "The toggle's accessible name. Its pressed state carries shown or hidden." },
        { name: "hideToggle", type: "boolean", default: "false", description: "Leaves the toggle out, for a field revealed from elsewhere." },
        { name: "agentHint", type: "string", description: "Tells an agent what the value has to be.", agent: true },
        { name: "disabled", type: "boolean", default: "false", description: "Blocks people and agents.", agent: true },
        { name: "readOnly", type: "boolean", default: "false", description: "Refuses an agent's write.", agent: true },
        { name: "className", type: "string", description: "Classes for the box around the input and toggle." },
        { name: "inputClassName", type: "string", description: "Classes for the input itself." },
      ],
    },
  ],

  notes: [
    {
      title: "Inside a Field",
      body: "Wrap it in a `Field` for a label, description and errors. Native constraints such as `required` and `minLength` work with `FieldError match`, and the box takes the error border while the Field is invalid.",
    },
    {
      title: "Styling",
      body: "The box, input, toggle and icon carry `data-revealed` while the password shows. Inside a Field the box and input also carry `data-filled`, `data-invalid` and `data-disabled`.",
    },
  ],

  agent: {
    kind: "input",
    reads: [
      { field: "label", means: "The FieldLabel, aria-label or associated label." },
      { field: "value", means: "Always `[redacted]`, even while the password is shown." },
      { field: "hint", means: "The `agentHint`, when set." },
      { field: "disabled", means: "True when the field is disabled." },
      { field: "invalid", means: "True when the Field is invalid." },
      { field: "errors", means: "The Field's visible error messages, while invalid." },
    ],
    actions: [
      { call: 'setValue("correct-horse")', does: "Replaces the password with a real input event, so onChange and a Field see it." },
      { call: "clear()", does: "Empties the field the same way." },
    ],
    refusal:
      "An agent's write runs through onValueChange first. isAgentChange(details) is true for it; details.cancel() refuses it and the agent is told the app refused. A disabled or readOnly field refuses on its own. Under `AgentProvider` the show and hide toggle is not offered. Without one, an agent can press it like any button, and the value still reads as `[redacted]`: the field is marked secret either way.",
    example: `await agent.act({
  steps: [{ ref: "Password", action: "setValue", args: ["correct-horse"] }],
})`,
  },

  keyboard: [
    { keys: ["Tab"], does: "Moves from the input to the toggle" },
    { keys: ["Space", "Enter"], does: "On the toggle, shows or hides the password" },
  ],

  accessibility: [
    "The toggle is a button with `aria-pressed` and `aria-controls` pointing at the input.",
    "Keep `toggleLabel` constant. Screen readers announce pressed or not pressed for the state.",
    "The password hides again when its form submits or resets.",
  ],
} satisfies ComponentDoc;
