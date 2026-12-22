"use client"

import * as React from "react"
import { Check } from "lucide-react"
import { cn } from "@/lib/utils"
import { Meter, MeterTrack } from "@/components/ui/meter"
import { PasswordInput, type PasswordInputProps } from "@/components/ui/password-input"

export interface PasswordRule {
  id: string
  /** Shown in the checklist and reported to an agent. */
  label: string
  /**
   * Whether the value passes. Each result reaches an agent, so never test the value
   * against anything secret, such as the old password.
   */
  test: (value: string) => boolean
}

/** Letters and digits in any script count as such, so `é` is a letter, not a symbol. */
export const defaultPasswordRules: PasswordRule[] = [
  { id: "length", label: "12+ characters", test: (value) => value.length >= 12 },
  { id: "case", label: "Upper and lower case", test: (value) => /\p{Ll}/u.test(value) && /\p{Lu}/u.test(value) },
  { id: "number", label: "A number", test: (value) => /\p{Nd}/u.test(value) },
  { id: "symbol", label: "A symbol", test: (value) => /[^\p{L}\p{N}\s]/u.test(value) },
]

export interface PasswordStrengthProps extends Omit<PasswordInputProps, "className" | "style"> {
  /** The rules the checklist shows and the meter counts. */
  rules?: PasswordRule[]
  /** The words for each strength level, weakest first. */
  strengthLabels?: [string, string, string, string]
  /** The meter's accessible name. */
  meterLabel?: string
  /** The checklist's accessible name. */
  rulesLabel?: string
  /** Classes for the wrapper around the field, meter and checklist. */
  className?: string
  style?: React.CSSProperties
}

const LEVELS = ["weak", "fair", "good", "strong"] as const

const levelClass: Record<(typeof LEVELS)[number], string> = {
  weak: "bg-destructive",
  fair: "bg-warning",
  good: "bg-success/60",
  strong: "bg-success",
}

/**
 * 0 for an empty value, 4 only when every rule passes. Otherwise the share passed maps
 * onto weak, fair and good, so a missing rule never reads strong.
 */
function strengthLevel(value: string, passed: number, total: number) {
  if (!value || total === 0) return 0
  if (passed === total) return 4
  return Math.max(1, Math.min(3, Math.ceil((passed / total) * 3)))
}

/** A new-password field that checks the value against rules as it is typed. */
const PasswordStrength = React.forwardRef<HTMLInputElement, PasswordStrengthProps>(
  (
    {
      rules = defaultPasswordRules,
      strengthLabels = ["Weak", "Fair", "Good", "Strong"],
      meterLabel = "Password strength",
      rulesLabel = "Password requirements",
      className,
      style,
      value: valueProp,
      defaultValue,
      onValueChange,
      autoComplete = "new-password",
      agentHint,
      "aria-describedby": describedBy,
      ...props
    },
    ref
  ) => {
    const [uncontrolled, setUncontrolled] = React.useState(String(defaultValue ?? ""))
    const value = valueProp !== undefined ? String(valueProp) : uncontrolled
    const listId = React.useId()

    // A form reset puts the input back without a change event, so the count follows by hand.
    const input = React.useRef<HTMLInputElement | null>(null)
    const setRef = React.useCallback(
      (node: HTMLInputElement | null) => {
        input.current = node
        if (typeof ref === "function") ref(node)
        else if (ref) ref.current = node
      },
      [ref]
    )
    React.useEffect(() => {
      const form = input.current?.form
      if (!form) return
      const onReset = () => setUncontrolled(String(defaultValue ?? ""))
      form.addEventListener("reset", onReset)
      return () => form.removeEventListener("reset", onReset)
    }, [defaultValue])

    const results = rules.map((rule) => ({ rule, met: rule.test(value) }))
    const passed = results.filter((result) => result.met).length
    const level = strengthLevel(value, passed, rules.length)
    const levelName = level > 0 ? LEVELS[level - 1] : undefined
    const word = level > 0 ? strengthLabels[level - 1] : ""

    const metLabels = results.filter((r) => r.met).map((r) => r.rule.label)
    const unmetLabels = results.filter((r) => !r.met).map((r) => r.rule.label)
    const rulesHint = [
      metLabels.length > 0 && `Rules met: ${metLabels.join(", ")}.`,
      unmetLabels.length > 0 && `Rules not met: ${unmetLabels.join(", ")}.`,
    ]
      .filter(Boolean)
      .join(" ")

    const handleValueChange: PasswordStrengthProps["onValueChange"] = (next, details) => {
      onValueChange?.(next, details)
      if (details.isCanceled) return
      if (valueProp === undefined) setUncontrolled(next)
    }

    return (
      <div
        data-slot="password-strength"
        data-strength={levelName}
        className={cn("grid w-full gap-2.5", className)}
        style={style}
      >
        <PasswordInput
          ref={setRef}
          {...props}
          aria-describedby={rules.length > 0 ? [describedBy, listId].filter(Boolean).join(" ") : describedBy}
          value={valueProp}
          defaultValue={valueProp === undefined ? defaultValue : undefined}
          onValueChange={handleValueChange}
          autoComplete={autoComplete}
          agentHint={[agentHint, rulesHint].filter(Boolean).join(" ")}
        />
        {rules.length > 0 && (
          <>
            <Meter
              value={passed}
              min={0}
              max={rules.length}
              aria-label={meterLabel}
              getAriaValueText={() =>
                [word, `${passed} of ${rules.length} rules met`].filter(Boolean).join(", ")
              }
              className="gap-1.5"
            >
              <MeterTrack className="grid h-1 auto-cols-fr grid-flow-col gap-1 overflow-visible rounded-none bg-transparent">
                {results.map((_, index) => (
                  <span
                    key={index}
                    className={cn(
                      "h-full rounded-full bg-secondary transition-colors duration-[var(--motion-duration-base,200ms)] motion-reduce:transition-none",
                      index < passed && levelName && levelClass[levelName]
                    )}
                  />
                ))}
              </MeterTrack>
              <span aria-hidden className="min-h-4 text-right text-xs font-medium leading-4 text-foreground">
                {word}
              </span>
            </Meter>
            <ul id={listId} aria-label={rulesLabel} className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs">
              {results.map(({ rule, met }) => (
                <li
                  key={rule.id}
                  data-met={met ? "" : undefined}
                  className="group flex items-center gap-2 text-muted-foreground transition-colors data-[met]:text-foreground motion-reduce:transition-none"
                >
                  <span
                    aria-hidden
                    className="grid size-3.5 shrink-0 place-items-center rounded-full border border-input transition-colors group-data-[met]:border-success group-data-[met]:bg-success group-data-[met]:text-success-foreground motion-reduce:transition-none"
                  >
                    <Check
                      strokeWidth={3}
                      className="size-2.5 scale-50 opacity-0 transition-[transform,scale,opacity] duration-[var(--motion-duration-base,200ms)] ease-[var(--motion-ease-out,cubic-bezier(0.23,1,0.32,1))] group-data-[met]:scale-100 group-data-[met]:opacity-100 motion-reduce:transition-none"
                    />
                  </span>
                  <span className="sr-only">{met ? "Met: " : "Not met: "}</span>
                  {rule.label}
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    )
  }
)
PasswordStrength.displayName = "PasswordStrength"

export { PasswordStrength }
