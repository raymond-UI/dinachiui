# Styling

Every color is a CSS variable in OKLCH, written by `dinachi init` into the project's CSS file
(`tailwindCssFile` in `info --json`) for light and `.dark`. Tailwind maps them to semantic
classes. Components merge classes with `cn()`, so a `className` you pass wins.

## Semantic classes, not palette colors

Incorrect:

```tsx
<div className="bg-white text-gray-500 border-gray-200 dark:bg-zinc-900">
<span className="text-red-600">Payment failed</span>
```

Correct:

```tsx
<div className="bg-background text-muted-foreground border-border">
<span className="text-destructive">Payment failed</span>
```

The common tokens: `background`, `foreground`, `card`, `popover`, `primary`, `secondary`,
`muted`, `accent`, `destructive`, `success`, `warning`, `info`, each with a `-foreground`
pair, plus `border`, `input` and `ring`. Dark mode follows the tokens; do not add `dark:` color overrides.

## Change the theme in CSS, not in components

Incorrect, a brand color repeated through components:

```tsx
<Button className="bg-[#4f46e5] hover:bg-[#4338ca]">Save</Button>
```

Correct, one variable in the CSS file:

```css
:root { --primary: oklch(0.55 0.22 260); --primary-foreground: oklch(0.98 0.01 260); }
.dark { --primary: oklch(0.70 0.18 260); --primary-foreground: oklch(0.15 0.01 260); }
```

## Variants before classes

Incorrect:

```tsx
<Button className="bg-destructive text-white h-8 px-3 text-xs">Delete</Button>
```

Correct:

```tsx
<Button variant="destructive" size="sm">Delete</Button>
```

Variants are CVA definitions in the installed file. When the project needs a new one, add it
to the component's `cva` call rather than repeating classes at every use.

## Layout classes on the outside

Pass spacing, width and placement through `className`. Leave the component's own padding,
radius and color alone unless the design asks for a different look everywhere, in which case
edit the installed file once.

## Tailwind 3 and 4

Check `tailwindVersion` in `info --json`. Tailwind 4 syntax such as `bg-(--my-var)` or
`@theme` emits nothing on Tailwind 3. Write classes that work on the project's version.
