# Listbox

An inline list to select one item or many from, with groups and keyboard navigation. No popup. Built on Base UI's preview listbox API (`ListboxPreview`), which may change in a minor Base UI release.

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
- **ListboxSeparator** -- A line between groups, vertical in a horizontal list. Hidden from assistive tech.

| Prop (ListboxItem) | Type | Default | Description |
|------|------|---------|-------------|
| `value` | `Value` | -- | Identifies the item |
| `showIndicator` | `boolean` | `true` | Renders a check at the start while selected. Selected items are also tinted |
| `label` | `string` | -- | Typeahead text, and the name an agent uses |
| `disabled` | `boolean` | `false` | Blocks the item |

With `multiple="opt-in"`, a plain click, Space or Enter replaces the selection; Shift selects a range and Ctrl or Cmd toggles one item. Ctrl or Cmd + A selects every item in either multiple mode.
