"use client"

import * as React from "react"
import { PasswordFieldPreview as PasswordField } from "@base-ui/react/password-field"
import { Eye, EyeOff } from "lucide-react"
import { cn } from "@/lib/utils"
import { createAgentChangeDetails, useAgentControl, useHasAgent, useMergedRef } from "@/components/ui/agent"

type RootProps = PasswordField.Root.Props
type InputProps = PasswordField.Input.Props

export interface PasswordInputProps
  extends Omit<InputProps, "className" | "style" | "render" | "id"> {
  /** The input's id. */
  id?: string
  /** Whether the password shows as plain text. */
  revealed?: boolean
  /** Whether the password starts out shown. */
  defaultRevealed?: boolean
  /** Runs when the toggle flips, the form submits (hides it) or the form resets. */
  onRevealedChange?: RootProps["onRevealedChange"]
  disabled?: boolean
  /** The toggle's accessible name. It reports its pressed state, so the name stays the same. */
  toggleLabel?: string
  /** Leaves the toggle out, for a field revealed from elsewhere. */
  hideToggle?: boolean
  /** Tells an agent what the value has to be, such as the rules a new password must meet. */
  agentHint?: string
  /** Classes for the box that holds the input and the toggle. */
  className?: string
  inputClassName?: string
  style?: React.CSSProperties
}

function setValueAsUser(input: HTMLInputElement, value: string) {
  // The prototype setter skips React's value tracker, so the input event below is heard
  // as an edit and reaches onChange, form libraries and the Field.
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(input, value)
  input.dispatchEvent(new Event("input", { bubbles: true }))
}

/** Writes the value as an agent: the app may refuse first, then a real input event follows. */
function usePasswordAgent(
  element: React.RefObject<HTMLInputElement | null>,
  onValueChange: InputProps["onValueChange"],
  agentHint: string | undefined
) {
  const agentWrite = React.useRef(false)

  const setValue = (value: string) => {
    const input = element.current
    if (!input) return "The input is not mounted."
    if (input.readOnly) return "The input is read-only."
    if (onValueChange) {
      const details = createAgentChangeDetails<PasswordField.Input.ChangeEventDetails>("none")
      onValueChange(value, details)
      if (details.isCanceled) return "The app refused the change."
    }
    agentWrite.current = true
    try {
      setValueAsUser(input, value)
    } finally {
      agentWrite.current = false
    }
  }

  // The value is never reported, even while revealed and the input is plain text.
  useAgentControl(() => ({
    kind: "input",
    element: element.current,
    value: element.current?.value,
    secret: true,
    hint: agentHint,
    actions: {
      setValue: (value: string) => setValue(String(value ?? "")),
      clear: () => setValue(""),
    },
  }))

  // The agent's input event has already been reported through `setValue`.
  return onValueChange
    ? (value: string, details: PasswordField.Input.ChangeEventDetails) => {
        if (!agentWrite.current) onValueChange(value, details)
      }
    : undefined
}

const fieldClass = cn(
  "border-input dark:bg-input/30 flex h-9 w-full min-w-0 items-center rounded-md border bg-transparent shadow-xs transition-[color,box-shadow]",
  "has-[input:focus-visible]:border-ring has-[input:focus-visible]:ring-[3px] has-[input:focus-visible]:ring-ring/50",
  "data-[invalid]:border-destructive data-[invalid]:ring-destructive/20 has-[[aria-invalid=true]]:border-destructive has-[[aria-invalid=true]]:ring-destructive/20 dark:data-[invalid]:ring-destructive/40",
  "data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50"
)

const inputClass = cn(
  "placeholder:text-muted-foreground selection:bg-primary selection:text-primary-foreground h-full min-w-0 flex-1 bg-transparent px-3 py-1 text-base outline-none disabled:pointer-events-none disabled:cursor-not-allowed md:text-sm",
  // The input is a square inside the rounded field, so the browser's autofill fill
  // would show as a hard-edged block. Hold the fill off and keep the field's own text color.
  "[&:-webkit-autofill]:[transition:background-color_9999s_ease-out] [&:-webkit-autofill]:[-webkit-text-fill-color:currentColor]"
)

const toggleClass = cn(
  "mr-1 inline-grid size-7 shrink-0 place-items-center rounded-sm text-muted-foreground outline-none transition-colors",
  "hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring",
  "disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4"
)

const indicatorClass = cn(
  "[grid-area:1/1] transition-[transform,scale,opacity] duration-[var(--motion-duration-fast,150ms)] ease-[var(--motion-ease-out,cubic-bezier(0.23,1,0.32,1))]",
  "data-[starting-style]:scale-75 data-[starting-style]:opacity-0 data-[ending-style]:scale-75 data-[ending-style]:opacity-0",
  "motion-reduce:transition-none"
)

/** The eye while hidden, the struck-through eye while shown. */
function RevealIcon() {
  return (
    <>
      <PasswordField.ToggleIndicator match="off" className={indicatorClass}>
        <Eye />
      </PasswordField.ToggleIndicator>
      <PasswordField.ToggleIndicator match="on" className={indicatorClass}>
        <EyeOff />
      </PasswordField.ToggleIndicator>
    </>
  )
}

/** A password field with a show and hide toggle. Submitting its form hides the password again. */
const PasswordInput = React.forwardRef<HTMLInputElement, PasswordInputProps>(
  (
    {
      id,
      revealed,
      defaultRevealed,
      onRevealedChange,
      disabled,
      toggleLabel = "Show password",
      hideToggle = false,
      agentHint,
      className,
      inputClassName,
      style,
      onValueChange,
      ...props
    },
    ref
  ) => {
    const element = React.useRef<HTMLInputElement>(null)
    const mergedRef = useMergedRef(ref, element)
    const handleValueChange = usePasswordAgent(element, onValueChange, agentHint)
    const hasAgent = useHasAgent()

    return (
      <PasswordField.Root
        id={id}
        revealed={revealed}
        defaultRevealed={defaultRevealed}
        onRevealedChange={onRevealedChange}
        disabled={disabled}
      >
        {/* Marks the field secret without a provider too: revealed, the input is plain text. */}
        <PasswordField.Group
          data-slot="password-input"
          data-agent-secret=""
          className={cn(fieldClass, className)}
          style={style}
        >
          <PasswordField.Input
            ref={mergedRef}
            className={cn(inputClass, inputClassName)}
            {...props}
            onValueChange={handleValueChange}
          />
          {!hideToggle && (
            <PasswordField.Toggle
              aria-label={toggleLabel}
              data-agent-part={hasAgent ? "" : undefined}
              className={toggleClass}
            >
              <RevealIcon />
            </PasswordField.Toggle>
          )}
        </PasswordField.Group>
      </PasswordField.Root>
    )
  }
)
PasswordInput.displayName = "PasswordInput"

export { PasswordInput }
