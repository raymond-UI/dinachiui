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

type RuleResult = { rule: PasswordRule; met: boolean }
type LevelName = (typeof LEVELS)[number]

/** What the rules make of the value: the results, how many passed, and the level's name and word. */
function assess(rules: PasswordRule[], value: string, strengthLabels: readonly string[]) {
  const results: RuleResult[] = rules.map((rule) => ({ rule, met: rule.test(value) }))
  const passed = results.filter((result) => result.met).length
  const level = strengthLevel(value, passed, rules.length)
  if (level === 0) return { results, passed, levelName: undefined, word: "" }
  return { results, passed, levelName: LEVELS[level - 1] as LevelName, word: strengthLabels[level - 1] }
}

/** The checklist as the agent hears it. */
function describeRules(results: RuleResult[]) {
  const labels = (met: boolean) => results.filter((r) => r.met === met).map((r) => r.rule.label)
  const metLabels = labels(true)
  const unmetLabels = labels(false)
  return [
    metLabels.length > 0 && `Rules met: ${metLabels.join(", ")}.`,
    unmetLabels.length > 0 && `Rules not met: ${unmetLabels.join(", ")}.`,
  ]
    .filter(Boolean)
    .join(" ")
}

function joinPresent(parts: Array<string | undefined>, separator: string) {
  return parts.filter(Boolean).join(separator)
}

/** Keeps the uncontrolled value, and puts it back when the form resets, which fires no change event. */
function useStrengthValue(
  ref: React.ForwardedRef<HTMLInputElement>,
  valueProp: PasswordStrengthProps["value"],
  defaultValue: PasswordStrengthProps["defaultValue"]
) {
  const [uncontrolled, setUncontrolled] = React.useState(String(defaultValue ?? ""))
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
  const value = valueProp !== undefined ? String(valueProp) : uncontrolled
  return { value, setUncontrolled, setRef }
}

interface StrengthMeterProps {
  label: string
  passed: number
  total: number
  word: string
  levelName: LevelName | undefined
}

function StrengthMeter({ label, passed, total, word, levelName }: StrengthMeterProps) {
  const fill = levelName && levelClass[levelName]
  return (
    <Meter
      value={passed}
      min={0}
      max={total}
      aria-label={label}
      getAriaValueText={() => joinPresent([word, `${passed} of ${total} rules met`], ", ")}
      className="gap-1.5"
    >
      <MeterTrack className="grid h-1 auto-cols-fr grid-flow-col gap-1 overflow-visible rounded-none bg-transparent">
        {Array.from({ length: total }, (_, index) => (
          <span
            key={index}
            className={cn(
              "h-full rounded-full bg-secondary transition-colors duration-[var(--motion-duration-base,200ms)] motion-reduce:transition-none",
              index < passed && fill
            )}
          />
        ))}
      </MeterTrack>
      <span aria-hidden className="min-h-4 text-right text-xs font-medium leading-4 text-foreground">
        {word}
      </span>
    </Meter>
  )
}

function RuleList({ id, label, results }: { id: string; label: string; results: RuleResult[] }) {
  return (
    <ul id={id} aria-label={label} className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs">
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
  )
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
    const { value, setUncontrolled, setRef } = useStrengthValue(ref, valueProp, defaultValue)
    const listId = React.useId()
    const { results, passed, levelName, word } = assess(rules, value, strengthLabels)
    const hasRules = rules.length > 0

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
          aria-describedby={hasRules ? joinPresent([describedBy, listId], " ") : describedBy}
          value={valueProp}
          defaultValue={valueProp === undefined ? defaultValue : undefined}
          onValueChange={handleValueChange}
          autoComplete={autoComplete}
          agentHint={joinPresent([agentHint, describeRules(results)], " ")}
        />
        {hasRules && (
          <>
            <StrengthMeter label={meterLabel} passed={passed} total={rules.length} word={word} levelName={levelName} />
            <RuleList id={listId} label={rulesLabel} results={results} />
          </>
        )}
      </div>
    )
  }
)
PasswordStrength.displayName = "PasswordStrength"

export { PasswordStrength }
