"use client"

import * as React from "react"
import { PasswordFieldPreview as PasswordField } from "@base-ui/react/password-field"
import { animate, motion, MotionConfigContext, useMotionValue, useReducedMotion, useTransform } from "motion/react"
import { Eye, EyeOff } from "lucide-react"
import { cn } from "@/lib/utils"
import { useAgentControl, useHasAgent, useMergedRef } from "@/components/ui/agent"

const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1]

/** Letting go always unwinds quickly, however long the hold was. */
const UNWIND = { duration: 0.2, ease: EASE_OUT }

/** Honours an app-level `<MotionConfig reducedMotion>` as well as the OS setting. */
function useReducedMotionConfig() {
  const config = React.useContext(MotionConfigContext)
  const prefersReduced = useReducedMotion()
  if (config.reducedMotion === "always") return true
  if (config.reducedMotion === "never") return false
  return prefersReduced
}

type InputProps = PasswordField.Input.Props

export interface HoldToRevealProps
  extends Omit<InputProps, "className" | "style" | "render" | "value" | "defaultValue" | "onValueChange" | "readOnly" | "type"> {
  /** The secret, shown masked. */
  value: string
  /** Milliseconds the toggle must be held before the secret shows. */
  duration?: number
  /** Runs when the secret shows and when it hides again. */
  onRevealedChange?: (revealed: boolean) => void
  /** The toggle's accessible name. */
  toggleLabel?: string
  /** Read to assistive tech, which cannot see that the toggle is held. */
  holdHint?: string
  disabled?: boolean
  /** Classes for the box that holds the input and the toggle. */
  className?: string
  inputClassName?: string
  style?: React.CSSProperties
}

/** Shows while held: the ring fills over `duration`, then the secret shows until release. */
function useHoldReveal({
  duration,
  disabled,
  reducedMotion,
  onRevealedChange,
}: {
  duration: number
  disabled: boolean | undefined
  reducedMotion: boolean | null
  onRevealedChange: HoldToRevealProps["onRevealedChange"]
}) {
  const progress = useMotionValue(0)
  const animation = React.useRef<ReturnType<typeof animate> | null>(null)
  const holding = React.useRef(false)
  const [revealed, setRevealed] = React.useState(false)
  const [isHolding, setIsHolding] = React.useState(false)

  const onChange = React.useRef(onRevealedChange)
  React.useEffect(() => {
    onChange.current = onRevealedChange
  })
  React.useEffect(() => () => animation.current?.stop(), [])

  const shown = React.useRef(false)
  const reveal = React.useCallback((next: boolean) => {
    if (shown.current === next) return
    shown.current = next
    setRevealed(next)
    onChange.current?.(next)
  }, [])

  const start = React.useCallback(() => {
    if (disabled || holding.current) return
    holding.current = true
    setIsHolding(true)
    animation.current?.stop()
    // Reduced motion keeps the hold: the ring is the only sign of how long is left.
    // Resume from where the ring is, so a quick re-press is not sent back to zero.
    const remaining = (1 - progress.get()) * duration
    animation.current = animate(progress, 1, {
      duration: remaining / 1000,
      ease: "linear",
      onComplete: () => {
        if (holding.current) reveal(true)
      },
    })
  }, [disabled, duration, progress, reveal])

  const release = React.useCallback(() => {
    if (!holding.current) return
    holding.current = false
    setIsHolding(false)
    animation.current?.stop()
    if (reducedMotion) progress.set(0)
    else animation.current = animate(progress, 0, UNWIND)
    reveal(false)
  }, [progress, reducedMotion, reveal])

  // A secret left showing because the field was disabled mid-hold is not a state anyone chose.
  React.useEffect(() => {
    if (disabled) release()
  }, [disabled, release])

  return { progress, revealed, isHolding, start, release }
}

function holdHandlers(start: () => void, release: () => void) {
  const isHoldKey = (key: string) => key === " " || key === "Enter"
  return {
    onPointerDown: (event: React.PointerEvent<HTMLButtonElement>) => {
      if (event.button !== 0) return
      event.currentTarget.setPointerCapture(event.pointerId)
      start()
    },
    onPointerUp: release,
    onPointerCancel: release,
    onLostPointerCapture: release,
    onKeyDown: (event: React.KeyboardEvent<HTMLButtonElement>) => {
      if (!isHoldKey(event.key)) return
      event.preventDefault()
      if (!event.repeat) start()
    },
    onKeyUp: (event: React.KeyboardEvent<HTMLButtonElement>) => {
      if (isHoldKey(event.key)) release()
    },
    onBlur: release,
  }
}

const fieldClass = cn(
  "border-input dark:bg-input/30 flex h-9 w-full min-w-0 items-center rounded-md border bg-transparent shadow-xs transition-[color,background-color,box-shadow]",
  "has-[:focus-visible]:border-ring has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring/50",
  "data-[revealed]:bg-muted data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50",
  "motion-reduce:transition-none"
)

const indicatorClass = cn(
  "[grid-area:1/1] transition-[transform,scale,opacity] duration-[var(--motion-duration-fast,150ms)] ease-[var(--motion-ease-out,cubic-bezier(0.23,1,0.32,1))]",
  "data-[starting-style]:scale-75 data-[starting-style]:opacity-0 data-[ending-style]:scale-75 data-[ending-style]:opacity-0",
  "motion-reduce:transition-none"
)

/** The ring that closes around the eye while it is held. */
function HoldRing({ progress }: { progress: ReturnType<typeof useMotionValue<number>> }) {
  // A round cap paints a dot at zero length, which would read as a hold already begun.
  const opacity = useTransform(progress, (p) => (p > 0 ? 1 : 0))
  return (
    <svg aria-hidden viewBox="0 0 28 28" className="pointer-events-none absolute inset-0 size-full -rotate-90">
      <motion.circle
        cx={14}
        cy={14}
        r={12.5}
        fill="none"
        strokeWidth={1.75}
        strokeLinecap="round"
        pathLength={1}
        style={{ pathLength: progress, opacity }}
        className="stroke-foreground"
      />
    </svg>
  )
}

/**
 * A read-only secret, masked until the eye is pressed and held. The ring fills over
 * `duration`, the secret shows, and letting go hides it again. With reduced motion the
 * hold is the same length and the ring snaps back on release instead of unwinding.
 */
const HoldToReveal = React.forwardRef<HTMLInputElement, HoldToRevealProps>(
  (
    {
      value,
      duration = 400,
      onRevealedChange,
      toggleLabel = "Hold to reveal",
      holdHint = "Press and hold to show",
      disabled,
      className,
      inputClassName,
      style,
      ...props
    },
    ref
  ) => {
    const reducedMotion = useReducedMotionConfig()
    const { progress, revealed, isHolding, start, release } = useHoldReveal({
      duration,
      disabled,
      reducedMotion,
      onRevealedChange,
    })
    const element = React.useRef<HTMLInputElement>(null)
    const mergedRef = useMergedRef(ref, element)
    const hasAgent = useHasAgent()
    const hintId = React.useId()

    // An agent learns the field holds a secret. It is offered no action, and the value
    // is redacted even while a person holds it shown.
    useAgentControl(() => ({
      kind: "input",
      element: element.current,
      value: element.current?.value,
      secret: true,
      disabled,
      hint: "A secret. Its value is never reported.",
      actions: {},
    }))

    return (
      <PasswordField.Root revealed={revealed} disabled={disabled}>
        {/* Marks the field secret without a provider too: while held, the input is plain text. */}
        <PasswordField.Group
          data-slot="hold-to-reveal"
          data-agent-secret=""
          className={cn(fieldClass, className)}
          style={style}
        >
          <PasswordField.Input
            ref={mergedRef}
            value={value}
            readOnly
            autoComplete="off"
            // The value is in the DOM either way; this only stops password managers offering to save it.
            data-1p-ignore=""
            data-lpignore="true"
            data-bwignore=""
            className={cn(
              "h-full min-w-0 flex-1 bg-transparent px-3 py-1 font-mono text-sm tracking-wide outline-none disabled:cursor-not-allowed",
              inputClassName
            )}
            {...props}
          />
          <PasswordField.Toggle
            aria-label={toggleLabel}
            aria-describedby={hintId}
            data-agent-part={hasAgent ? "" : undefined}
            data-holding={isHolding ? "" : undefined}
            className={cn(
              "relative mr-1 inline-grid size-7 shrink-0 touch-none select-none place-items-center rounded-full text-muted-foreground outline-none transition-colors",
              "hover:text-foreground focus-visible:text-foreground data-[holding]:text-foreground",
              "disabled:pointer-events-none disabled:opacity-50"
            )}
            {...holdHandlers(start, release)}
          >
            <HoldRing progress={progress} />
            <PasswordField.ToggleIndicator match="off" className={indicatorClass}>
              <Eye className="size-4" />
            </PasswordField.ToggleIndicator>
            <PasswordField.ToggleIndicator match="on" className={indicatorClass}>
              <EyeOff className="size-4" />
            </PasswordField.ToggleIndicator>
            <span id={hintId} aria-hidden className="sr-only">
              {holdHint}
            </span>
          </PasswordField.Toggle>
        </PasswordField.Group>
      </PasswordField.Root>
    )
  }
)
HoldToReveal.displayName = "HoldToReveal"

export { HoldToReveal }
