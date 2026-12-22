# Listbox

An inline list to select one item or many from, with groups and keyboard navigation. No popup.

## Installation

```bash
npx @dinachi/cli@latest add listbox
```

## Usage

```tsx
import {
  Listbox,
  ListboxGroup,
  ListboxGroupLabel,
  ListboxItem,
  ListboxLabel,
  ListboxList,
} from "@/components/ui/listbox"
```

```tsx
<Listbox multiple defaultValue={["mentions"]}>
  <ListboxLabel>Notify me about</ListboxLabel>
  <ListboxList>
    <ListboxGroup>
      <ListboxGroupLabel>Activity</ListboxGroupLabel>
      <ListboxItem value="mentions">Mentions</ListboxItem>
      <ListboxItem value="replies">Replies</ListboxItem>
    </ListboxGroup>
  </ListboxList>
</Listbox>
```

## API Reference

- **Listbox** -- Holds the value. Renders no element. Accepts `value`, `defaultValue`, `onValueChange`, `multiple` (`boolean | "opt-in"`), `orientation`, `activateOnFocus` and `disabled`.
- **ListboxLabel** -- Names the list.
- **ListboxList** -- The list element. Carries `data-orientation` and `data-disabled`.
- **ListboxItem** -- One option. Carries `data-selected`, `data-highlighted` and `data-disabled`.
- **ListboxItemIndicator** -- Shows while its item is selected. Defaults to a check.
- **ListboxGroup**, **ListboxGroupLabel** -- A labelled set of items.
- **ListboxSeparator** -- A line between groups.

| Prop (ListboxItem) | Type | Default | Description |
|------|------|---------|-------------|
| `value` | `Value` | -- | Identifies the item |
| `showIndicator` | `boolean` | `true` | Renders a check at the start while selected |
| `disabled` | `boolean` | `false` | Blocks the item |

With `multiple="opt-in"`, a plain click replaces the selection; Shift adds a range and Ctrl or Cmd adds one item.
