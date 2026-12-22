# Password Input

A password field with a show and hide toggle.

## Installation

```bash
npx @dinachi/cli@latest add password-input
```

## Usage

```tsx
import { Field, FieldLabel } from "@/components/ui/field"
import { PasswordInput } from "@/components/ui/password-input"

<Field>
  <FieldLabel>Password</FieldLabel>
  <PasswordInput name="password" />
</Field>
```

Submitting the owning form hides the password again, and resetting it restores the
starting visibility. Use `autoComplete="new-password"` on sign-up and change-password
forms so password managers offer to generate one.

## Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `revealed` | `boolean` | | Controlled visibility. |
| `defaultRevealed` | `boolean` | `false` | Starting visibility. |
| `onRevealedChange` | `(revealed, details) => void` | | Runs on the toggle, a form submit and a form reset. `details.cancel()` keeps the current state. |
| `toggleLabel` | `string` | `"Show password"` | The toggle's accessible name. It reports `aria-pressed`, so the name stays the same. |
| `hideToggle` | `boolean` | `false` | Leaves the toggle out, for a field revealed from elsewhere. |
| `agentHint` | `string` | | Tells an agent what the value has to be. |
| `className` | `string` | | Classes for the box holding the input and toggle. |
| `inputClassName` | `string` | | Classes for the input. |

Every other input prop (`value`, `defaultValue`, `onValueChange`, `name`, `autoComplete`,
`disabled`, `required`) goes to the input, and so does the ref.

## Styling

`data-revealed` is set on the box, the input and the toggle while the password shows.
Inside a `Field`, the box also takes the Field's `data-invalid`, `data-disabled`,
`data-filled` and `data-focused`.

## Agents

The field registers as an `input` that is always secret: an agent sees whether it holds a
value, never the value, even while it is revealed, with or without `AgentProvider`. It can
`setValue` and `clear`. Under a provider the toggle is not offered to an agent.
