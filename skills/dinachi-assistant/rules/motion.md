# Motion

Components marked `(motion)` in [the component list](../references/components.md) depend on
the `motion` package. They are a separate tier: `add --all` skips them, `add --motion` adds
them all, and naming one adds it on its own.

| Need | Motion component |
| --- | --- |
| Tabs with a sliding indicator | `animated-tabs` |
| A card that opens into a detail view | `expandable-card` |
| A destructive action that needs a deliberate press | `hold-to-confirm` |
| Reorder by drag or keyboard | `sortable` |
| Row actions behind a swipe | `swipeable-row` |
| Skeleton to content without a jump | `load-transition` |
| Counting numbers, rings, scroll progress | `number-ticker`, `progress-ring`, `scroll-progress` |
| Lists and text that arrive over time | `animated-list`, `stagger-list`, `streaming-text`, `text-morph`, `text-shimmer` |
| Carousels and comparisons | `carousel`, `compare-slider`, `marquee` |

## Ask before reaching for the motion tier

Core components already animate: popovers, menus, dialogs, drawers, tabs and accordions enter
and leave with the project's motion tokens. Add a motion component when the interaction
needs it, not to make a page feel livelier.

Incorrect, a motion dependency for a plain tab bar:

```bash
npx @dinachi/cli@latest add animated-tabs
```

when `tabs` already does the job. Correct: use `tabs`, and pick `animated-tabs` when the
sliding indicator is the point.

## Retune motion with tokens

Incorrect, durations edited inside each component:

```tsx
<PopoverContent className="duration-500 ease-in">
```

Correct, the five properties `init` writes into `:root`:

```css
:root {
  --motion-ease-out: cubic-bezier(0.23, 1, 0.32, 1);
  --motion-ease-in-out: cubic-bezier(0.77, 0, 0.175, 1);
  --motion-ease-drawer: cubic-bezier(0.32, 0.72, 0, 1);
  --motion-duration-fast: 150ms;
  --motion-duration-base: 200ms;
}
```

Keep the `--motion-` prefix. Tailwind 4 defines its own `--ease-out` and `--duration-*`, and
an unprefixed name resolves to those instead.

## Respect reduced motion

The motion tier and the overlays (dialogs, drawers, popovers, menus) respond to
`prefers-reduced-motion`, keeping fades and dropping movement. Check an installed file before
relying on it elsewhere, and do the same in any animation you add.
