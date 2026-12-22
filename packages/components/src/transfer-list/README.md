# Transfer List

Two lists side by side, with buttons that move selected items between them. The value is the set of items in the target list. Each column is a Listbox, so selection and keyboard navigation work the same way.

## Installation

```bash
npx @dinachi/cli@latest add transfer-list
```

## Usage

```tsx
import {
  TransferList,
  TransferListColumn,
  TransferListCount,
  TransferListHeader,
  TransferListLabel,
  TransferListList,
  TransferListMoves,
} from "@/components/ui/transfer-list"
```

```tsx
<TransferList items={permissions} defaultValue={["view", "edit"]}>
  <TransferListColumn side="source">
    <TransferListHeader>
      <TransferListLabel>Available permissions</TransferListLabel>
      <TransferListCount />
    </TransferListHeader>
    <TransferListList empty="Everything is granted" />
  </TransferListColumn>
  <TransferListMoves />
  <TransferListColumn side="target">
    <TransferListHeader>
      <TransferListLabel>Granted to Design team</TransferListLabel>
      <TransferListCount />
    </TransferListHeader>
    <TransferListList empty="Nothing granted yet" />
  </TransferListColumn>
</TransferList>
```

## API Reference

- **TransferList** -- Holds the value and the selection on each side. Accepts `items`, `value`, `defaultValue`, `onValueChange` and `disabled`.
- **TransferListColumn** -- One side. `side` is `"source"` or `"target"`. Carries `data-side`.
- **TransferListHeader** -- The row above a list.
- **TransferListLabel** -- Names the column's list and the move buttons that point at it.
- **TransferListCount** -- The number of items on its side. Children may be a function of the count.
- **TransferListList** -- The list. Accepts `renderItem` and `empty`.
- **TransferListMoves** -- The move buttons. Defaults to move selected and move all, each way.
- **TransferListMove** -- One move button. `to` picks the side, `all` moves every enabled item. Carries `data-to`, `data-all` and `data-disabled`.

| Prop (TransferList) | Type | Default | Description |
|------|------|---------|-------------|
| `items` | `{ value, label, disabled? }[]` | -- | Every item, in the order both lists show them |
| `value` | `string[]` | -- | Values in the target list |
| `defaultValue` | `string[]` | `[]` | Initial target values when uncontrolled |
| `onValueChange` | `(value, details) => void` | -- | Called before a move. `details.cancel()` keeps it from happening |
| `disabled` | `boolean` | `false` | Blocks both lists and every button |

A click selects one item, Ctrl or Cmd + click toggles one, and Shift extends a range. A click on the check box toggles its row, and on a touch screen a tap toggles. Enter or a double-click moves the selection across. Moved items arrive deselected. Disabled items cannot be selected or moved, so they stay on their side through move all.

The default button names read "Move selected to" and "Move all to" followed by the label of the side they point at. Pass children or `aria-label` to `TransferListMove` to change them.

## Agent

Registers as one `select` control, named by the target label, with `multiple` set. `value` lists the target's items and `items` lists every item. `select` moves one item into the target. `setValue` sets the whole target, moving items both ways. Naming a disabled item, or leaving out one already in the target, fails.
