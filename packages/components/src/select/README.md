# Select

A common form component for choosing a predefined value in a dropdown menu.

## Installation

```bash
npx @dinachi/cli@latest add select
```

## Usage

```tsx
import {
  Select,
  SelectGroup,
  SelectValue,
  SelectTrigger,
  SelectContent,
  SelectBackdrop,
  SelectFieldLabel,
  SelectLabel,
  SelectItem,
  SelectItemIndicator,
  SelectArrow,
  SelectScrollUpArrow,
  SelectScrollDownArrow,
  SelectSeparator,
  SelectSearch,
  SelectInput,
  SelectClear,
  SelectEmpty,
  SelectHighlight,
} from "@/components/ui/select"
```

```tsx
<Select>
  <SelectTrigger className="w-[180px]">
    <SelectValue placeholder="Select a fruit" />
  </SelectTrigger>
  <SelectContent>
    <SelectGroup>
      <SelectLabel>Fruits</SelectLabel>
      <SelectItem value="apple">Apple</SelectItem>
      <SelectItem value="banana">Banana</SelectItem>
      <SelectItem value="orange">Orange</SelectItem>
    </SelectGroup>
  </SelectContent>
</Select>
```

### Searchable

Add `filter` and the popup gains a search field, a clear button and a "No results" message. The value is still one of the items.

```tsx
<Select items={languages} filter>
  <SelectTrigger aria-label="Language">
    <SelectValue />
  </SelectTrigger>
  <SelectContent search={<SelectSearch placeholder="Search languages" />}>
    {languages.map((l) => (
      <SelectItem key={l.value} value={l.value}>{l.label}</SelectItem>
    ))}
  </SelectContent>
</Select>
```

Items with plain text children mark the matched part. Items with richer children match on their `label` prop, or on their rendered text; wrap text in `SelectHighlight` to mark it yourself.

## API Reference

- **Select** -- Root provider that manages selection state. Wraps `Select.Root` from Base UI, and `Select.FilterProvider` when `filter` is set.

  | Prop | Type | Default | Description |
  |------|------|---------|-------------|
  | `filter` | `boolean \| (itemText, query) => boolean` | | Adds the search field. `true` matches text containing the query, ignoring case, accents and punctuation |
  | `query` | `string` | | Controlled search query. Not the selected value |
  | `defaultQuery` | `string` | `""` | Starting query when uncontrolled |
  | `onQueryChange` | `(query, details) => void` | | Runs when the query changes |
  | `autoHighlight` | `boolean \| "always"` | `true` | Highlights the first match so Enter picks it |

- **SelectGroup** -- Groups related items under a label. Direct re-export of `Select.Group`.
- **SelectValue** -- Displays the currently selected value inside the trigger. Direct re-export of `Select.Value`.
- **SelectTrigger** -- The button that opens the dropdown. Wraps `Select.Trigger`. Includes a chevron icon.
- **SelectContent** -- The dropdown panel with built-in portal, positioner, list, and scroll arrows. Wraps `Select.Popup`.

  | Prop | Type | Default | Description |
  |------|------|---------|-------------|
  | `alignItemWithTrigger` | `boolean` | `false` | Overlaps trigger to align selected item text with trigger value |
  | `sideOffset` | `number` | `4` | Distance from the trigger in pixels |
  | `portal` | `boolean` | `true` | Whether to render in a portal. Set to `false` inside Dialog/Drawer |
  | `search` | `ReactNode` | `<SelectSearch />` | The search row of a filterable select |
  | `empty` | `ReactNode` | `<SelectEmpty />` | Shown when nothing matches |

- **SelectBackdrop** -- Overlay beneath the popup for modal selects. Wraps `Select.Backdrop`.
- **SelectFieldLabel** -- An accessible label for the select field itself. Wraps `Select.Label`. Use outside of groups to label the entire select.
- **SelectLabel** -- A non-interactive label for a group of items. Wraps `Select.GroupLabel`.
- **SelectItem** -- A selectable option in the dropdown. Wraps `Select.Item`.

  | Prop | Type | Default | Description |
  |------|------|---------|-------------|
  | `showIndicator` | `boolean` | `false` | Shows a check icon for the selected item |

- **SelectItemIndicator** -- Standalone selection indicator for advanced composition. Wraps `Select.ItemIndicator`. Renders a check icon by default.
- **SelectArrow** -- Visual arrow pointing at the trigger. Wraps `Select.Arrow`.
- **SelectScrollUpArrow** -- Scroll-up indicator for long lists (mouse only). Wraps `Select.ScrollUpArrow`.
- **SelectScrollDownArrow** -- Scroll-down indicator for long lists (mouse only). Wraps `Select.ScrollDownArrow`.
- **SelectSeparator** -- A visual divider between groups or items. Wraps `Select.Separator`.
- **SelectSearch** -- The search row: icon, `SelectInput` and `SelectClear`. Props go to the input, `className` to the row.
- **SelectInput** -- The search input. Wraps `Select.Input`.
- **SelectClear** -- Clears the query, rendered only while there is one. Wraps `Select.Clear`.
- **SelectEmpty** -- "No results" by default, shown when nothing matches. Wraps `Select.Empty`.
- **SelectHighlight** -- Marks the query inside `text`, for custom item layouts. Ignores case, accents and punctuation, as the default filter does.
- **useSelectQuery** -- The trimmed query of the filterable select around it, or `null`, for custom item layouts that show more than the matched text.
