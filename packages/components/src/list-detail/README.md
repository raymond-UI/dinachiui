# List Detail

A list beside a pane that shows the selected item. The list is a single-select Listbox with `activateOnFocus`, so the pane follows the arrow keys, Home, End and typeahead. Below the `md` breakpoint one pane shows at a time: pressing an item opens its detail, and a Back control returns to the list.

## Installation

```bash
npx @dinachi/cli@latest add list-detail
```

Installs `listbox` and `agent` alongside it.

## Usage

```tsx
import {
  ListDetail,
  ListDetailBack,
  ListDetailContent,
  ListDetailEmpty,
  ListDetailItem,
  ListDetailItemMeta,
  ListDetailItemPreview,
  ListDetailItemTitle,
  ListDetailList,
  ListDetailPanel,
} from "@/components/ui/list-detail"
```

```tsx
<ListDetail defaultValue="token">
  <ListDetailList aria-label="Inbox">
    {threads.map((t) => (
      <ListDetailItem key={t.id} value={t.id}>
        <ListDetailItemTitle>{t.from}</ListDetailItemTitle>
        <ListDetailItemMeta>{t.time}</ListDetailItemMeta>
        <ListDetailItemPreview>{t.subject}</ListDetailItemPreview>
      </ListDetailItem>
    ))}
  </ListDetailList>
  <ListDetailPanel>
    <ListDetailBack />
    {threads.map((t) => (
      <ListDetailContent key={t.id} value={t.id}>
        {t.body}
      </ListDetailContent>
    ))}
    <ListDetailEmpty>Select a message to read it.</ListDetailEmpty>
  </ListDetailPanel>
</ListDetail>
```

## API Reference

- **ListDetail** -- The bordered two-pane frame. Holds the value. Accepts `value`, `defaultValue`, `onValueChange`, `activateOnFocus` (default `true`) and `disabled`. Carries `data-view="list" | "detail"`.
- **ListDetailList** -- The listbox. Name it with `aria-label`.
- **ListDetailItem** -- One item. Takes `value`, `disabled` and `label` (typeahead text). Carries `data-selected`, `data-highlighted` and `data-disabled`.
- **ListDetailItemTitle** -- The item's name. It also names the detail pane while the item is open, so every item needs one.
- **ListDetailItemPreview** -- One line of content, cut with an ellipsis. Read as the item's description.
- **ListDetailItemMeta** -- A time, a count or an unread mark beside the title. Also read as the description.
- **ListDetailPanel** -- The pane beside the list, and the scroll container for the detail.
- **ListDetailContent** -- Content for one `value`, rendered only while that item is selected.
- **ListDetailEmpty** -- Shows while nothing is selected.
- **ListDetailBack** -- Returns to the list on narrow screens. Hidden from `md` up.

Values are strings. Give each item a unique title, since people, screen readers and agents tell items apart by it.
