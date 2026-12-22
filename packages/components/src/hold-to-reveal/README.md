# Hold to Reveal

A read-only secret, such as an API key or a recovery code, that stays masked until the
eye toggle is pressed and held.

## Installation

```bash
npx @dinachi/cli@latest add hold-to-reveal
```

## Usage

```tsx
import { Field, FieldLabel } from "@/components/ui/field"
import { HoldToReveal } from "@/components/ui/hold-to-reveal"

<Field>
  <FieldLabel>Secret key</FieldLabel>
  <HoldToReveal value={apiKey} />
</Field>
```

Press and hold the eye with a pointer, Space or Enter. A ring fills around it over
`duration`, then the secret shows until release. Releasing early, or moving focus away,
reveals nothing. With reduced motion the hold is just as long and the ring snaps back on
release instead of unwinding.

Masking is visual only: the secret is in the input's value and in server-rendered HTML.
The input carries `data-1p-ignore`, `data-lpignore` and `data-bwignore` so password
managers do not offer to save it.

## Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string` | | The secret. |
| `duration` | `number` | `400` | Milliseconds to hold before it shows. |
| `onRevealedChange` | `(revealed) => void` | | Runs when it shows and when it hides. |
| `toggleLabel` | `string` | `"Hold to reveal"` | The toggle's accessible name. |
| `holdHint` | `string` | `"Press and hold to show"` | The toggle's description for assistive tech. |
| `disabled` | `boolean` | `false` | Blocks the hold. |
| `className` | `string` | | Classes for the box. |
| `inputClassName` | `string` | | Classes for the input. |

Other input props go to the read-only input, and so does the ref.

## Styling

The box, input and toggle carry `data-revealed` while the secret shows, and the toggle
carries `data-holding` while pressed. The box turns `bg-muted` while revealed.

## Agents

The field registers as a secret `input` with no actions, and its value always reads as
`[redacted]`, even while a person holds it shown. Under `AgentProvider` the toggle is not
offered; without one an agent can press it, but a press is not a hold.
