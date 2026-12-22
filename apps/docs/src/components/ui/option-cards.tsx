"use client"

import * as React from "react"
import { createPortal } from "react-dom"
import { cn } from "@/lib/utils"
import { Listbox, ListboxItem, ListboxLabel, ListboxList, type ListboxProps } from "@/components/ui/listbox"

type OptionCardsLayout = "contrast" | "rows" | "spotlight"
type OptionCardsChangeDetails = Parameters<NonNullable<ListboxProps<unknown>["onValueChange"]>>[1]
type CardPart = "title" | "badge" | "description" | "price"

interface PanelSlots {
  price: HTMLElement | null
  badge: HTMLElement | null
  detail: HTMLElement | null
}

interface OptionCardsContextValue {
  layout: OptionCardsLayout
  value: unknown
  disabled: boolean
  panel: PanelSlots
  panelId: string
}

interface OptionCardContextValue {
  id: string
  selected: boolean
  disabled: boolean
  layout: OptionCardsLayout
  panel: PanelSlots
  register: (part: CardPart, mounted: boolean) => void
}

const OptionCardsContext = React.createContext<OptionCardsContextValue | null>(null)
const OptionCardContext = React.createContext<OptionCardContextValue | null>(null)

const useLayoutEffect = typeof window === "undefined" ? React.useEffect : React.useLayoutEffect

function useOptionCard(part: string): OptionCardContextValue {
  const card = React.useContext(OptionCardContext)
  if (!card) throw new Error(`${part} must be used inside OptionCard.`)
  return card
}

/** Tells the card a part is in it, so the option can be named and described by it. */
function usePart(card: OptionCardContextValue, part: CardPart, mounted: boolean) {
  const { register } = card
  useLayoutEffect(() => {
    if (!mounted) return
    register(part, true)
    return () => register(part, false)
  }, [register, part, mounted])
}

const NARROW = "(max-width: 639px)"

/** Whether the viewport is below `sm`, where contrast cards stack. Wide on the server. */
function useNarrow(): boolean {
  return React.useSyncExternalStore(
    (onChange) => {
      const query = window.matchMedia?.(NARROW)
      query?.addEventListener("change", onChange)
      return () => query?.removeEventListener("change", onChange)
    },
    () => Boolean(window.matchMedia?.(NARROW).matches),
    () => false
  )
}

const motion = "duration-[var(--motion-duration-base,200ms)] ease-[var(--motion-ease-out,cubic-bezier(0.23,1,0.32,1))]"

const listLayout: Record<OptionCardsLayout, string> = {
  contrast: "grid gap-2.5 sm:grid-cols-[repeat(auto-fit,minmax(10rem,1fr))]",
  rows: "grid grid-cols-1 gap-0.5",
  spotlight: "grid auto-cols-[minmax(0,1fr)] grid-flow-col gap-0.5 rounded-full bg-muted p-[3px]",
}

/** Widths past which a layout stops reading well. Override with `className`. */
const rootLayout: Record<OptionCardsLayout, string> = {
  contrast: "",
  rows: "w-full max-w-[420px]",
  spotlight: "w-full max-w-[360px]",
}

/** A selected card keeps its surface under the pointer, in light and dark. */
const raised =
  "data-[selected]:bg-background data-[selected]:hover:bg-background dark:data-[selected]:bg-secondary dark:data-[selected]:hover:bg-secondary"

const cardLayout: Record<OptionCardsLayout, string> = {
  contrast: cn(
    "flex flex-row flex-wrap content-start items-baseline gap-x-2 gap-y-1.5 bg-muted p-4 hover:bg-muted",
    raised,
    "data-[selected]:shadow-[0_1px_2px_rgb(0_0_0/0.06),0_12px_28px_-14px_rgb(0_0_0/0.3)]"
  ),
  rows: cn(
    "grid grid-cols-[auto_auto_1fr_auto] items-center gap-x-0 gap-y-0.5 px-3.5 py-3 hover:bg-muted",
    raised,
    "data-[selected]:shadow-[0_1px_2px_rgb(0_0_0/0.06),0_8px_20px_-12px_rgb(0_0_0/0.25)]"
  ),
  spotlight: cn(
    "min-w-0 justify-center rounded-full px-2.5 py-[7px] text-center text-muted-foreground hover:bg-transparent hover:text-foreground",
    raised,
    "data-[selected]:shadow-[0_1px_2px_rgb(0_0_0/0.1)]"
  ),
}

/** Unselected contrast cards fade their content, and lift it on hover. Disabled cards fade as a whole instead. */
const faded = (card: OptionCardContextValue) =>
  card.layout === "contrast" &&
  !card.selected &&
  !card.disabled &&
  "opacity-[.55] group-hover/option-card:opacity-[.85]"

interface OptionCardsProps<Value> extends Omit<React.ComponentPropsWithoutRef<"div">, "defaultValue" | "onChange"> {
  ref?: React.Ref<HTMLDivElement>
  /** Controlled value. */
  value?: Value | null
  /** Starting value when uncontrolled. */
  defaultValue?: Value | null
  /** Runs for people and agents. `details.cancel()` refuses the change. */
  onValueChange?: (value: Value, details: OptionCardsChangeDetails) => void
  /** How the cards are laid out. Rows move with the up and down arrows, the others with left and right. */
  layout?: OptionCardsLayout
  /** Names the cards. Without it, pass `aria-label`. */
  label?: React.ReactNode
  disabled?: boolean
}

/** Holds the value itself so a `null` from Listbox, a deselect, never reaches the caller. */
function useHeldValue<Value>(
  valueProp: Value | null | undefined,
  defaultValue: Value | null | undefined,
  onValueChange: OptionCardsProps<Value>["onValueChange"]
) {
  const controlled = valueProp !== undefined
  const [inner, setInner] = React.useState<Value | null>(defaultValue ?? null)
  const change = (next: Value | null, details: OptionCardsChangeDetails) => {
    if (next == null) return
    onValueChange?.(next, details)
    if (!details.isCanceled && !controlled) setInner(next)
  }
  return [controlled ? valueProp : inner, change] as const
}

interface SpotlightPanelProps {
  id: string
  slots: Record<keyof PanelSlots, (node: HTMLElement | null) => void>
}

/** Fixed slots the selected card's price, badge and detail portal into, in that order. */
function SpotlightPanel({ id, slots }: SpotlightPanelProps) {
  return (
    <div id={id} data-slot="option-cards-panel" className="flex flex-col items-center pt-7 text-center">
      <div ref={slots.price} />
      <div ref={slots.badge} className="mt-2 min-h-[18px] text-xs text-muted-foreground" />
      <div ref={slots.detail} className="mt-3.5 text-[13px]" />
    </div>
  )
}

/**
 * A single-choice listbox of cards that selects as focus moves, like a radio group.
 * Holds the value, so a selected card stays selected: moving onto a disabled card or
 * clicking the selected one changes nothing.
 */
function OptionCards<Value>({
  value: valueProp,
  defaultValue,
  onValueChange,
  layout = "contrast",
  label,
  disabled,
  className,
  children,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  ...props
}: OptionCardsProps<Value>) {
  const [value, change] = useHeldValue(valueProp, defaultValue, onValueChange)
  const [price, setPrice] = React.useState<HTMLElement | null>(null)
  const [badge, setBadge] = React.useState<HTMLElement | null>(null)
  const [detail, setDetail] = React.useState<HTMLElement | null>(null)
  const panel = React.useMemo(() => ({ price, badge, detail }), [price, badge, detail])
  const slots = React.useMemo(() => ({ price: setPrice, badge: setBadge, detail: setDetail }), [])
  const panelId = `${React.useId()}-panel`
  const context = React.useMemo(
    () => ({ layout, value, disabled: Boolean(disabled), panel, panelId }),
    [layout, value, disabled, panel, panelId]
  )
  const narrow = useNarrow()
  const vertical = layout === "rows" || (layout === "contrast" && narrow)

  return (
    <OptionCardsContext.Provider value={context}>
      <Listbox<Value>
        value={value}
        onValueChange={change}
        activateOnFocus
        orientation={vertical ? "vertical" : "horizontal"}
        disabled={disabled}
      >
        <div data-slot="option-cards" data-layout={layout} className={cn("flex flex-col", rootLayout[layout], className)} {...props}>
          {label != null && <ListboxLabel className="mb-2 text-[13px]">{label}</ListboxLabel>}
          <ListboxList
            {...(ariaLabel !== undefined && { "aria-label": ariaLabel })}
            {...(ariaLabelledBy !== undefined && { "aria-labelledby": ariaLabelledBy })}
            className={cn(
              "rounded-md border-0 bg-transparent p-0 data-[orientation=horizontal]:overflow-visible",
              listLayout[layout]
            )}
          >
            {children}
          </ListboxList>
          {layout === "spotlight" && <SpotlightPanel id={panelId} slots={slots} />}
        </div>
      </Listbox>
    </OptionCardsContext.Provider>
  )
}

const OptionCardIndicator = React.forwardRef<HTMLSpanElement, React.ComponentPropsWithoutRef<"span">>(
  ({ className, ...props }, ref) => {
    const card = useOptionCard("OptionCardIndicator")
    if (card.layout === "spotlight") return null
    return (
      <span
        ref={ref}
        aria-hidden
        data-slot="option-card-indicator"
        data-selected={card.selected ? "" : undefined}
        className={cn(
          "grid h-4 w-4 shrink-0 place-items-center rounded-full border border-input bg-background",
          "data-[selected]:border-foreground",
          card.layout === "contrast" ? "order-2 ml-auto self-center" : "col-start-1 row-span-2 row-start-1 mr-3.5",
          className
        )}
        {...props}
      >
        {card.selected && <span className="h-2 w-2 rounded-full bg-foreground" />}
      </span>
    )
  }
)
OptionCardIndicator.displayName = "OptionCardIndicator"

type OptionCardProps = Omit<React.ComponentPropsWithoutRef<typeof ListboxItem>, "showIndicator"> & {
  /** Renders the radio dot. Spotlight never shows it. */
  readonly showIndicator?: boolean
}

const OptionCard = React.forwardRef<React.ComponentRef<typeof ListboxItem>, OptionCardProps>(
  ({ className, children, showIndicator = true, ...props }, ref) => {
    const root = React.useContext(OptionCardsContext)
    if (!root) throw new Error("OptionCard must be used inside OptionCards.")
    const id = React.useId()
    const [parts, setParts] = React.useState<Partial<Record<CardPart, boolean>>>({})
    const register = React.useCallback((part: CardPart, mounted: boolean) => {
      setParts((prev) => (prev[part] === mounted ? prev : { ...prev, [part]: mounted }))
    }, [])
    const selected = root.value !== null && Object.is(root.value, props.value)
    const disabled = root.disabled || Boolean(props.disabled)
    const card = React.useMemo(
      () => ({ id, selected, disabled, layout: root.layout, panel: root.panel, register }),
      [id, selected, disabled, root.layout, root.panel, register]
    )
    const described = (["badge", "description", "price"] as const).filter((p) => parts[p]).map((p) => `${id}-${p}`)
    if (root.layout === "spotlight" && selected) described.push(root.panelId)

    return (
      <OptionCardContext.Provider value={card}>
        <ListboxItem
          ref={ref}
          data-slot="option-card"
          aria-labelledby={parts.title ? `${id}-title` : undefined}
          aria-describedby={described.length ? described.join(" ") : undefined}
          showIndicator={false}
          className={cn(
            "group/option-card relative cursor-pointer rounded-md text-sm text-foreground",
            "transition-[background-color,box-shadow,color,transform] active:scale-[.985]",
            "data-[selected]:text-foreground",
            motion,
            cardLayout[root.layout],
            className
          )}
          {...props}
        >
          {showIndicator && <OptionCardIndicator />}
          {children}
        </ListboxItem>
      </OptionCardContext.Provider>
    )
  }
)
OptionCard.displayName = "OptionCard"

const OptionCardTitle = React.forwardRef<HTMLDivElement, React.ComponentPropsWithoutRef<"div">>(
  ({ className, ...props }, ref) => {
    const card = useOptionCard("OptionCardTitle")
    usePart(card, "title", true)
    return (
      <div
        ref={ref}
        id={`${card.id}-title`}
        data-slot="option-card-title"
        className={cn(
          "transition-opacity",
          motion,
          card.layout === "spotlight" ? "truncate text-[13px] font-medium" : "text-sm font-semibold",
          card.layout === "rows" && "col-start-2 row-start-1",
          faded(card),
          className
        )}
        {...props}
      />
    )
  }
)
OptionCardTitle.displayName = "OptionCardTitle"

const OptionCardDescription = React.forwardRef<HTMLDivElement, React.ComponentPropsWithoutRef<"div">>(
  ({ className, ...props }, ref) => {
    const card = useOptionCard("OptionCardDescription")
    const shown = card.layout !== "spotlight"
    usePart(card, "description", shown)
    if (!shown) return null
    return (
      <div
        ref={ref}
        id={`${card.id}-description`}
        data-slot="option-card-description"
        className={cn(
          "text-xs text-muted-foreground transition-opacity",
          motion,
          card.layout === "contrast" ? "order-4 basis-full" : "col-span-2 col-start-2 row-start-2",
          faded(card),
          className
        )}
        {...props}
      />
    )
  }
)
OptionCardDescription.displayName = "OptionCardDescription"

/**
 * A part the spotlight panel lifts out of the selected card. In the other layouts it
 * renders in place; in spotlight it renders in the panel for the selected card only.
 */
function useLifted(part: "price" | "badge", name: string) {
  const card = useOptionCard(name)
  const spotlight = card.layout === "spotlight"
  usePart(card, part, !spotlight)
  return { card, spotlight, target: panelTarget(card, part) }
}

function panelTarget(card: OptionCardContextValue, part: keyof PanelSlots): HTMLElement | null {
  return card.layout === "spotlight" && card.selected ? card.panel[part] : null
}

const OptionCardPrice = React.forwardRef<HTMLDivElement, React.ComponentPropsWithoutRef<"div">>(
  ({ className, ...props }, ref) => {
    const { card, spotlight, target } = useLifted("price", "OptionCardPrice")
    const element = (
      <div
        ref={ref}
        id={spotlight ? undefined : `${card.id}-price`}
        data-slot="option-card-price"
        className={cn(
          "font-serif [&_small]:font-sans [&_small]:text-xs [&_small]:text-muted-foreground",
          !spotlight && "transition-opacity",
          !spotlight && motion,
          spotlight && "text-[56px] leading-none [&_small]:text-[13px]",
          card.layout === "contrast" && "order-3 mt-[18px] basis-full text-[32px] leading-none",
          card.layout === "rows" && "col-start-4 row-span-2 row-start-1 ml-3.5 text-right text-[26px] leading-none",
          faded(card),
          className
        )}
        {...props}
      />
    )
    if (!spotlight) return element
    return target ? createPortal(element, target) : null
  }
)
OptionCardPrice.displayName = "OptionCardPrice"

const OptionCardBadge = React.forwardRef<HTMLSpanElement, React.ComponentPropsWithoutRef<"span">>(
  ({ className, ...props }, ref) => {
    const { card, spotlight, target } = useLifted("badge", "OptionCardBadge")
    const element = (
      <span
        ref={ref}
        id={spotlight ? undefined : `${card.id}-badge`}
        data-slot="option-card-badge"
        className={cn(
          "text-xs font-normal text-muted-foreground",
          !spotlight && "transition-opacity",
          !spotlight && motion,
          card.layout === "contrast" && "order-1",
          card.layout === "rows" && "col-start-3 row-start-1 ml-2 justify-self-start",
          faded(card),
          className
        )}
        {...props}
      />
    )
    if (!spotlight) return element
    return target ? createPortal(element, target) : null
  }
)
OptionCardBadge.displayName = "OptionCardBadge"

/**
 * Extra content shown only in the spotlight layout, in the panel below the cards, for
 * the selected card. Renders nothing in the other layouts.
 */
const OptionCardDetail = React.forwardRef<HTMLDivElement, React.ComponentPropsWithoutRef<"div">>(
  ({ className, ...props }, ref) => {
    const target = panelTarget(useOptionCard("OptionCardDetail"), "detail")
    if (!target) return null
    return createPortal(
      <div ref={ref} data-slot="option-card-detail" className={cn("grid gap-1", className)} {...props} />,
      target
    )
  }
)
OptionCardDetail.displayName = "OptionCardDetail"

export {
  OptionCards,
  OptionCard,
  OptionCardIndicator,
  OptionCardTitle,
  OptionCardDescription,
  OptionCardPrice,
  OptionCardBadge,
  OptionCardDetail,
}
export type { OptionCardsProps, OptionCardsLayout, OptionCardsChangeDetails }
