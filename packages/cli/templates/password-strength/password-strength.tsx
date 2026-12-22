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
  test: (value: string) => boolean
}

export const defaultPasswordRules: PasswordRule[] = [
  { id: "length", label: "12+ characters", test: (value) => value.length >= 12 },
  { id: "case", label: "Upper and lower case", test: (value) => /[a-z]/.test(value) && /[A-Z]/.test(value) },
  { id: "number", label: "A number", test: (value) => /\d/.test(value) },
  { id: "symbol", label: "A symbol", test: (value) => /[^A-Za-z0-9\s]/.test(value) },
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
  good: "bg-warning",
  strong: "bg-success",
}

/** From 0 for an empty value to 4 when every rule passes. Anything typed is at least weak. */
function strengthLevel(value: string, passed: number, total: number) {
  if (!value) return 0
  if (total === 0) return 4
  return Math.max(1, Math.ceil((passed / total) * 4))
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
      ...props
    },
    ref
  ) => {
    const [uncontrolled, setUncontrolled] = React.useState(String(defaultValue ?? ""))
    const value = valueProp !== undefined ? String(valueProp) : uncontrolled

    const results = rules.map((rule) => ({ rule, met: rule.test(value) }))
    const passed = results.filter((result) => result.met).length
    const level = strengthLevel(value, passed, rules.length)
    const levelName = level > 0 ? LEVELS[level - 1] : undefined
    const word = level > 0 ? strengthLabels[level - 1] : ""
    const filled = value ? Math.max(passed, 1) : 0
    const segments = Math.max(rules.length, 1)

    const met = results.filter((r) => r.met).map((r) => r.rule.label)
    const unmet = results.filter((r) => !r.met).map((r) => r.rule.label)
    const rulesHint = [
      met.length > 0 && `Rules met: ${met.join(", ")}.`,
      unmet.length > 0 && `Rules not met: ${unmet.join(", ")}.`,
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
          ref={ref}
          {...props}
          value={valueProp}
          defaultValue={valueProp === undefined ? defaultValue : undefined}
          onValueChange={handleValueChange}
          autoComplete={autoComplete}
          agentHint={[agentHint, rulesHint].filter(Boolean).join(" ")}
        />
        <Meter
          value={passed}
          min={0}
          max={segments}
          aria-label={meterLabel}
          getAriaValueText={() =>
            [word, `${passed} of ${rules.length} rules met`].filter(Boolean).join(", ")
          }
          className="gap-1.5"
        >
          <MeterTrack className="grid h-1 auto-cols-fr grid-flow-col gap-1 overflow-visible rounded-none bg-transparent">
            {Array.from({ length: segments }, (_, index) => (
              <span
                key={index}
                className={cn(
                  "h-full rounded-full bg-secondary transition-colors duration-[var(--motion-duration-base,200ms)] motion-reduce:transition-none",
                  index < filled && levelName && levelClass[levelName]
                )}
              />
            ))}
          </MeterTrack>
          <span aria-hidden className="min-h-4 text-right text-xs font-medium leading-4 text-foreground">
            {word}
          </span>
        </Meter>
        <ul aria-label={rulesLabel} className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs">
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
      </div>
    )
  }
)
PasswordStrength.displayName = "PasswordStrength"

export { PasswordStrength }
