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

/**
 * A new password and its confirmation, revealed together by one switch. A mismatch blocks
 * the form, and shows once the confirm field has been left or the form submitted.
 */
const PasswordConfirm = React.forwardRef<HTMLInputElement, PasswordConfirmProps>(
  (
    {
      value: valueProp,
      defaultValue,
      onValueChange,
      confirmValue: confirmProp,
      defaultConfirmValue,
      onConfirmValueChange,
      revealed: revealedProp,
      defaultRevealed = false,
      onRevealedChange,
      label = "New password",
      confirmLabel = "Confirm password",
      revealLabel = "Show passwords",
      mismatchMessage = "Passwords don't match",
      requireMatch = true,
      name,
      confirmName,
      required,
      disabled,
      className,
      style,
    },
    ref
  ) => {
    const [password, setPassword] = useControllable(valueProp, defaultValue)
    const [confirm, setConfirm] = useControllable(confirmProp, defaultConfirmValue)
    const [ownRevealed, setOwnRevealed] = React.useState(defaultRevealed)
    const revealed = revealedProp ?? ownRevealed
    const [touched, setTouched] = React.useState(false)
    const [submitted, setSubmitted] = React.useState(false)
    const differ = confirm !== password
    // Without requireMatch nothing sets validity, so the component shows the error itself.
    const mismatch = !requireMatch && differ && (submitted || (touched && confirm !== ""))

    // An agent may only confirm a password it wrote. Otherwise the mismatch error would
    // tell it whether a guess equals what a person typed, in either field.
    const passwordByAgent = React.useRef(false)
    const confirmByPerson = React.useRef(Boolean(defaultConfirmValue))

    const input = React.useRef<HTMLInputElement>(null)
    const mergedRef = useMergedRef(ref, input)
    const confirmInput = React.useRef<HTMLInputElement>(null)
    const confirmField = React.useRef<{ validate: () => void } | null>(null)

    // The browser blocks the submit while the two differ. The Field reads the same validity
    // on blur; once it has, or the form has tried to submit, it is refreshed on every change.
    React.useEffect(() => {
      const el = confirmInput.current
      if (!el) return
      const message = typeof mismatchMessage === "string" ? mismatchMessage : "Passwords don't match"
      el.setCustomValidity(requireMatch && differ ? message : "")
      if (touched || submitted || el.hasAttribute("aria-invalid")) confirmField.current?.validate()
    })

    React.useEffect(() => {
      const form = input.current?.form
      if (!form) return
      const onSubmit = () => setSubmitted(true)
      const onReset = () => {
        setPassword?.(defaultValue ?? "")
        setConfirm?.(defaultConfirmValue ?? "")
        setTouched(false)
        setSubmitted(false)
        passwordByAgent.current = false
        confirmByPerson.current = Boolean(defaultConfirmValue)
      }
      form.addEventListener("submit", onSubmit)
      form.addEventListener("reset", onReset)
      return () => {
        form.removeEventListener("submit", onSubmit)
        form.removeEventListener("reset", onReset)
      }
    }, [defaultValue, defaultConfirmValue, setPassword, setConfirm])

    const setRevealed = (next: boolean) => {
      if (next === revealed) return
      if (revealedProp === undefined) setOwnRevealed(next)
      onRevealedChange?.(next)
    }

    const handlePassword: ValueChange = (next, details) => {
      const agent = isAgentChange(details)
      if (agent && confirmByPerson.current) return details.cancel()
      onValueChange?.(next, details)
      if (details.isCanceled) return
      passwordByAgent.current = agent
      setPassword?.(next)
    }

    const handleConfirm: ValueChange = (next, details) => {
      const agent = isAgentChange(details)
      if (agent && next !== "" && password !== "" && !passwordByAgent.current) return details.cancel()
      onConfirmValueChange?.(next, details)
      if (details.isCanceled) return
      confirmByPerson.current = !agent && next !== ""
      setConfirm?.(next)
      // An agent never leaves the field, so its write counts as finished.
      if (agent) setTouched(true)
    }

    // The switch would let an agent show both passwords, so the agent sees its state
    // through this control, which offers no actions, and never the switch itself.
    const hasAgent = useHasAgent()
    const row = React.useRef<HTMLLabelElement>(null)
    useAgentControl(() => ({
      kind: "switch",
      element: row.current,
      label: revealLabel,
      checked: revealed,
      disabled,
      hint: "Only a person can show the passwords. Their values are never reported.",
      actions: {},
    }))

    const shared = { hideToggle: true, revealed, autoComplete: "new-password", required }

    return (
      <div data-slot="password-confirm" className={cn("grid w-full gap-4", className)} style={style}>
        <Field disabled={disabled}>
          <FieldLabel>{label}</FieldLabel>
          <PasswordInput
            ref={mergedRef}
            {...shared}
            agentHint="Clear the confirmation before writing a new password."
            // Both fields hide on submit; the switch follows the first.
            onRevealedChange={setRevealed}
            name={name}
            value={valueProp}
            defaultValue={valueProp === undefined ? defaultValue : undefined}
            onValueChange={handlePassword}
          />
        </Field>
        <Field disabled={disabled} invalid={mismatch || undefined} actionsRef={confirmField}>
          <FieldLabel>{confirmLabel}</FieldLabel>
          <PasswordInput
            ref={confirmInput}
            {...shared}
            agentHint="Repeat the new password you wrote. A password a person typed cannot be confirmed by an agent."
            name={confirmName}
            value={confirmProp}
            defaultValue={confirmProp === undefined ? defaultConfirmValue : undefined}
            onValueChange={handleConfirm}
            onBlur={() => setTouched(true)}
            onInvalid={() => setSubmitted(true)}
          />
          <FieldError match={requireMatch ? "customError" : mismatch}>{mismatchMessage}</FieldError>
        </Field>
        <label
          ref={row}
          className={cn(
            "flex w-fit cursor-pointer items-center gap-2 text-sm select-none",
            disabled && "cursor-not-allowed opacity-50"
          )}
        >
          <Switch
            checked={revealed}
            onCheckedChange={setRevealed}
            disabled={disabled}
            data-agent-hidden={hasAgent ? "" : undefined}
            className="h-5 w-9"
          >
            <SwitchThumb className="size-4 data-[checked]:translate-x-4" />
          </Switch>
          {revealLabel}
        </label>
      </div>
    )
  }
)
PasswordConfirm.displayName = "PasswordConfirm"

export { PasswordConfirm }
