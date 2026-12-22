import type { ComponentDoc } from "@/lib/component-pages/types";

export default {
  slug: "password-strength",
  description: "A new-password field with a strength meter and a checklist of rules that tick off as the user types.",
  roles: ["secret"],
  usage: `import { Field, FieldLabel } from "@/components/ui/field"
import { PasswordStrength } from "@/components/ui/password-strength"

export function CreatePassword() {
  return (
    <Field>
      <FieldLabel>Create password</FieldLabel>
      <PasswordStrength name="password" />
    </Field>
  )
}`,

  examples: ["password-strength-default", "password-strength-rules"],

  parts: [
    {
      name: "PasswordStrength",
      summary: "A PasswordInput, a Meter and the rules checklist. The ref goes to the input.",
      props: [
        { name: "rules", type: "PasswordRule[]", default: "defaultPasswordRules", description: "Each `{ id, label, test(value) }`. The checklist shows them and the meter counts the ones that pass.", agent: true },
        { name: "strengthLabels", type: "[string, string, string, string]", default: '["Weak", "Fair", "Good", "Strong"]', description: "The word for each level, weakest first." },
        { name: "meterLabel", type: "string", default: '"Password strength"', description: "The meter's accessible name." },
        { name: "rulesLabel", type: "string", default: '"Password requirements"', description: "The checklist's accessible name." },
        { name: "value", type: "string", description: "Controlled value." },
        { name: "defaultValue", type: "string", description: "Starting value when uncontrolled." },
        { name: "onValueChange", type: "(value, details) => void", description: "Runs for people and agents. `details.cancel()` refuses an agent's change.", agent: true },
        { name: "autoComplete", type: "string", default: '"new-password"', description: "Lets a password manager offer to generate one." },
        { name: "agentHint", type: "string", description: "Put before the rules in the hint the agent reads.", agent: true },
        { name: "className", type: "string", description: "Classes for the wrapper around the field, meter and checklist." },
      ],
    },
  ],

  notes: [
    {
      title: "Levels",
      body: "The meter fills one segment per rule that passes. It reads Strong, in the success colour, only when every rule passes. Otherwise the share passed maps onto Weak in the destructive colour, Fair in the warning colour and Good in a lighter success colour. Anything typed is at least Weak, an empty field shows no word, and with no rules the meter and checklist are left out.",
    },
    {
      title: "Rules",
      body: "Spread `defaultPasswordRules` to keep the defaults and add your own. The rules guide the person; check the password again on the server. Letters and digits in any script count as such, so `é` is not a symbol. Each rule's result reaches an agent through the hint, so never test the value against anything secret, such as the old password.",
    },
    {
      title: "Styling",
      body: "The wrapper carries `data-strength` (`weak`, `fair`, `good` or `strong`) once something is typed. Each checklist item carries `data-met` while its rule passes. Every other `PasswordInput` prop also applies.",
    },
  ],

  agent: {
    kind: "input",
    reads: [
      { field: "label", means: "The FieldLabel, aria-label or associated label." },
      { field: "value", means: "Always `[redacted]` while it holds a password." },
      { field: "hint", means: "The rules met and not met, such as `Rules met: A number. Rules not met: A symbol.`" },
      { field: "meter", means: "A separate `meter` entry whose value is how many rules pass." },
    ],
    actions: [
      { call: 'setValue("Saffron-river-82")', does: "Replaces the password. The checklist, the meter and the hint update." },
      { call: "clear()", does: "Empties the field." },
    ],
    refusal:
      "An agent's write runs through onValueChange first; details.cancel() refuses it and the agent is told the app refused. A disabled or readOnly field refuses on its own. Under `AgentProvider` the show and hide toggle is not offered. Without one an agent can press it, and the value still reads as `[redacted]`.",
    example: `await agent.act({
  steps: [{ ref: "Create password", action: "setValue", args: ["Saffron-river-82"] }],
})`,
  },

  keyboard: [
    { keys: ["Tab"], does: "Moves from the input to the toggle" },
    { keys: ["Space", "Enter"], does: "On the toggle, shows or hides the password" },
  ],

  accessibility: [
    "The meter's value text says the level and how many rules pass, such as `Fair, 2 of 4 rules met`.",
    "Each checklist item says met or not met to screen readers, not just with a tick.",
    "The checklist describes the input through `aria-describedby`, alongside a Field's description and errors.",
    "No placeholder repeats a rule; the checklist already shows them.",
  ],
} satisfies ComponentDoc;
