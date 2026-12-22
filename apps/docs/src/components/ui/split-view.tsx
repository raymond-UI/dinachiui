"use client"

import * as React from "react"
import { cn } from "@/lib/utils"
import { ChevronLeft } from "lucide-react"
import { agentText, isAgentChange, useAgentControl, useMergedRef } from "@/components/ui/agent"
import { Listbox, ListboxItem, ListboxList, type ListboxProps } from "@/components/ui/listbox"

type SplitViewChangeDetails = Parameters<NonNullable<ListboxProps<string>["onValueChange"]>>[1]

/** Below the `md` breakpoint one pane shows at a time: the list, or the detail it opened. */
type SplitViewView = "list" | "detail"

/** What never changes after mount, so the items that read it skip a change of selection. */
interface SplitViewContextValue {
  /** Builds the id of a part that belongs to the item with this value. */
  idFor: (value: string, part: string) => string
  open: (value: string) => void
  back: () => void
  list: React.RefObject<HTMLElement | null>
  panel: React.RefObject<HTMLDivElement | null>
}

/** The optional parts an item holds, so its description names only those it renders. */
type SplitViewItemPart = "preview" | "meta"

interface SplitViewItemContextValue {
  value: string
  register: (part: SplitViewItemPart) => () => void
}

interface SplitViewStateValue {
  value: string | null
  view: SplitViewView
}

const SplitViewContext = React.createContext<SplitViewContextValue | null>(null)
const SplitViewStateContext = React.createContext<SplitViewStateValue | null>(null)
const SplitViewItemContext = React.createContext<SplitViewItemContextValue | null>(null)

function useSplitView(part: string): SplitViewContextValue {
  const context = React.useContext(SplitViewContext)
  if (!context) throw new Error(`${part} must be used inside SplitView.`)
  return context
}

function useSplitViewState(part: string): SplitViewStateValue {
  const state = React.useContext(SplitViewStateContext)
  if (!state) throw new Error(`${part} must be used inside SplitView.`)
  return state
}

const useIsomorphicLayoutEffect = typeof window === "undefined" ? React.useEffect : React.useLayoutEffect

interface SplitViewProps extends Omit<React.ComponentPropsWithoutRef<"div">, "defaultValue" | "onChange"> {
  /** The selected item's value. Use with `onValueChange` to control it. */
  value?: string | null
  /** The item selected on first render when uncontrolled. */
  defaultValue?: string | null
  /** Runs for people and agents. `details.cancel()` refuses the change. */
  onValueChange?: (value: string | null, details: SplitViewChangeDetails) => void
  /** Moving focus with the arrow keys, Home, End or typeahead opens the item. */
  activateOnFocus?: boolean
  /** Blocks people and agents. */
  disabled?: boolean
}

/**
 * A single-select Listbox beside a pane that shows the selected item. On narrow screens
 * the two panes take turns: pressing an item opens its detail, and SplitViewBack
 * returns to the list.
 */
const SplitView = React.forwardRef<HTMLDivElement, SplitViewProps>(
  (
    {
      value: valueProp,
      defaultValue = null,
      onValueChange,
      activateOnFocus = true,
      disabled,
      className,
      children,
      ...props
    },
    ref
  ) => {
    const controlled = valueProp !== undefined
    const [inner, setInner] = React.useState<string | null>(defaultValue)
    const value = controlled ? valueProp : inner
    // The item a press opened. The detail shows while it is still the selected one.
    const [opened, setOpened] = React.useState<string | null>(null)
    // Once the selection moves on, coming back to the item takes another press.
    if (opened !== null && opened !== value) setOpened(null)
    const view: SplitViewView = opened !== null && opened === value ? "detail" : "list"
    const focusOn = React.useRef<SplitViewView | null>(null)
    const shown = React.useRef<SplitViewView>(view)
    const list = React.useRef<HTMLElement | null>(null)
    const panel = React.useRef<HTMLDivElement | null>(null)
    const id = React.useId()

    const change = (next: string | null, details: SplitViewChangeDetails) => {
      onValueChange?.(next, details)
      if (details.isCanceled) {
        focusOn.current = null
        return
      }
      if (!controlled) setInner(next)
      // An agent opening an item shows it, so the person sees what it opened. Focus follows
      // only when it was in the list, which is about to hide.
      if (isAgentChange(details)) {
        setOpened(next)
        if (next !== null && list.current?.contains(document.activeElement)) focusOn.current = "detail"
      }
    }

    const context = React.useMemo<SplitViewContextValue>(
      () => ({
        idFor: (item, part) => `${id}-${encodeURIComponent(item)}-${part}`,
        open: (item) => {
          focusOn.current = "detail"
          setOpened(item)
        },
        back: () => {
          focusOn.current = "list"
          setOpened(null)
        },
        list,
        panel,
      }),
      [id]
    )
    const state = React.useMemo<SplitViewStateValue>(() => ({ value, view }), [value, view])

    // Focus follows the pane that replaced the one holding it. When both panes show, it stays.
    useIsomorphicLayoutEffect(() => {
      const previous = shown.current
      shown.current = view
      const target = focusOn.current ?? (previous === "detail" && view === "list" && stranded(panel.current) ? "list" : null)
      focusOn.current = null
      if (target === view) focusPane(view, list.current, panel.current)
    })

    return (
      <SplitViewContext.Provider value={context}>
        <SplitViewStateContext.Provider value={state}>
          <Listbox<string>
            value={value}
            onValueChange={change}
            activateOnFocus={activateOnFocus}
            disabled={disabled}
          >
            <div
              ref={ref}
              data-slot="split-view"
              data-view={view}
              className={cn(
                "grid h-96 grid-cols-1 grid-rows-[minmax(0,1fr)] overflow-hidden rounded-md border border-input bg-background text-foreground",
                "md:grid-cols-[minmax(0,260px)_minmax(0,1fr)]",
                className
              )}
              {...props}
            >
              {children}
            </div>
          </Listbox>
        </SplitViewStateContext.Provider>
      </SplitViewContext.Provider>
    )
  }
)
SplitView.displayName = "SplitView"

/** Whether a breakpoint has taken this pane out of the layout. */
function hides(el: Element | null): boolean {
  return !!el && getComputedStyle(el).display === "none"
}

/** Whether focus was in the panel, or went with the content that just closed. */
function stranded(panel: HTMLElement | null): boolean {
  const active = document.activeElement
  return !active || active === document.body || !!panel?.contains(active)
}

/** Moves focus into the pane that took over the screen, falling back to the pane itself. */
function focusPane(view: SplitViewView, list: HTMLElement | null, panel: HTMLElement | null) {
  if (view === "detail") {
    if (!hides(list)) return
    const content = panel?.querySelector<HTMLElement>('[data-slot="split-view-content"]')
    const back = panel?.querySelector<HTMLElement>('[data-slot="split-view-back"]')
    ;(content ?? back ?? panel)?.focus()
  } else if (hides(panel)) {
    ;(list?.querySelector<HTMLElement>('[role="option"][tabindex="0"]') ?? list)?.focus()
  }
}

type SplitViewListProps = React.ComponentPropsWithoutRef<typeof ListboxList>

/** The listbox. Name it with `aria-label`; the agent finds it by that name. */
const SplitViewList = React.forwardRef<React.ComponentRef<typeof ListboxList>, SplitViewListProps>(
  ({ className, ...props }, ref) => {
    const { list } = useSplitView("SplitViewList")
    const { view } = useSplitViewState("SplitViewList")
    return (
      <ListboxList
        ref={useMergedRef(ref, list)}
        tabIndex={-1}
        data-slot="split-view-list"
        data-view={view}
        className={cn(
          "min-h-0 overflow-y-auto rounded-none border-0 bg-transparent p-1 outline-none md:border-r md:border-border",
          "data-[view=detail]:hidden md:data-[view=detail]:flex",
          className
        )}
        {...props}
      />
    )
  }
)
SplitViewList.displayName = "SplitViewList"

type SplitViewItemProps = Omit<React.ComponentPropsWithoutRef<typeof ListboxItem>, "value" | "showIndicator"> & {
  /** Identifies the item and the SplitViewContent it opens. */
  value: string
}

/**
 * One item. Its title names it, for screen readers and agents; its preview and meta
 * describe it. Pass `label` when typeahead should match something other than its text;
 * the title still names it.
 */
const SplitViewItem = React.forwardRef<React.ComponentRef<typeof ListboxItem>, SplitViewItemProps>(
  ({ className, value, onClick, ...props }, ref) => {
    const { idFor, open } = useSplitView("SplitViewItem")
    const [parts, setParts] = React.useState<readonly SplitViewItemPart[]>([])
    const item = React.useMemo<SplitViewItemContextValue>(
      () => ({
        value,
        register: (part) => {
          setParts((current) => [...current, part])
          return () => setParts((current) => current.filter((p) => p !== part))
        },
      }),
      [value]
    )
    const describedBy = (["preview", "meta"] as const)
      .filter((part) => parts.includes(part))
      .map((part) => idFor(value, part))
      .join(" ")
    return (
      <SplitViewItemContext.Provider value={item}>
        <ListboxItem
          ref={ref}
          value={value}
          showIndicator={false}
          data-slot="split-view-item"
          // Listbox would name the item by `label` for agents; the title names it instead.
          data-agent-label={undefined}
          aria-labelledby={idFor(value, "title")}
          aria-describedby={describedBy || undefined}
          className={cn(
            "grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-3 gap-y-0.5 px-2.5 py-2",
            "[grid-template-areas:'title_meta'_'preview_preview']",
            "data-[selected]:bg-secondary data-[selected]:text-secondary-foreground",
            className
          )}
          onClick={(event) => {
            onClick?.(event)
            if (!event.currentTarget.hasAttribute("data-disabled")) open(value)
          }}
          {...props}
        />
      </SplitViewItemContext.Provider>
    )
  }
)
SplitViewItem.displayName = "SplitViewItem"

function useItemPart(part: "title" | SplitViewItemPart, name: string): string {
  const { idFor } = useSplitView(name)
  const item = React.useContext(SplitViewItemContext)
  if (item === null) throw new Error(`${name} must be used inside SplitViewItem.`)
  const register = item.register
  React.useEffect(() => (part === "title" ? undefined : register(part)), [register, part])
  return idFor(item.value, part)
}

/** The item's name: a sender, a title. It also names the detail pane while the item is open. */
const SplitViewItemTitle = React.forwardRef<HTMLSpanElement, React.ComponentPropsWithoutRef<"span">>(
  ({ className, ...props }, ref) => (
    <span
      ref={ref}
      id={useItemPart("title", "SplitViewItemTitle")}
      data-slot="split-view-item-title"
      className={cn("truncate text-sm font-medium [grid-area:title]", className)}
      {...props}
    />
  )
)
SplitViewItemTitle.displayName = "SplitViewItemTitle"

/** One line of the item's content, cut short with an ellipsis. */
const SplitViewItemPreview = React.forwardRef<HTMLSpanElement, React.ComponentPropsWithoutRef<"span">>(
  ({ className, ...props }, ref) => (
    <span
      ref={ref}
      id={useItemPart("preview", "SplitViewItemPreview")}
      data-slot="split-view-item-preview"
      className={cn("truncate text-xs text-muted-foreground [grid-area:preview]", className)}
      {...props}
    />
  )
)
SplitViewItemPreview.displayName = "SplitViewItemPreview"

/** Sits beside the title: a time, a count, an unread mark. */
const SplitViewItemMeta = React.forwardRef<HTMLSpanElement, React.ComponentPropsWithoutRef<"span">>(
  ({ className, ...props }, ref) => (
    <span
      ref={ref}
      id={useItemPart("meta", "SplitViewItemMeta")}
      data-slot="split-view-item-meta"
      className={cn(
        "flex items-center gap-1.5 justify-self-end whitespace-nowrap text-xs tabular-nums text-muted-foreground [grid-area:meta]",
        className
      )}
      {...props}
    />
  )
)
SplitViewItemMeta.displayName = "SplitViewItemMeta"

/** The pane beside the list. Holds SplitViewBack, each SplitViewContent and SplitViewEmpty. */
const SplitViewPanel = React.forwardRef<HTMLDivElement, React.ComponentPropsWithoutRef<"div">>(
  ({ className, ...props }, ref) => {
    const { panel } = useSplitView("SplitViewPanel")
    const { view } = useSplitViewState("SplitViewPanel")
    return (
      <div
        ref={useMergedRef(ref, panel)}
        tabIndex={-1}
        data-slot="split-view-panel"
        data-view={view}
        className={cn(
          "flex min-h-0 flex-col overflow-y-auto outline-none",
          "data-[view=list]:hidden md:data-[view=list]:flex",
          className
        )}
        {...props}
      />
    )
  }
)
SplitViewPanel.displayName = "SplitViewPanel"

type SplitViewContentProps = React.ComponentPropsWithoutRef<"div"> & {
  /** The item this content belongs to. It renders only while that item is selected. */
  value: string
}

/**
 * An item's full content, rendered only while the item is selected. It is a region named
 * by the item's title, and the agent reads it as one: labelled by the title, its text as
 * the value, and any control inside it reported as `in` that item.
 */
const SplitViewContent = React.forwardRef<HTMLDivElement, SplitViewContentProps>((props, ref) => {
  const { value: selected } = useSplitViewState("SplitViewContent")
  return selected === props.value ? <SelectedContent ref={ref} {...props} /> : null
})
SplitViewContent.displayName = "SplitViewContent"

const SelectedContent = React.forwardRef<HTMLDivElement, SplitViewContentProps>(
  ({ className, value, ...props }, ref) => {
    const { idFor } = useSplitView("SplitViewContent")
    const element = React.useRef<HTMLDivElement | null>(null)

    useAgentControl(() => {
      const el = element.current
      if (!el) return null
      return { kind: "region", element: el, value: agentText(el) || undefined, actions: {} }
    })

    return (
      <div
        ref={useMergedRef(ref, element)}
        role="region"
        aria-labelledby={idFor(value, "title")}
        tabIndex={0}
        data-slot="split-view-content"
        className={cn(
          "flex-1 px-6 py-5 text-sm outline-none",
          "focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
          className
        )}
        {...props}
      />
    )
  }
)
SelectedContent.displayName = "SplitViewContent"

/** Shows while nothing is selected. */
const SplitViewEmpty = React.forwardRef<HTMLDivElement, React.ComponentPropsWithoutRef<"div">>(
  ({ className, ...props }, ref) => {
    const { value } = useSplitViewState("SplitViewEmpty")
    if (value !== null) return null
    return (
      <div
        ref={ref}
        data-slot="split-view-empty"
        className={cn(
          "flex flex-1 flex-col items-center justify-center gap-1.5 p-6 text-center text-sm text-muted-foreground",
          className
        )}
        {...props}
      />
    )
  }
)
SplitViewEmpty.displayName = "SplitViewEmpty"

/** Returns from the detail to the list on narrow screens. Hidden from `md` up, where both show. */
const SplitViewBack = React.forwardRef<HTMLButtonElement, React.ComponentPropsWithoutRef<"button">>(
  ({ className, children, onClick, ...props }, ref) => {
    const { back } = useSplitView("SplitViewBack")
    return (
      <button
        ref={ref}
        type="button"
        data-slot="split-view-back"
        className={cn(
          "sticky top-0 z-10 flex w-full items-center gap-1 border-b border-border bg-background px-3 py-2.5 text-sm font-medium",
          "outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring md:hidden",
          className
        )}
        onClick={(event) => {
          onClick?.(event)
          if (!event.defaultPrevented) back()
        }}
        {...props}
      >
        {children ?? (
          <>
            <ChevronLeft aria-hidden className="h-4 w-4" />
            Back
          </>
        )}
      </button>
    )
  }
)
SplitViewBack.displayName = "SplitViewBack"

export {
  SplitView,
  SplitViewList,
  SplitViewItem,
  SplitViewItemTitle,
  SplitViewItemPreview,
  SplitViewItemMeta,
  SplitViewPanel,
  SplitViewContent,
  SplitViewEmpty,
  SplitViewBack,
}
export type {
  SplitViewProps,
  SplitViewListProps,
  SplitViewItemProps,
  SplitViewContentProps,
  SplitViewChangeDetails,
}
