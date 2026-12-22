"use client"

import * as React from "react"
import { cn } from "@/lib/utils"
import { ChevronLeft } from "lucide-react"
import { isAgentChange, useAgentControl, useMergedRef } from "@/components/ui/agent"
import { Listbox, ListboxItem, ListboxList, type ListboxProps } from "@/components/ui/listbox"

type ListDetailChangeDetails = Parameters<NonNullable<ListboxProps<string>["onValueChange"]>>[1]

/** Below the `md` breakpoint one pane shows at a time: the list, or the detail it opened. */
type ListDetailView = "list" | "detail"

interface ListDetailContextValue {
  value: string | null
  view: ListDetailView
  /** Builds the id of a part that belongs to the item with this value. */
  idFor: (value: string, part: string) => string
  open: (value: string) => void
  back: () => void
  list: React.MutableRefObject<HTMLElement | null>
  panel: React.MutableRefObject<HTMLDivElement | null>
}

const ListDetailContext = React.createContext<ListDetailContextValue | null>(null)
const ListDetailItemContext = React.createContext<string | null>(null)

function useListDetail(part: string): ListDetailContextValue {
  const context = React.useContext(ListDetailContext)
  if (!context) throw new Error(`${part} must be used inside ListDetail.`)
  return context
}

const useIsomorphicLayoutEffect = typeof window === "undefined" ? React.useEffect : React.useLayoutEffect

interface ListDetailProps extends Omit<React.ComponentPropsWithoutRef<"div">, "defaultValue" | "onChange"> {
  /** The selected item's value. Use with `onValueChange` to control it. */
  value?: string | null
  /** The item selected on first render when uncontrolled. */
  defaultValue?: string | null
  /** Runs for people and agents. `details.cancel()` refuses the change. */
  onValueChange?: (value: string | null, details: ListDetailChangeDetails) => void
  /** Moving focus with the arrow keys, Home, End or typeahead opens the item. */
  activateOnFocus?: boolean
  /** Blocks people and agents. */
  disabled?: boolean
}

/**
 * A single-select Listbox beside a pane that shows the selected item. On narrow screens
 * the two panes take turns: pressing an item opens its detail, and ListDetailBack
 * returns to the list.
 */
const ListDetail = React.forwardRef<HTMLDivElement, ListDetailProps>(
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
    const view: ListDetailView = opened !== null && opened === value ? "detail" : "list"
    const focusOn = React.useRef<ListDetailView | null>(null)
    const list = React.useRef<HTMLElement | null>(null)
    const panel = React.useRef<HTMLDivElement | null>(null)
    const id = React.useId()

    const change = (next: string | null, details: ListDetailChangeDetails) => {
      onValueChange?.(next, details)
      if (details.isCanceled) return
      if (!controlled) setInner(next)
      // An agent opening an item shows it, so the person sees what it opened.
      if (isAgentChange(details)) setOpened(next)
    }

    const context = React.useMemo<ListDetailContextValue>(
      () => ({
        value,
        view,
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
      [value, view, id]
    )

    // Focus follows the pane that replaced the one holding it. When both panes show, it stays.
    useIsomorphicLayoutEffect(() => {
      const target = focusOn.current
      focusOn.current = null
      if (!target || target !== view) return
      const listElement = list.current
      if (target === "detail") {
        if (!listElement || getComputedStyle(listElement).display !== "none") return
        panel.current?.querySelector<HTMLElement>('[data-slot="list-detail-content"]')?.focus()
      } else {
        listElement?.querySelector<HTMLElement>('[role="option"][tabindex="0"]')?.focus()
      }
    }, [view])

    return (
      <ListDetailContext.Provider value={context}>
        <Listbox<string>
          value={value}
          onValueChange={change}
          activateOnFocus={activateOnFocus}
          disabled={disabled}
        >
          <div
            ref={ref}
            data-slot="list-detail"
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
      </ListDetailContext.Provider>
    )
  }
)
ListDetail.displayName = "ListDetail"

type ListDetailListProps = React.ComponentPropsWithoutRef<typeof ListboxList>

/** The listbox. Name it with `aria-label`; the agent finds it by that name. */
const ListDetailList = React.forwardRef<React.ComponentRef<typeof ListboxList>, ListDetailListProps>(
  ({ className, ...props }, ref) => {
    const { view, list } = useListDetail("ListDetailList")
    return (
      <ListboxList
        ref={useMergedRef(ref, list)}
        data-slot="list-detail-list"
        data-view={view}
        className={cn(
          "min-h-0 overflow-y-auto rounded-none border-0 bg-transparent p-1 md:border-r md:border-border",
          "data-[view=detail]:hidden md:data-[view=detail]:flex",
          className
        )}
        {...props}
      />
    )
  }
)
ListDetailList.displayName = "ListDetailList"

type ListDetailItemProps = Omit<React.ComponentPropsWithoutRef<typeof ListboxItem>, "value" | "showIndicator"> & {
  /** Identifies the item and the ListDetailContent it opens. */
  value: string
}

/**
 * One item. Its title names it, for screen readers and agents; its preview and meta
 * describe it. Pass `label` when typeahead should match something other than its text.
 */
const ListDetailItem = React.forwardRef<React.ComponentRef<typeof ListboxItem>, ListDetailItemProps>(
  ({ className, value, onClick, ...props }, ref) => {
    const { idFor, open } = useListDetail("ListDetailItem")
    return (
      <ListDetailItemContext.Provider value={value}>
        <ListboxItem
          ref={ref}
          value={value}
          showIndicator={false}
          data-slot="list-detail-item"
          aria-labelledby={idFor(value, "title")}
          aria-describedby={`${idFor(value, "preview")} ${idFor(value, "meta")}`}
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
      </ListDetailItemContext.Provider>
    )
  }
)
ListDetailItem.displayName = "ListDetailItem"

function useItemPart(part: string, name: string): string {
  const { idFor } = useListDetail(name)
  const value = React.useContext(ListDetailItemContext)
  if (value === null) throw new Error(`${name} must be used inside ListDetailItem.`)
  return idFor(value, part)
}

/** The item's name: a sender, a title. It also names the detail pane while the item is open. */
const ListDetailItemTitle = React.forwardRef<HTMLSpanElement, React.ComponentPropsWithoutRef<"span">>(
  ({ className, ...props }, ref) => (
    <span
      ref={ref}
      id={useItemPart("title", "ListDetailItemTitle")}
      data-slot="list-detail-item-title"
      className={cn("truncate text-sm font-medium [grid-area:title]", className)}
      {...props}
    />
  )
)
ListDetailItemTitle.displayName = "ListDetailItemTitle"

/** One line of the item's content, cut short with an ellipsis. */
const ListDetailItemPreview = React.forwardRef<HTMLSpanElement, React.ComponentPropsWithoutRef<"span">>(
  ({ className, ...props }, ref) => (
    <span
      ref={ref}
      id={useItemPart("preview", "ListDetailItemPreview")}
      data-slot="list-detail-item-preview"
      className={cn("truncate text-xs text-muted-foreground [grid-area:preview]", className)}
      {...props}
    />
  )
)
ListDetailItemPreview.displayName = "ListDetailItemPreview"

/** Sits beside the title: a time, a count, an unread mark. */
const ListDetailItemMeta = React.forwardRef<HTMLSpanElement, React.ComponentPropsWithoutRef<"span">>(
  ({ className, ...props }, ref) => (
    <span
      ref={ref}
      id={useItemPart("meta", "ListDetailItemMeta")}
      data-slot="list-detail-item-meta"
      className={cn(
        "flex items-center gap-1.5 justify-self-end whitespace-nowrap text-xs tabular-nums text-muted-foreground [grid-area:meta]",
        className
      )}
      {...props}
    />
  )
)
ListDetailItemMeta.displayName = "ListDetailItemMeta"

/** The pane beside the list. Holds ListDetailBack, each ListDetailContent and ListDetailEmpty. */
const ListDetailPanel = React.forwardRef<HTMLDivElement, React.ComponentPropsWithoutRef<"div">>(
  ({ className, ...props }, ref) => {
    const { view, panel } = useListDetail("ListDetailPanel")
    return (
      <div
        ref={useMergedRef(ref, panel)}
        data-slot="list-detail-panel"
        data-view={view}
        className={cn(
          "flex min-h-0 flex-col overflow-y-auto",
          "data-[view=list]:hidden md:data-[view=list]:flex",
          className
        )}
        {...props}
      />
    )
  }
)
ListDetailPanel.displayName = "ListDetailPanel"

/** Text as a person reads it: blocks kept apart, and what assistive tech skips left out. */
function textOf(el: Element): string {
  const walker = el.ownerDocument.createTreeWalker(el, NodeFilter.SHOW_TEXT)
  const parts: string[] = []
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (!node.parentElement?.closest('[aria-hidden="true"]')) parts.push(node.nodeValue ?? "")
  }
  return parts.join(" ").replace(/\s+/g, " ").trim()
}

type ListDetailContentProps = React.ComponentPropsWithoutRef<"div"> & {
  /** The item this content belongs to. It renders only while that item is selected. */
  value: string
}

/**
 * An item's full content, rendered only while the item is selected. It is a region named
 * by the item's title, and the agent reads it as one: labelled by the title, its text as
 * the value, and any control inside it reported as `in` that item.
 */
const ListDetailContent = React.forwardRef<HTMLDivElement, ListDetailContentProps>(
  ({ className, value, ...props }, ref) => {
    const { value: selected, idFor } = useListDetail("ListDetailContent")
    const element = React.useRef<HTMLDivElement | null>(null)
    const mergedRef = useMergedRef(ref, element)

    useAgentControl(() => {
      const el = element.current
      if (!el) return null
      return { kind: "region", element: el, value: textOf(el) || undefined, actions: {} }
    })

    if (selected !== value) return null
    return (
      <div
        ref={mergedRef}
        role="region"
        aria-labelledby={idFor(value, "title")}
        tabIndex={0}
        data-slot="list-detail-content"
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
ListDetailContent.displayName = "ListDetailContent"

/** Shows while nothing is selected. */
const ListDetailEmpty = React.forwardRef<HTMLDivElement, React.ComponentPropsWithoutRef<"div">>(
  ({ className, ...props }, ref) => {
    const { value } = useListDetail("ListDetailEmpty")
    if (value !== null) return null
    return (
      <div
        ref={ref}
        data-slot="list-detail-empty"
        className={cn(
          "flex flex-1 flex-col items-center justify-center gap-1.5 p-6 text-center text-sm text-muted-foreground",
          className
        )}
        {...props}
      />
    )
  }
)
ListDetailEmpty.displayName = "ListDetailEmpty"

/** Returns from the detail to the list on narrow screens. Hidden from `md` up, where both show. */
const ListDetailBack = React.forwardRef<HTMLButtonElement, React.ComponentPropsWithoutRef<"button">>(
  ({ className, children, onClick, ...props }, ref) => {
    const { back } = useListDetail("ListDetailBack")
    return (
      <button
        ref={ref}
        type="button"
        data-slot="list-detail-back"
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
ListDetailBack.displayName = "ListDetailBack"

export {
  ListDetail,
  ListDetailList,
  ListDetailItem,
  ListDetailItemTitle,
  ListDetailItemPreview,
  ListDetailItemMeta,
  ListDetailPanel,
  ListDetailContent,
  ListDetailEmpty,
  ListDetailBack,
}
export type {
  ListDetailProps,
  ListDetailListProps,
  ListDetailItemProps,
  ListDetailContentProps,
  ListDetailChangeDetails,
}
