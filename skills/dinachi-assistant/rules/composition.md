# Composition

Dinachi parts are Base UI parts. They change the element they render with the `render`
prop. There is no `asChild`.

## Render a part as another element

Incorrect:

```tsx
<DialogTrigger asChild>
  <Button>Invite</Button>
</DialogTrigger>
```

Correct:

```tsx
<DialogTrigger render={<Button />}>Invite</DialogTrigger>
```

The children go on the outer part. The element passed to `render` receives the part's props,
ref and state.

## Links and router links

Incorrect, a button wrapped around a link:

```tsx
<Button><a href="/pricing">Pricing</a></Button>
```

Correct:

```tsx
<Button render={<a href="/pricing" />}>Pricing</Button>
<Link render={<NextLink href="/about" />}>About</Link>
```

`Button` sets `nativeButton={false}` for you when `render` is given, so the anchor keeps link
semantics.

## Render functions spread every prop

A render function receives the props Base UI needs for focus, ARIA and events. Dropping them
breaks keyboard use and the agent bridge.

Incorrect:

```tsx
<Link render={(props) => <NextLink href="/about" className={props.className} />}>About</Link>
```

Correct:

```tsx
<Link render={(props) => <NextLink {...props} href="/about" />}>About</Link>
```

## Look like a button without being one

Incorrect, a nested button inside a trigger that is already a button:

```tsx
<PopoverTrigger><Button variant="outline">Filters</Button></PopoverTrigger>
```

Correct, either compose it or borrow the classes:

```tsx
<PopoverTrigger render={<Button variant="outline" />}>Filters</PopoverTrigger>
<PopoverTrigger className={buttonVariants({ variant: "outline" })}>Filters</PopoverTrigger>
```

## Use the parts the component exports

Every part renders with `data-slot="<part-name>"`, such as `data-slot="dialog-content"`. Build
with the exported parts rather than raw elements that only look the same. Read the part list
at `https://www.dinachi.dev/docs/components/<slug>.md` before composing.

Incorrect:

```tsx
<DialogContent>
  <h2 className="text-lg font-semibold">Invite member</h2>
</DialogContent>
```

Correct:

```tsx
<DialogContent>
  <DialogHeader>
    <DialogTitle>Invite member</DialogTitle>
    <DialogDescription>They get an email with a link.</DialogDescription>
  </DialogHeader>
</DialogContent>
```

`DialogTitle` names the dialog for screen readers and for an agent's snapshot. A styled `h2`
names nothing.

To style a part from a parent, target its slot: `[&_[data-slot=card-footer]]:justify-end`.
