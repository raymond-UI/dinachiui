"use client"

import * as React from "react"
import { ListboxPreview as ListboxPrimitive } from "@base-ui/react/listbox"
import { Separator as SeparatorPrimitive } from "@base-ui/react/separator"
import { cn } from "@/lib/utils"
import { Check } from "lucide-react"
import {
  agentChoicesOf,
  changeAsAgent,
  matchAgentChoice,
  sameAgentValue,
  useAgentControl,
  useAgentItem,
  useAgentState,
  useHasAgent,
  useMergedRef,
  type AgentItems,
} from "@/components/ui/agent"

type ListboxMultiple = boolean | "opt-in" | undefined

interface ListboxAgent {
  list: React.MutableRefObject<HTMLElement | null>
  items: AgentItems
}

const ListboxAgentContext = React.createContext<ListboxAgent | null>(null)

type ListboxProps<Value, Multiple extends ListboxMultiple = false> = ListboxPrimitive.Root.Props<Value, Multiple>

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
  const [value, change] = useAgentState<Current, Details>(
    valueProp as Current | undefined,
    (defaultValue ?? (multiple ? [] : null)) as Current,
    onValueChange as ValueChange | undefined
  )
  const [agent] = React.useState<ListboxAgent>(() => ({ list: { current: null }, items: new Map() }))

  useAgentControl(() => {
    const choices = agentChoicesOf(agent.items)
    const current: unknown[] = multiple ? ((value as unknown[] | null) ?? []) : value == null ? [] : [value]
    const labelOf = (v: unknown) => choices.find((c) => sameAgentValue(c.value, v))?.label ?? String(v)
    const commit = (next: unknown) => changeAsAgent(change, next as Current)

    const select = (wanted: unknown) => {
      const match = matchAgentChoice(choices, wanted)
      if (typeof match === "string") return match
      if (!multiple) return sameAgentValue(value, match.value) ? undefined : commit(match.value)
      if (current.some((v) => sameAgentValue(v, match.value))) return undefined
      return commit([...current, match.value])
    }

    // Leaves selected disabled items as they are, since a person cannot change them either.
    const setValue = (wanted: unknown) => {
      const next = current.filter((v) => choices.some((c) => c.disabled && sameAgentValue(c.value, v)))
      for (const one of Array.isArray(wanted) ? wanted : [wanted]) {
        const match = matchAgentChoice(choices, one)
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
      disabled: props.disabled,
      actions,
    }
  })

  return (
    <ListboxAgentContext.Provider value={useHasAgent() ? agent : null}>
      <ListboxPrimitive.Root<Value, Multiple>
        {...props}
        value={value as ListboxProps<Value, Multiple>["value"]}
        onValueChange={change as ListboxProps<Value, Multiple>["onValueChange"]}
      />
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
        "data-[orientation=horizontal]:flex-row",
        "data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50",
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
      className={cn(
        "relative flex cursor-default select-none items-center gap-2 rounded-sm py-1.5 text-sm outline-none",
        "data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground",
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
>(({ className, ...props }, ref) => (
  <ListboxPrimitive.Group
    ref={ref}
    data-slot="listbox-group"
    className={cn("flex flex-col gap-px", className)}
    {...props}
  />
))
ListboxGroup.displayName = "ListboxGroup"

const ListboxGroupLabel = React.forwardRef<
  React.ComponentRef<typeof ListboxPrimitive.GroupLabel>,
  React.ComponentPropsWithoutRef<typeof ListboxPrimitive.GroupLabel>
>(({ className, ...props }, ref) => (
  <ListboxPrimitive.GroupLabel
    ref={ref}
    data-slot="listbox-group-label"
    className={cn("px-2 pb-1 pt-2 text-xs font-medium text-muted-foreground", className)}
    {...props}
  />
))
ListboxGroupLabel.displayName = "ListboxGroupLabel"

const ListboxSeparator = React.forwardRef<
  React.ComponentRef<typeof SeparatorPrimitive>,
  React.ComponentPropsWithoutRef<typeof SeparatorPrimitive>
>(({ className, ...props }, ref) => (
  <SeparatorPrimitive
    ref={ref}
    data-slot="listbox-separator"
    className={cn("-mx-1 my-1 h-px shrink-0 bg-border", className)}
    {...props}
  />
))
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
