# Password Confirm

A new password and its confirmation, revealed together by one switch.

## Installation

```bash
npx @dinachi/cli@latest add password-confirm
```

This also installs `password-input`, `field` and `switch`.

## Usage

```tsx
import { PasswordConfirm } from "@/components/ui/password-confirm"

<form>
  <PasswordConfirm name="password" confirmName="password-confirm" required />
</form>
```

While the two differ the confirm input carries a custom validity, so the form will not
submit. The error shows once the confirm field has been left or the form has tried to
submit, then updates on every keystroke. `requireMatch={false}` lets a mismatch through.
A form reset clears both fields and the error.

## Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` / `defaultValue` / `onValueChange` | | | The new password. |
| `confirmValue` / `defaultConfirmValue` / `onConfirmValueChange` | | | The confirmation. |
| `revealed` / `defaultRevealed` / `onRevealedChange` | `boolean` | `false` | Whether both show. A form submit or reset hides them. |
| `label` | `ReactNode` | `"New password"` | The first field's label. |
| `confirmLabel` | `ReactNode` | `"Confirm password"` | The second field's label. |
| `revealLabel` | `string` | `"Show passwords"` | The switch's label. |
| `mismatchMessage` | `ReactNode` | `"Passwords don't match"` | The error under the confirm field. |
| `requireMatch` | `boolean` | `true` | Blocks the submit while the two differ. |
| `name` / `confirmName` | `string` | | Form names for each field. |
| `required` | `boolean` | | Requires both. |
| `disabled` | `boolean` | | Disables both fields and the switch. |
| `className` | `string` | | Classes for the wrapper. |

The ref goes to the new-password input.

## Agents

Both fields register as secret inputs with `setValue` and `clear`. An agent's write to the
confirm field counts as leaving it, so the agent sees a mismatch in the field's `errors`
straight away. An agent may only confirm a password it wrote: it cannot write the
confirmation while the new password holds what a person typed, nor the reverse, or the
error would tell it whether a guess matched. Under `AgentProvider` the switch is reported
as `Show passwords` with its state and no actions. Without one an agent can press it, and
both values still read as `[redacted]`.
