import type { ComponentDoc } from "@/lib/component-pages/types";

export default {
  slug: "password-confirm",
  description: "A new password and its confirmation, revealed together by one switch, with a mismatch error.",
  roles: ["secret"],
  usage: `import { PasswordConfirm } from "@/components/ui/password-confirm"

export function SetPassword() {
  return (
    <form>
      <PasswordConfirm name="password" confirmName="password-confirm" required />
    </form>
  )
}`,

  examples: ["password-confirm-default", "password-confirm-controlled"],

  parts: [
    {
      name: "PasswordConfirm",
      summary: "Two PasswordInputs in Fields and a Switch. The ref goes to the new-password input.",
      props: [
        { name: "value", type: "string", description: "The new password, controlled." },
        { name: "defaultValue", type: "string", description: "The new password's starting value." },
        { name: "onValueChange", type: "(value, details) => void", description: "Runs for people and agents. `details.cancel()` refuses an agent's change.", agent: true },
        { name: "confirmValue", type: "string", description: "The confirmation, controlled." },
        { name: "defaultConfirmValue", type: "string", description: "The confirmation's starting value." },
        { name: "onConfirmValueChange", type: "(value, details) => void", description: "Runs for people and agents. `details.cancel()` refuses an agent's change.", agent: true },
        { name: "revealed", type: "boolean", description: "Whether both passwords show, controlled.", agent: true },
        { name: "defaultRevealed", type: "boolean", default: "false", description: "Starts both shown." },
        { name: "onRevealedChange", type: "(revealed) => void", description: "Runs when the switch flips, and when the form submits or resets and hides them." },
        { name: "label", type: "ReactNode", default: '"New password"', description: "The first field's label.", agent: true },
        { name: "confirmLabel", type: "ReactNode", default: '"Confirm password"', description: "The second field's label.", agent: true },
        { name: "revealLabel", type: "string", default: '"Show passwords"', description: "The switch's label.", agent: true },
        { name: "mismatchMessage", type: "ReactNode", default: '"Passwords don\'t match"', description: "The error under the confirm field. A string is also the browser's validation message.", agent: true },
        { name: "requireMatch", type: "boolean", default: "true", description: "Blocks the form submitting while the two differ. Turn it off to check the match yourself." },
        { name: "name", type: "string", description: "The new password's form name." },
        { name: "confirmName", type: "string", description: "The confirmation's form name." },
        { name: "required", type: "boolean", description: "Requires both fields." },
        { name: "disabled", type: "boolean", default: "false", description: "Disables both fields and the switch.", agent: true },
        { name: "className", type: "string", description: "Classes for the wrapper." },
      ],
    },
  ],

  notes: [
    {
      title: "When the mismatch shows",
      body: "Not while the person is still typing the confirmation. It shows once the confirm field has been left or the form has tried to submit, then updates on every keystroke in either field.",
    },
    {
      title: "Blocking the submit",
      body: "While the two differ the confirm input carries a custom validity, so the browser will not submit the form. Set `requireMatch={false}` to let it through and compare on the server. Resetting the form clears both fields and the error.",
    },
  ],

  agent: {
    kind: "switch",
    reads: [
      { field: "Show passwords", means: "A `switch` with `checked` for whether both show, a hint, and no actions." },
      { field: "New password", means: "A secret `input` with `setValue` and `clear`. Its value is redacted." },
      { field: "Confirm password", means: "The same, plus `invalid` and `errors` while the two differ." },
      { field: "hint", means: "On each field, the order an agent has to write them in." },
    ],
    actions: [
      { call: 'setValue("Saffron-river-82")', does: "On either field, replaces the password. A write to the confirm field counts as leaving it, so a mismatch is reported at once." },
      { call: "clear()", does: "Empties either field. Always allowed." },
    ],
    refusal:
      "Each field's write runs through its change callback first; details.cancel() refuses it. An agent may only confirm a password it wrote itself: a write to the confirm field is refused while the new password holds what a person typed, and a write to the new password is refused while the confirm field does. Otherwise the mismatch error would tell it whether a guess matched. Under `AgentProvider` the switch offers no actions. Without one, an agent can press the switch like any other, and both values still read as `[redacted]`.",
    example: `await agent.act({
  steps: [
    { ref: "New password", action: "setValue", args: ["Saffron-river-82"] },
    { ref: "Confirm password", action: "setValue", args: ["Saffron-river-82"] },
  ],
})`,
  },

  keyboard: [
    { keys: ["Tab"], does: "Moves through the two fields and the switch" },
    { keys: ["Space"], does: "On the switch, shows or hides both passwords" },
  ],

  accessibility: [
    "The mismatch error is linked to the confirm field with `aria-describedby`, which also takes `aria-invalid`.",
    "The switch is a labelled `role=\"switch\"`. Its checked state says whether the passwords show.",
    "Submitting the form hides both passwords again.",
  ],
} satisfies ComponentDoc;
