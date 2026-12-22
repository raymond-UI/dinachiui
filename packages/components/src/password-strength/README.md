# Password Strength

A new-password field with a strength meter and a checklist of rules that tick off as the
user types.

## Installation

```bash
npx @dinachi/cli@latest add password-strength
```

This also installs `password-input` and `meter`.

## Usage

```tsx
import { Field, FieldLabel } from "@/components/ui/field"
import { PasswordStrength } from "@/components/ui/password-strength"

<Field>
  <FieldLabel>Create password</FieldLabel>
  <PasswordStrength name="password" />
</Field>
```

The meter fills one segment per rule that passes. It reads Strong only when every rule
passes; otherwise the share passed maps onto Weak, Fair and Good. Anything typed is at
least Weak. With no rules, the meter and checklist are left out.

## Rules

Each rule is `{ id, label, test(value) }`. The defaults, exported as
`defaultPasswordRules`, ask for 12 or more characters, upper and lower case, a number and
a symbol. Letters and digits in any script count as letters and digits, so `é` is not a
symbol.

Each rule's result reaches an agent through the field's hint. Never test the value
against anything secret, such as the person's old password.

```tsx
import { PasswordStrength, defaultPasswordRules } from "@/components/ui/password-strength"

const rules = [
  ...defaultPasswordRules,
  { id: "no-name", label: "Not your name", test: (value) => !/ada/i.test(value) },
]

<PasswordStrength rules={rules} />
```

## Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `rules` | `PasswordRule[]` | `defaultPasswordRules` | What the checklist shows and the meter counts. |
| `strengthLabels` | `[string, string, string, string]` | `["Weak", "Fair", "Good", "Strong"]` | The word for each level. |
| `meterLabel` | `string` | `"Password strength"` | The meter's accessible name. |
| `rulesLabel` | `string` | `"Password requirements"` | The checklist's accessible name. |
| `autoComplete` | `string` | `"new-password"` | Passed to the input. |
| `className` | `string` | | Classes for the wrapper. |

Every `PasswordInput` prop also applies, and the ref goes to the input.

## Styling

The wrapper carries `data-strength` (`weak`, `fair`, `good` or `strong`) once something
is typed. Each checklist item carries `data-met` while its rule passes.

## Agents

The input registers as a secret `input`, as `PasswordInput` does. Its hint lists the
rules met and not met, so an agent can see what a password still needs without reading
it. The meter is read as a `meter` with how many rules pass. The checklist is linked to
the input with `aria-describedby`.
