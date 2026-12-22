# Split View

A list beside a pane that shows the selected item. The list is a single-select Listbox with `activateOnFocus`, so the pane follows the arrow keys, Home, End and typeahead. Below the `md` breakpoint one pane shows at a time: pressing an item opens its detail, and a Back control returns to the list.

## Installation

```bash
npx @dinachi/cli@latest add split-view
```

Installs `listbox` and `agent` alongside it.

## Usage

```tsx
import {
  SplitView,
  SplitViewBack,
  SplitViewContent,
  SplitViewEmpty,
  SplitViewItem,
  SplitViewItemMeta,
  SplitViewItemPreview,
  SplitViewItemTitle,
  SplitViewList,
  SplitViewPanel,
} from "@/components/ui/split-view"
```

```tsx
<SplitView defaultValue="token">
  <SplitViewList aria-label="Inbox">
    {threads.map((t) => (
      <SplitViewItem key={t.id} value={t.id}>
        <SplitViewItemTitle>{t.from}</SplitViewItemTitle>
        <SplitViewItemMeta>{t.time}</SplitViewItemMeta>
        <SplitViewItemPreview>{t.subject}</SplitViewItemPreview>
      </SplitViewItem>
    ))}
  </SplitViewList>
  <SplitViewPanel>
    <SplitViewBack />
    {threads.map((t) => (
      <SplitViewContent key={t.id} value={t.id}>
        {t.body}
      </SplitViewContent>
    ))}
    <SplitViewEmpty>Select a message to read it.</SplitViewEmpty>
  </SplitViewPanel>
</SplitView>
```

## API Reference

- **SplitView** -- The bordered two-pane frame. Holds the value. Accepts `value`, `defaultValue`, `onValueChange`, `activateOnFocus` (default `true`) and `disabled`. Carries `data-view="list" | "detail"`: which pane shows below `md`.
- **SplitViewList** -- The listbox. Name it with `aria-label`.
- **SplitViewItem** -- One item. Takes `value`, `disabled` and `label` (typeahead text; the title still names the item). Carries `data-selected`, `data-highlighted` and `data-disabled`.
- **SplitViewItemTitle** -- The item's name. It also names the detail pane while the item is open, so every item needs one.
- **SplitViewItemPreview** -- One line of content, cut with an ellipsis. Read as the item's description.
- **SplitViewItemMeta** -- A time, a count or an unread mark beside the title. Also read as the description.
- **SplitViewPanel** -- The pane beside the list, and the scroll container for the detail.
- **SplitViewContent** -- Content for one `value`, rendered only while that item is selected.
- **SplitViewEmpty** -- Shows while nothing is selected.
- **SplitViewBack** -- Returns to the list on narrow screens. Hidden from `md` up.

Values are strings. Give each item a unique title, since people, screen readers and agents tell items apart by it.
