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

The mismatch error shows once the confirm field has been left, then updates on every
keystroke. It does not stop the form submitting, so compare the two again on submit.

## Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` / `defaultValue` / `onValueChange` | | | The new password. |
| `confirmValue` / `defaultConfirmValue` / `onConfirmValueChange` | | | The confirmation. |
| `revealed` / `defaultRevealed` / `onRevealedChange` | `boolean` | `false` | Whether both show. A form submit hides them. |
| `label` | `ReactNode` | `"New password"` | The first field's label. |
| `confirmLabel` | `ReactNode` | `"Confirm password"` | The second field's label. |
| `revealLabel` | `string` | `"Show passwords"` | The switch's label. |
| `mismatchMessage` | `ReactNode` | `"Passwords don't match"` | The error under the confirm field. |
| `name` / `confirmName` | `string` | | Form names for each field. |
| `required` | `boolean` | | Requires both. |
| `disabled` | `boolean` | | Disables both fields and the switch. |
| `className` | `string` | | Classes for the wrapper. |

The ref goes to the new-password input.

## Agents

Both fields register as secret inputs with `setValue` and `clear`. An agent's write to the
confirm field counts as leaving it, so the agent sees a mismatch in the field's `errors`
straight away. The switch is reported as `Show passwords` with its state and no actions:
only a person can show the passwords.
