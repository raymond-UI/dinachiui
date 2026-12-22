"use client"

import * as React from "react"
import { cn } from "@/lib/utils"
import { isAgentChange, useAgentControl, useHasAgent, useMergedRef } from "@/components/ui/agent"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { PasswordInput, type PasswordInputProps } from "@/components/ui/password-input"
import { Switch, SwitchThumb } from "@/components/ui/switch"

type ValueChange = NonNullable<PasswordInputProps["onValueChange"]>

export interface PasswordConfirmProps {
  /** The new password, controlled. */
  value?: string
  defaultValue?: string
  onValueChange?: ValueChange
  /** The confirmation, controlled. */
  confirmValue?: string
  defaultConfirmValue?: string
  onConfirmValueChange?: ValueChange
  /** Whether both passwords show as plain text. */
  revealed?: boolean
  defaultRevealed?: boolean
  /** Runs when the switch flips, and when the form submits (hides them) or resets. */
  onRevealedChange?: (revealed: boolean) => void
  label?: React.ReactNode
  confirmLabel?: React.ReactNode
  /** The switch's label. */
  revealLabel?: string
  /** Shown under the confirm field while the two differ. */
  mismatchMessage?: React.ReactNode
  /** Blocks the form submitting while the two differ. Turn off to check the match yourself. */
  requireMatch?: boolean
  name?: string
  confirmName?: string
  required?: boolean
  disabled?: boolean
  className?: string
  style?: React.CSSProperties
}

function useControllable(prop: string | undefined, initial: string | undefined) {
  const [own, setOwn] = React.useState(initial ?? "")
  return [prop ?? own, prop === undefined ? setOwn : undefined] as const
}

function useRevealed(prop: boolean | undefined, initial: boolean, onChange: ((revealed: boolean) => void) | undefined) {
  const [own, setOwn] = React.useState(initial)
  const revealed = prop ?? own
  const setRevealed = (next: boolean) => {
    if (next === revealed) return
    if (prop === undefined) setOwn(next)
    onChange?.(next)
  }
  return [revealed, setRevealed] as const
}

/**
 * An agent may only confirm a password it wrote, and may not rewrite the password against
 * a confirmation a person typed. Otherwise the mismatch error would tell it whether a
 * guess equals what a person typed.
 */
function agentMayWriteConfirm(next: string, password: string, passwordByAgent: boolean) {
  return next === "" || password === "" || passwordByAgent
}

type PairOptions = Pick<
  PasswordConfirmProps,
  "value" | "defaultValue" | "onValueChange" | "confirmValue" | "defaultConfirmValue" | "onConfirmValueChange"
>

/** Both values, their change handlers with the agent guard, and whether confirm was left. */
function usePasswordPair(options: PairOptions) {
  const [password, setPassword] = useControllable(options.value, options.defaultValue)
  const [confirm, setConfirm] = useControllable(options.confirmValue, options.defaultConfirmValue)
  const [touched, setTouched] = React.useState(false)
  const passwordByAgent = React.useRef(false)
  const confirmByPerson = React.useRef(Boolean(options.defaultConfirmValue))

  const handlePassword: ValueChange = (next, details) => {
    const agent = isAgentChange(details)
    if (agent && confirmByPerson.current) return details.cancel()
    options.onValueChange?.(next, details)
    if (details.isCanceled) return
    passwordByAgent.current = agent
    setPassword?.(next)
  }

  const handleConfirm: ValueChange = (next, details) => {
    const agent = isAgentChange(details)
    if (agent && !agentMayWriteConfirm(next, password, passwordByAgent.current)) return details.cancel()
    options.onConfirmValueChange?.(next, details)
    if (details.isCanceled) return
    confirmByPerson.current = !agent && next !== ""
    setConfirm?.(next)
    // An agent never leaves the field, so its write counts as finished.
    setTouched((was) => was || agent)
  }

  const reset = () => {
    setPassword?.(options.defaultValue ?? "")
    setConfirm?.(options.defaultConfirmValue ?? "")
    setTouched(false)
    passwordByAgent.current = false
    confirmByPerson.current = Boolean(options.defaultConfirmValue)
  }

  return { password, confirm, touched, setTouched, handlePassword, handleConfirm, reset }
}

/** Listens for the input's form submitting and resetting. */
function useFormEvents(input: React.RefObject<HTMLInputElement | null>, onSubmit: () => void, onReset: () => void) {
  const handlers = React.useRef({ onSubmit, onReset })
  React.useEffect(() => {
    handlers.current = { onSubmit, onReset }
  })
  React.useEffect(() => {
    const form = input.current?.form
    if (!form) return
    const submit = () => handlers.current.onSubmit()
    const reset = () => handlers.current.onReset()
    form.addEventListener("submit", submit)
    form.addEventListener("reset", reset)
    return () => {
      form.removeEventListener("submit", submit)
      form.removeEventListener("reset", reset)
    }
  }, [input])
}

type FieldActions = { validate: () => void }

/**
 * The browser blocks the submit while the two differ. The Field reads the same validity
 * on blur; once it has, or the form has tried to submit, it is refreshed on every change.
 */
function useMatchValidity(
  confirmInput: React.RefObject<HTMLInputElement | null>,
  field: React.RefObject<FieldActions | null>,
  { invalid, message, shown }: { invalid: boolean; message: React.ReactNode; shown: boolean }
) {
  React.useEffect(() => {
    const el = confirmInput.current
    if (!el) return
    el.setCustomValidity(invalid ? (typeof message === "string" ? message : "Passwords don't match") : "")
    if (shown || el.hasAttribute("aria-invalid")) field.current?.validate()
  })
}

/**
 * The switch would let an agent show both passwords, so the agent sees its state through
 * this control, which offers no actions, and never the switch itself.
 */
function useRevealAgent(row: React.RefObject<HTMLLabelElement | null>, label: string, checked: boolean, disabled?: boolean) {
  useAgentControl(() => ({
    kind: "switch",
    element: row.current,
    label,
    checked,
    disabled,
    hint: "Only a person can show the passwords. Their values are never reported.",
    actions: {},
  }))
}

function withDefaults(props: PasswordConfirmProps) {
  return {
    ...props,
    defaultRevealed: props.defaultRevealed ?? false,
    label: props.label ?? "New password",
    confirmLabel: props.confirmLabel ?? "Confirm password",
    revealLabel: props.revealLabel ?? "Show passwords",
    mismatchMessage: props.mismatchMessage ?? "Passwords don't match",
    requireMatch: props.requireMatch ?? true,
  }
}

/** A default only reaches an uncontrolled input. */
function uncontrolledDefault(value: string | undefined, defaultValue: string | undefined) {
  return value === undefined ? defaultValue : undefined
}

/** Without requireMatch nothing sets validity, so the component shows the error itself. */
function visibleMismatch(requireMatch: boolean, differ: boolean, submitted: boolean, touched: boolean, confirm: string) {
  if (requireMatch || !differ) return false
  return submitted || (touched && confirm !== "")
}

function usePasswordConfirm(props: PasswordConfirmProps, ref: React.ForwardedRef<HTMLInputElement>) {
  const p = withDefaults(props)
  const pair = usePasswordPair(p)
  const [revealed, setRevealed] = useRevealed(p.revealed, p.defaultRevealed, p.onRevealedChange)
  const [submitted, setSubmitted] = React.useState(false)
  const differ = pair.confirm !== pair.password

  const input = React.useRef<HTMLInputElement>(null)
  const passwordRef = useMergedRef(ref, input)
  const confirmRef = React.useRef<HTMLInputElement>(null)
  const confirmField = React.useRef<FieldActions | null>(null)

  useMatchValidity(confirmRef, confirmField, {
    invalid: p.requireMatch && differ,
    message: p.mismatchMessage,
    shown: submitted || pair.touched,
  })
  useFormEvents(
    input,
    () => setSubmitted(true),
    () => {
      pair.reset()
      setSubmitted(false)
    }
  )

  const mismatch = visibleMismatch(p.requireMatch, differ, submitted, pair.touched, pair.confirm)
  return {
    p,
    pair,
    revealed,
    setRevealed,
    setSubmitted,
    passwordRef,
    confirmRef,
    confirmField,
    invalid: mismatch || undefined,
    errorMatch: p.requireMatch ? ("customError" as const) : mismatch,
  }
}

interface RevealRowProps {
  label: string
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  disabled?: boolean
}

function RevealRow({ label, checked, onCheckedChange, disabled }: RevealRowProps) {
  const hasAgent = useHasAgent()
  const row = React.useRef<HTMLLabelElement>(null)
  useRevealAgent(row, label, checked, disabled)
  return (
    <label
      ref={row}
      className={cn(
        "flex w-fit cursor-pointer items-center gap-2 text-sm select-none",
        disabled && "cursor-not-allowed opacity-50"
      )}
    >
      <Switch
        checked={checked}
        onCheckedChange={onCheckedChange}
        disabled={disabled}
        data-agent-hidden={hasAgent ? "" : undefined}
        className="h-5 w-9"
      >
        <SwitchThumb className="size-4 data-[checked]:translate-x-4" />
      </Switch>
      {label}
    </label>
  )
}

/**
 * A new password and its confirmation, revealed together by one switch. A mismatch blocks
 * the form, and shows once the confirm field has been left or the form submitted.
 */
const PasswordConfirm = React.forwardRef<HTMLInputElement, PasswordConfirmProps>((props, ref) => {
  const { p, pair, revealed, setRevealed, setSubmitted, ...state } = usePasswordConfirm(props, ref)
  const shared = { hideToggle: true, revealed, autoComplete: "new-password", required: p.required }

  return (
    <div data-slot="password-confirm" className={cn("grid w-full gap-4", p.className)} style={p.style}>
      <Field disabled={p.disabled}>
        <FieldLabel>{p.label}</FieldLabel>
        <PasswordInput
          ref={state.passwordRef}
          {...shared}
          agentHint="Clear the confirmation before writing a new password."
          // Both fields hide on submit; the switch follows the first.
          onRevealedChange={setRevealed}
          name={p.name}
          value={p.value}
          defaultValue={uncontrolledDefault(p.value, p.defaultValue)}
          onValueChange={pair.handlePassword}
        />
      </Field>
      <Field disabled={p.disabled} invalid={state.invalid} actionsRef={state.confirmField}>
        <FieldLabel>{p.confirmLabel}</FieldLabel>
        <PasswordInput
          ref={state.confirmRef}
          {...shared}
          agentHint="Repeat the new password you wrote. A password a person typed cannot be confirmed by an agent."
          name={p.confirmName}
          value={p.confirmValue}
          defaultValue={uncontrolledDefault(p.confirmValue, p.defaultConfirmValue)}
          onValueChange={pair.handleConfirm}
          onBlur={() => pair.setTouched(true)}
          onInvalid={() => setSubmitted(true)}
        />
        <FieldError match={state.errorMatch}>{p.mismatchMessage}</FieldError>
      </Field>
      <RevealRow label={p.revealLabel} checked={revealed} onCheckedChange={setRevealed} disabled={p.disabled} />
    </div>
  )
})
PasswordConfirm.displayName = "PasswordConfirm"

export { PasswordConfirm }
