# Option Cards

A row of rich cards to pick one option from, such as a plan. Selects as focus moves, like a radio group. Built on [Listbox](../listbox/README.md).

## Installation

```bash
npx @dinachi/cli@latest add option-cards
```

## Usage

```tsx
import {
  OptionCard,
  OptionCardBadge,
  OptionCardDescription,
  OptionCardDetail,
  OptionCardPrice,
  OptionCards,
  OptionCardTitle,
} from "@/components/ui/option-cards"
```

```tsx
<OptionCards label="Plan" layout="spotlight" defaultValue="pro">
  <OptionCard value="pro">
    <OptionCardTitle>Pro</OptionCardTitle>
    <OptionCardBadge>Recommended</OptionCardBadge>
    <OptionCardDescription>Unlimited projects</OptionCardDescription>
    <OptionCardPrice>$20 <small>/ month</small></OptionCardPrice>
    <OptionCardDetail>
      <ul>
        <li>Unlimited projects</li>
        <li>Agent access</li>
      </ul>
    </OptionCardDetail>
  </OptionCard>
</OptionCards>
```

## Layouts

- `contrast` (default): equal cards side by side. The selected card is raised; the rest fade.
- `rows`: full-width rows, moved with the up and down arrows.
- `spotlight`: compact cards over a panel. The panel shows the selected card's price, badge and detail, and is `aria-live="polite"`.

The root carries `data-layout`.

## API Reference

- **OptionCards** -- Holds the value. Accepts `value`, `defaultValue`, `onValueChange`, `layout`, `label` and `disabled`. Clicking the selected card or moving onto a disabled one keeps the selection, so `onValueChange` never receives `null`.
- **OptionCard** -- One option. Accepts `value`, `disabled`, `label` and `showIndicator`. Carries `data-selected`, `data-highlighted` and `data-disabled`.
- **OptionCardIndicator** -- The radio dot. Rendered by `OptionCard`; hidden in spotlight.
- **OptionCardTitle** -- Names the option.
- **OptionCardBadge**, **OptionCardDescription**, **OptionCardPrice** -- Describe the option. Badge and price move to the panel in spotlight; the description is hidden there.
- **OptionCardDetail** -- Extra content shown only in the spotlight panel, for the selected card.
