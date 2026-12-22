"use client"

import * as React from "react"
import { cn } from "@/lib/utils"
import { Check, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react"
import {
  AgentProvider,
  changeAsAgent,
  matchAgentChoice,
  useAgentControl,
  useAgentState,
  useHasAgent,
  useMergedRef,
} from "@/components/ui/agent"
import { Button, type ButtonProps } from "@/components/ui/button"
import { Listbox, ListboxItem, ListboxList } from "@/components/ui/listbox"

type TransferListSide = "source" | "target"

interface TransferListItem {
  value: string
  label: string
  /** Stays in its column: it cannot be selected or moved, by "move all" or an agent either. */
  disabled?: boolean
}

interface TransferListChangeDetails {
  /** `move` for the selection, Enter or a double-click; `move-all` for a move-all button. */
  reason: "move" | "move-all" | "imperative-action"
  event: Event | undefined
  isCanceled: boolean
  cancel: () => void
}

interface TransferListContextValue {
  id: string
  disabled: boolean
  itemsOf: (side: TransferListSide) => TransferListItem[]
  selectionOf: (side: TransferListSide) => string[]
  select: (side: TransferListSide, values: string[]) => void
  movable: (from: TransferListSide, all: boolean) => string[]
  move: (
    from: TransferListSide,
    values: string[],
    reason: TransferListChangeDetails["reason"],
    event: Event | undefined,
    fromList?: boolean
  ) => void
  lists: Record<TransferListSide, React.MutableRefObject<HTMLElement | null>>
}

const TransferListContext = React.createContext<TransferListContextValue | null>(null)
const TransferListSideContext = React.createContext<TransferListSide>("source")

function useTransferList(): TransferListContextValue {
  const context = React.useContext(TransferListContext)
  if (!context) throw new Error("TransferList parts must be used inside <TransferList>.")
  return context
}

const other = (side: TransferListSide): TransferListSide => (side === "source" ? "target" : "source")
const labelIdOf = (id: string, side: TransferListSide) => `${id}-${side}-label`
const asList = (value: unknown): unknown[] => (Array.isArray(value) ? value : value == null ? [] : [value])

const COARSE = "(pointer: coarse)"
const subscribeCoarse = (onChange: () => void) => {
  const query = window.matchMedia?.(COARSE)
  query?.addEventListener?.("change", onChange)
  return () => query?.removeEventListener?.("change", onChange)
}
/** Touch has no modifier keys, so there a tap toggles an item instead of replacing the selection. */
const useCoarsePointer = () =>
  React.useSyncExternalStore(
    subscribeCoarse,
    () => window.matchMedia?.(COARSE).matches ?? false,
    () => false
  )

function changeDetails(reason: TransferListChangeDetails["reason"], event: Event | undefined): TransferListChangeDetails {
  const details: TransferListChangeDetails = {
    reason,
    event,
    isCanceled: false,
    cancel() {
      details.isCanceled = true
    },
  }
  return details
}

interface TransferListProps extends Omit<React.ComponentPropsWithoutRef<"div">, "defaultValue" | "onChange"> {
  /** Every item, in the order both columns show them. */
  items: readonly TransferListItem[]
  /** The values in the target column. */
  value?: string[]
  defaultValue?: string[]
  /** Runs for people and agents. `details.cancel()` keeps the items where they were. */
  onValueChange?: (value: string[], details: TransferListChangeDetails) => void
  disabled?: boolean
}

/** Two columns of items and the buttons that move them across. Holds which items are in the target column. */
const TransferList = React.forwardRef<HTMLDivElement, TransferListProps>(
  ({ items, value: valueProp, defaultValue, onValueChange, disabled = false, className, ...props }, ref) => {
    const [value, change] = useAgentState(valueProp, defaultValue ?? [], onValueChange)
    const [selection, setSelection] = React.useState<Record<TransferListSide, string[]>>({ source: [], target: [] })
    const id = React.useId()
    const root = React.useRef<HTMLDivElement | null>(null)
    const mergedRef = useMergedRef(ref, root)
    const [lists] = React.useState<TransferListContextValue["lists"]>(() => ({ source: { current: null }, target: { current: null } }))
    const pendingFocus = React.useRef<{ side: TransferListSide; value: string } | null>(null)

    const inTarget = React.useMemo(() => new Set(value), [value])
    const columns = React.useMemo(
      () => ({
        source: items.filter((i) => !inTarget.has(i.value)),
        target: items.filter((i) => inTarget.has(i.value)),
      }),
      [items, inTarget]
    )

    // Values the parent holds that no item has yet stay, after the known ones in item order.
    const ordered = (set: Set<string>) => [
      ...items.filter((i) => set.has(i.value)).map((i) => i.value),
      ...value.filter((v) => set.has(v) && !items.some((i) => i.value === v)),
    ]
    const enabledOn = (side: TransferListSide) => columns[side].filter((i) => !i.disabled).map((i) => i.value)
    const selectionOf = (side: TransferListSide) => {
      const enabled = enabledOn(side)
      return selection[side].filter((v) => enabled.includes(v))
    }

    const context: TransferListContextValue = {
      id,
      disabled,
      lists,
      itemsOf: (side) => columns[side],
      selectionOf,
      select: (side, values) => setSelection((s) => ({ ...s, [side]: values })),
      movable: (from, all) => (disabled ? [] : all ? enabledOn(from) : selectionOf(from)),
      move(from, values, reason, event, fromList) {
        const enabled = enabledOn(from)
        const moving = disabled ? [] : enabled.filter((v) => values.includes(v))
        if (!moving.length) return
        const next = new Set(value)
        for (const v of moving) {
          if (from === "source") next.add(v)
          else next.delete(v)
        }
        const details = changeDetails(reason, event)
        change(ordered(next), details)
        if (details.isCanceled) return
        setSelection((s) => ({ ...s, [from]: s[from].filter((v) => !moving.includes(v)) }))
        // The list keeps focus on a nearby item while it has one; an emptied list hands it across.
        if (fromList && moving.length === columns[from].length) pendingFocus.current = { side: other(from), value: moving[0] }
      },
    }

    // A value change from outside a move (a parent, an agent) leaves no stale selection behind.
    React.useEffect(() => {
      setSelection((s) => {
        const keep = (side: TransferListSide) => s[side].filter((v) => columns[side].some((i) => i.value === v))
        const next = { source: keep("source"), target: keep("target") }
        return next.source.length === s.source.length && next.target.length === s.target.length ? s : next
      })
    }, [columns])

    React.useEffect(() => {
      const pending = pendingFocus.current
      pendingFocus.current = null
      if (!pending) return
      const index = columns[pending.side].findIndex((i) => i.value === pending.value)
      lists[pending.side].current?.querySelectorAll<HTMLElement>('[role="option"]')[index]?.focus()
    })

    useAgentControl(() => {
      const nameOf = (side: TransferListSide) =>
        root.current?.ownerDocument.getElementById(labelIdOf(id, side))?.textContent?.trim() ||
        lists[side].current?.getAttribute("aria-label") ||
        ""
      const target = nameOf("target")
      // A disabled item already in the target may be named again; it stays where it is.
      const choices = items.map((i) => ({ ...i, disabled: i.disabled && !inTarget.has(i.value) }))
      const locked = columns.target.filter((i) => i.disabled)
      const commit = (next: Set<string>) => changeAsAgent(change, ordered(next))

      const select = (wanted: unknown) => {
        const match = matchAgentChoice(choices, wanted)
        if (typeof match === "string") return match
        if (inTarget.has(match.value)) return undefined
        return commit(new Set([...value, match.value]))
      }

      const setValue = (wanted: unknown) => {
        const next = new Set(value.filter((v) => !items.some((i) => i.value === v)))
        for (const one of asList(wanted)) {
          const match = matchAgentChoice(choices, one)
          if (typeof match === "string") return match
          next.add(match.value)
        }
        const kept = locked.find((i) => !next.has(i.value))
        if (kept) return `Option "${kept.label}" is disabled and stays in ${target || "the target"}.`
        if (next.size === inTarget.size && value.every((v) => next.has(v))) return undefined
        return commit(next)
      }

      return {
        kind: "select",
        element: root.current,
        label: target || undefined,
        value: columns.target.map((i) => i.label),
        items: items.map((i) => i.label),
        multiple: true,
        disabled,
        hint: `value is what ${target || "the target"} holds; the other items are in ${nameOf("source") || "the source"}.`,
        actions: { select, setValue },
      }
    })

    return (
      <TransferListContext.Provider value={context}>
        <div
          ref={mergedRef}
          role="group"
          aria-labelledby={props["aria-label"] ? undefined : `${labelIdOf(id, "source")} ${labelIdOf(id, "target")}`}
          data-slot="transfer-list"
          data-disabled={disabled ? "" : undefined}
          className={cn(
            "grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:items-center",
            className
          )}
          {...props}
        />
      </TransferListContext.Provider>
    )
  }
)
TransferList.displayName = "TransferList"

interface TransferListColumnProps extends React.ComponentPropsWithoutRef<"div"> {
  side: TransferListSide
}

/** One column: its header and list. `source` holds what is not in the value, `target` what is. */
const TransferListColumn = React.forwardRef<HTMLDivElement, TransferListColumnProps>(
  ({ side, className, ...props }, ref) => (
    <TransferListSideContext.Provider value={side}>
      <div
        ref={ref}
        data-slot="transfer-list-column"
        data-side={side}
        className={cn("flex min-w-0 flex-col gap-1.5", className)}
        {...props}
      />
    </TransferListSideContext.Provider>
  )
)
TransferListColumn.displayName = "TransferListColumn"

const TransferListHeader = React.forwardRef<HTMLDivElement, React.ComponentPropsWithoutRef<"div">>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      data-slot="transfer-list-header"
      className={cn("flex items-baseline justify-between gap-2", className)}
      {...props}
    />
  )
)
TransferListHeader.displayName = "TransferListHeader"

/** Names its column's list, and the move buttons that go to it. */
const TransferListLabel = React.forwardRef<HTMLDivElement, Omit<React.ComponentPropsWithoutRef<"div">, "id">>(
  ({ className, ...props }, ref) => {
    const { id } = useTransferList()
    const side = React.useContext(TransferListSideContext)
    return (
      <div
        ref={ref}
        id={labelIdOf(id, side)}
        data-slot="transfer-list-label"
        className={cn("text-sm font-medium leading-none", className)}
        {...props}
      />
    )
  }
)
TransferListLabel.displayName = "TransferListLabel"

interface TransferListCountProps extends Omit<React.ComponentPropsWithoutRef<"span">, "children"> {
  /** Defaults to the number. A function gets the count. */
  children?: React.ReactNode | ((count: number) => React.ReactNode)
}

/** How many items its column holds. */
const TransferListCount = React.forwardRef<HTMLSpanElement, TransferListCountProps>(
  ({ className, children, ...props }, ref) => {
    const count = useTransferList().itemsOf(React.useContext(TransferListSideContext)).length
    return (
      <span
        ref={ref}
        data-slot="transfer-list-count"
        className={cn("text-xs tabular-nums text-muted-foreground", className)}
        {...props}
      >
        {typeof children === "function" ? children(count) : (children ?? count)}
      </span>
    )
  }
)
TransferListCount.displayName = "TransferListCount"

interface TransferListListProps extends Omit<React.ComponentPropsWithoutRef<typeof ListboxList>, "children"> {
  /** The content of each item. Defaults to its label. */
  renderItem?: (item: TransferListItem) => React.ReactNode
  /** Shown while the column has no items. */
  empty?: React.ReactNode
}

/** The column's items as a listbox. Enter or a double-click moves the selection across. */
const TransferListList = React.forwardRef<HTMLDivElement, TransferListListProps>(
  ({ className, renderItem, empty, onKeyDownCapture, onDoubleClick, "aria-describedby": describedBy, ...props }, ref) => {
    const context = useTransferList()
    const coarse = useCoarsePointer()
    const side = React.useContext(TransferListSideContext)
    const items = context.itemsOf(side)
    const mergedRef = useMergedRef(ref, context.lists[side])
    const emptyId = `${context.id}-${side}-empty`
    const showEmpty = !items.length && empty != null

    const itemAt = (target: EventTarget, list: HTMLElement) => {
      const option = (target as Element).closest?.('[role="option"]')
      return option ? items[Array.from(list.querySelectorAll('[role="option"]')).indexOf(option)] : undefined
    }
    const moveWith = (item: TransferListItem, event: Event) => {
      const selected = context.selectionOf(side)
      context.move(side, selected.length ? [...selected, item.value] : [item.value], "move", event, true)
    }
    // The check box toggles its row, as Ctrl or Cmd + click does, so it means what it shows.
    const toggle = (item: TransferListItem, event: React.MouseEvent) => {
      if (item.disabled || context.disabled) return
      event.stopPropagation()
      const selected = context.selectionOf(side)
      context.select(
        side,
        selected.includes(item.value) ? selected.filter((v) => v !== item.value) : [...selected, item.value]
      )
    }

    return (
      // The listbox is a part of this control, so the agent sees the one control.
      <AgentProvider agent={null}>
        <Listbox<string, true | "opt-in">
          multiple={coarse || "opt-in"}
          disabled={context.disabled}
          value={context.selectionOf(side)}
          onValueChange={(next) => context.select(side, next)}
        >
          <div className="relative">
            <ListboxList
              ref={mergedRef}
              data-slot="transfer-list-list"
              aria-labelledby={props["aria-label"] ? undefined : labelIdOf(context.id, side)}
              aria-describedby={[describedBy, showEmpty && emptyId].filter(Boolean).join(" ") || undefined}
              className={cn("h-60 overflow-y-auto", className)}
              onKeyDownCapture={(event) => {
                onKeyDownCapture?.(event)
                if (event.key !== "Enter" || event.defaultPrevented || event.nativeEvent.isComposing) return
                const item = itemAt(event.target, event.currentTarget)
                if (!item) return
                // Enter moves rather than selects; Space still selects.
                event.preventDefault()
                event.stopPropagation()
                const selected = context.selectionOf(side)
                if (selected.length) context.move(side, selected, "move", event.nativeEvent, true)
                else moveWith(item, event.nativeEvent)
              }}
              onDoubleClick={(event) => {
                onDoubleClick?.(event)
                const item = itemAt(event.target, event.currentTarget)
                if (item && !item.disabled) moveWith(item, event.nativeEvent)
              }}
              {...props}
            >
              {items.map((item) => (
                <ListboxItem
                  key={item.value}
                  value={item.value}
                  label={item.label}
                  disabled={item.disabled}
                  showIndicator={false}
                  className="group"
                >
                  <span
                    aria-hidden
                    onClick={(event) => toggle(item, event)}
                    className={cn(
                      "flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-[4px] border border-input text-primary-foreground",
                      "group-data-[selected]:border-primary group-data-[selected]:bg-primary"
                    )}
                  >
                    <Check className="h-2.5 w-2.5 opacity-0 group-data-[selected]:opacity-100" strokeWidth={3} />
                  </span>
                  {renderItem ? renderItem(item) : item.label}
                </ListboxItem>
              ))}
            </ListboxList>
            {showEmpty && (
              <div
                id={emptyId}
                data-slot="transfer-list-empty"
                className="pointer-events-none absolute inset-0 flex items-center justify-center p-4 text-center text-xs text-muted-foreground"
              >
                {empty}
              </div>
            )}
          </div>
        </Listbox>
      </AgentProvider>
    )
  }
)
TransferListList.displayName = "TransferListList"

/** The column of move buttons. Without children it renders the four in their usual order. */
const TransferListMoves = React.forwardRef<HTMLDivElement, React.ComponentPropsWithoutRef<"div">>(
  ({ className, children, ...props }, ref) => (
    <div
      ref={ref}
      data-slot="transfer-list-moves"
      className={cn("flex items-center justify-center gap-1.5 sm:flex-col", className)}
      {...props}
    >
      {children ?? (
        <>
          <TransferListMove to="target" />
          <TransferListMove to="source" />
          <span aria-hidden className="h-2 w-2 shrink-0" />
          <TransferListMove to="target" all />
          <TransferListMove to="source" all />
        </>
      )}
    </div>
  )
)
TransferListMoves.displayName = "TransferListMoves"

interface TransferListMoveProps extends Omit<ButtonProps, "disabled" | "focusableWhenDisabled"> {
  /** The column the items move to. */
  to: TransferListSide
  /** Moves every enabled item rather than the selection. */
  all?: boolean
}

const ICONS = {
  target: [ChevronRight, ChevronsRight],
  source: [ChevronLeft, ChevronsLeft],
} as const

/**
 * Moves the selection, or every enabled item, to the `to` column. Named "Move selected to"
 * or "Move all to" followed by that column's label, unless given `aria-label` or children.
 * Disabled while there is nothing to move, and stays focusable so focus is not lost.
 */
const TransferListMove = React.forwardRef<HTMLElement, TransferListMoveProps>(
  ({ to, all = false, id: idProp, className, children, onClick, ...props }, ref) => {
    const context = useTransferList()
    const ownId = React.useId()
    const id = idProp ?? ownId
    const from = other(to)
    const movable = context.movable(from, all)
    const named = children != null || props["aria-label"] != null || props["aria-labelledby"] != null
    const Icon = ICONS[to][all ? 1 : 0]

    return (
      <Button
        ref={ref}
        id={id}
        variant="outline"
        size="icon"
        data-slot="transfer-list-move"
        data-to={to}
        data-all={all ? "" : undefined}
        data-agent-part={useHasAgent() ? "" : undefined}
        aria-labelledby={named ? undefined : `${id} ${labelIdOf(context.id, to)}`}
        disabled={!movable.length}
        focusableWhenDisabled
        className={cn(
          "h-10 w-10 sm:h-8 sm:w-9",
          "data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50 data-[disabled]:hover:bg-background data-[disabled]:active:scale-100",
          className
        )}
        onClick={(event) => {
          onClick?.(event)
          if (!event.defaultPrevented) context.move(from, movable, all ? "move-all" : "move", event.nativeEvent)
        }}
        {...props}
      >
        {children ?? (
          <>
            {/* Stacked columns put the target below, so the arrows turn to point down and up. */}
            <Icon aria-hidden className="h-4 w-4 rotate-90 sm:rotate-0" />
            <span className="sr-only">{all ? "Move all to" : "Move selected to"}</span>
          </>
        )}
      </Button>
    )
  }
)
TransferListMove.displayName = "TransferListMove"

export {
  TransferList,
  TransferListColumn,
  TransferListHeader,
  TransferListLabel,
  TransferListCount,
  TransferListList,
  TransferListMoves,
  TransferListMove,
}
export type {
  TransferListProps,
  TransferListItem,
  TransferListSide,
  TransferListChangeDetails,
  TransferListColumnProps,
  TransferListCountProps,
  TransferListListProps,
  TransferListMoveProps,
}
