"use client"

import * as React from "react"
import { ListboxPreview as ListboxPrimitive } from "@base-ui/react/listbox"
import { cn } from "@/lib/utils"
import { Check } from "lucide-react"
import {
  agentChoicesOf,
  changeAsAgent,
  matchAgentChoice,
  sameAgentValue,
  useAgentControl,
  useAgentItem,
  useAgentLatest,
  useHasAgent,
  useMergedRef,
  type AgentItems,
} from "@/components/ui/agent"

type ListboxMultiple = boolean | "opt-in" | undefined
type ListboxOrientation = "vertical" | "horizontal"

interface ListboxAgent {
  list: React.MutableRefObject<HTMLElement | null>
  items: AgentItems
}

const ListboxAgentContext = React.createContext<ListboxAgent | null>(null)
const ListboxOrientationContext = React.createContext<ListboxOrientation>("vertical")

type ListboxProps<Value, Multiple extends ListboxMultiple = false> = ListboxPrimitive.Root.Props<Value, Multiple>

const asList = (value: unknown): unknown[] => (Array.isArray(value) ? value : value == null ? [] : [value])

/** The same value in the shape `multiple` expects, as Base UI's uncontrolled root reshapes it. */
const reshape = (value: unknown, multiple: boolean): unknown => {
  if (multiple) return asList(value)
  return Array.isArray(value) ? (value[0] ?? null) : value
}

type AgentChange = (next: never, details: never) => void

/** Registers the listbox with the agent bridge as a `select` control. */
function useListboxAgentControl(
  agent: ListboxAgent,
  value: unknown,
  multiple: boolean,
  disabled: boolean | undefined,
  change: AgentChange
) {
  useAgentControl(() => {
    const current = asList(value)
    const isSelected = (v: unknown) => current.some((c) => sameAgentValue(c, v))
    const choices = agentChoicesOf(agent.items)
    // A selected disabled item may be named again; it stays as it is.
    const keepable = choices.map((c) => (c.disabled && isSelected(c.value) ? { ...c, disabled: false } : c))
    const labelOf = (v: unknown) => choices.find((c) => sameAgentValue(c.value, v))?.label ?? String(v)
    const commit = (next: unknown) => changeAsAgent(change, next as never)

    const select = (wanted: unknown) => {
      const match = matchAgentChoice(choices, wanted)
      if (typeof match === "string") return match
      if (isSelected(match.value)) return undefined
      return commit(multiple ? [...current, match.value] : match.value)
    }

    const setValue = (wanted: unknown) => {
      const next = current.filter((v) => choices.some((c) => c.disabled && sameAgentValue(c.value, v)))
      for (const one of asList(wanted)) {
        const match = matchAgentChoice(keepable, one)
        if (typeof match === "string") return match
        if (!next.some((v) => sameAgentValue(v, match.value))) next.push(match.value)
      }
      return commit(next)
    }

    const actions: Record<string, typeof select> = multiple ? { select, setValue } : { select }

    return {
      kind: "select",
      element: choices.length ? agent.list.current : null,
      value: multiple ? current.map(labelOf) : current.length ? labelOf(current[0]) : "",
      items: choices.map((c) => c.label),
      multiple: multiple || undefined,
      disabled,
      actions,
    }
  })
}

/**
 * Base UI's root, holding its own value so an agent can select items the way a parent
 * would. Controlled use is unchanged, and `onValueChange` sees the agent's change first
 * and can cancel it. Renders no element of its own.
 */
function Listbox<Value, Multiple extends ListboxMultiple = false>({
  value: valueProp,
  defaultValue,
  onValueChange,
  ...props
}: ListboxProps<Value, Multiple>) {
  type ValueChange = NonNullable<ListboxProps<Value, Multiple>["onValueChange"]>
  type Current = Parameters<ValueChange>[0]
  type Details = Parameters<ValueChange>[1]

  const multiple = Boolean(props.multiple)
  const controlled = valueProp !== undefined
  const [inner, setInner] = React.useState<unknown>(() => defaultValue ?? reshape(null, multiple))

  // An uncontrolled value changes shape with `multiple`, as Base UI's own does, without a change event.
  const [prevMultiple, setPrevMultiple] = React.useState(multiple)
  if (prevMultiple !== multiple) {
    setPrevMultiple(multiple)
    if (!controlled) setInner(reshape(inner, multiple))
  }

  const value = (controlled ? valueProp : inner) as Current
  const onChange = useAgentLatest(onValueChange)
  const change = React.useCallback(
    (next: Current, details: Details) => {
      onChange.current?.(next as never, details)
      if (!details.isCanceled && !controlled) setInner(next)
    },
    [controlled]
  )
  const [agent] = React.useState<ListboxAgent>(() => ({ list: { current: null }, items: new Map() }))
  useListboxAgentControl(agent, value, multiple, props.disabled, change)

  return (
    <ListboxAgentContext.Provider value={useHasAgent() ? agent : null}>
      <ListboxOrientationContext.Provider value={props.orientation ?? "vertical"}>
        <ListboxPrimitive.Root<Value, Multiple>
          {...props}
          value={value as ListboxProps<Value, Multiple>["value"]}
          onValueChange={change as ListboxProps<Value, Multiple>["onValueChange"]}
        />
      </ListboxOrientationContext.Provider>
    </ListboxAgentContext.Provider>
  )
}

const ListboxLabel = React.forwardRef<
  React.ComponentRef<typeof ListboxPrimitive.Label>,
  React.ComponentPropsWithoutRef<typeof ListboxPrimitive.Label>
>(({ className, ...props }, ref) => (
  <ListboxPrimitive.Label
    ref={ref}
    data-slot="listbox-label"
    className={cn("text-sm font-medium leading-none", className)}
    {...props}
  />
))
ListboxLabel.displayName = "ListboxLabel"

const ListboxList = React.forwardRef<
  React.ComponentRef<typeof ListboxPrimitive.List>,
  React.ComponentPropsWithoutRef<typeof ListboxPrimitive.List>
>(({ className, ...props }, ref) => {
  const agent = React.useContext(ListboxAgentContext)
  const mergedRef = useMergedRef(ref, agent?.list)

  return (
    <ListboxPrimitive.List
      ref={mergedRef}
      data-slot="listbox-list"
      className={cn(
        "flex flex-col gap-px rounded-md border border-input bg-background p-1 text-foreground outline-none",
        "data-[orientation=horizontal]:flex-row data-[orientation=horizontal]:overflow-x-auto",
        "data-[disabled]:cursor-not-allowed",
        className
      )}
      {...props}
    />
  )
})
ListboxList.displayName = "ListboxList"

const ListboxItemIndicator = React.forwardRef<
  React.ComponentRef<typeof ListboxPrimitive.ItemIndicator>,
  React.ComponentPropsWithoutRef<typeof ListboxPrimitive.ItemIndicator>
>(({ className, children, ...props }, ref) => (
  <ListboxPrimitive.ItemIndicator
    ref={ref}
    data-slot="listbox-item-indicator"
    className={cn("flex h-4 w-4 items-center justify-center", className)}
    {...props}
  >
    {children ?? <Check className="h-4 w-4" />}
  </ListboxPrimitive.ItemIndicator>
))
ListboxItemIndicator.displayName = "ListboxItemIndicator"

const ListboxItem = React.forwardRef<
  React.ComponentRef<typeof ListboxPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof ListboxPrimitive.Item> & {
    /** Renders a check at the start of the item while it is selected. */
    readonly showIndicator?: boolean
  }
>(({ className, children, showIndicator = true, ...props }, ref) => {
  const agent = React.useContext(ListboxAgentContext)
  const element = React.useRef<HTMLElement | null>(null)
  const mergedRef = useMergedRef(ref, element)
  useAgentItem(agent?.items ?? null, element, props.value)

  return (
    <ListboxPrimitive.Item
      ref={mergedRef}
      data-slot="listbox-item"
      data-agent-label={agent ? props.label : undefined}
      className={cn(
        "relative flex shrink-0 cursor-default select-none items-center gap-2 whitespace-nowrap rounded-sm py-1.5 text-sm outline-none",
        "hover:bg-muted focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
        "data-[selected]:bg-accent data-[selected]:text-accent-foreground",
        "data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
        showIndicator ? "pl-8 pr-2" : "px-2",
        className
      )}
      {...props}
    >
      {showIndicator && <ListboxItemIndicator className="absolute left-2" />}
      {children}
    </ListboxPrimitive.Item>
  )
})
ListboxItem.displayName = "ListboxItem"

const ListboxGroup = React.forwardRef<
  React.ComponentRef<typeof ListboxPrimitive.Group>,
  React.ComponentPropsWithoutRef<typeof ListboxPrimitive.Group>
>(({ className, ...props }, ref) => {
  const orientation = React.useContext(ListboxOrientationContext)
  return (
    <ListboxPrimitive.Group
      ref={ref}
      data-slot="listbox-group"
      data-orientation={orientation}
      className={cn("flex flex-col gap-px data-[orientation=horizontal]:shrink-0 data-[orientation=horizontal]:flex-row data-[orientation=horizontal]:items-center", className)}
      {...props}
    />
  )
})
ListboxGroup.displayName = "ListboxGroup"

const ListboxGroupLabel = React.forwardRef<
  React.ComponentRef<typeof ListboxPrimitive.GroupLabel>,
  React.ComponentPropsWithoutRef<typeof ListboxPrimitive.GroupLabel>
>(({ className, ...props }, ref) => {
  const orientation = React.useContext(ListboxOrientationContext)
  return (
    <ListboxPrimitive.GroupLabel
      ref={ref}
      data-slot="listbox-group-label"
      data-orientation={orientation}
      className={cn(
        "px-2 pb-1 pt-2 text-xs font-medium text-muted-foreground data-[orientation=horizontal]:whitespace-nowrap data-[orientation=horizontal]:py-1.5",
        className
      )}
      {...props}
    />
  )
})
ListboxGroupLabel.displayName = "ListboxGroupLabel"

/** A line between groups. Hidden from assistive tech, as a listbox holds only options and groups. */
const ListboxSeparator = React.forwardRef<HTMLDivElement, React.ComponentPropsWithoutRef<"div">>(
  ({ className, ...props }, ref) => {
    const orientation = React.useContext(ListboxOrientationContext)
    return (
      <div
        ref={ref}
        aria-hidden
        data-slot="listbox-separator"
        data-orientation={orientation}
        className={cn(
          "-mx-1 my-1 h-px shrink-0 bg-border",
          "data-[orientation=horizontal]:mx-1 data-[orientation=horizontal]:-my-1 data-[orientation=horizontal]:h-auto data-[orientation=horizontal]:w-px data-[orientation=horizontal]:self-stretch",
          className
        )}
        {...props}
      />
    )
  }
)
ListboxSeparator.displayName = "ListboxSeparator"

export {
  Listbox,
  ListboxLabel,
  ListboxList,
  ListboxItem,
  ListboxItemIndicator,
  ListboxGroup,
  ListboxGroupLabel,
  ListboxSeparator,
}
export type { ListboxProps }
