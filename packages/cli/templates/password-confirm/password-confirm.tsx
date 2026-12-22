"use client"

import * as React from "react"
import { cn } from "@/lib/utils"
import { isAgentChange, useAgentControl, useHasAgent } from "@/components/ui/agent"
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
 * A new password and its confirmation, revealed together by one switch. A mismatch shows
 * once the confirm field has been left, then follows every keystroke.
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
    const mismatch = touched && confirm !== "" && confirm !== password

    const setRevealed = (next: boolean) => {
      if (next === revealed) return
      if (revealedProp === undefined) setOwnRevealed(next)
      onRevealedChange?.(next)
    }

    const handlePassword: ValueChange = (next, details) => {
      onValueChange?.(next, details)
      if (!details.isCanceled) setPassword?.(next)
    }

    const handleConfirm: ValueChange = (next, details) => {
      onConfirmValueChange?.(next, details)
      if (details.isCanceled) return
      setConfirm?.(next)
      // An agent never leaves the field, so its write counts as finished.
      if (isAgentChange(details)) setTouched(true)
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
      hint: "Only a person can show the passwords.",
      actions: {},
    }))

    const shared = { hideToggle: true, revealed, autoComplete: "new-password", required }

    return (
      <div data-slot="password-confirm" className={cn("grid w-full gap-4", className)} style={style}>
        <Field disabled={disabled}>
          <FieldLabel>{label}</FieldLabel>
          <PasswordInput
            ref={ref}
            {...shared}
            // Both fields hide on submit; the switch follows the first.
            onRevealedChange={setRevealed}
            name={name}
            value={valueProp}
            defaultValue={valueProp === undefined ? defaultValue : undefined}
            onValueChange={handlePassword}
          />
        </Field>
        <Field disabled={disabled} invalid={mismatch}>
          <FieldLabel>{confirmLabel}</FieldLabel>
          <PasswordInput
            {...shared}
            name={confirmName}
            value={confirmProp}
            defaultValue={confirmProp === undefined ? defaultConfirmValue : undefined}
            onValueChange={handleConfirm}
            onBlur={() => setTouched(true)}
          />
          <FieldError match={mismatch}>{mismatchMessage}</FieldError>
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
