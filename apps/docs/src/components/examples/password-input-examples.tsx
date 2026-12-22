"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { PasswordInput } from "@/components/ui/password-input";

export function DefaultPasswordInputExample() {
  return (
    <form className="w-full max-w-sm space-y-4" onSubmit={(event) => event.preventDefault()}>
      <Field>
        <FieldLabel>Password</FieldLabel>
        <PasswordInput name="password" defaultValue="correct-horse-battery" />
      </Field>
      <Button type="submit" className="w-full">
        Sign in
      </Button>
    </form>
  );
}

export function NewPasswordInputExample() {
  return (
    <Field className="w-full max-w-sm">
      <FieldLabel>New password</FieldLabel>
      <PasswordInput name="new-password" autoComplete="new-password" required minLength={12} />
      <FieldDescription>Use 12 or more characters.</FieldDescription>
      <FieldError match="tooShort">Use 12 or more characters.</FieldError>
    </Field>
  );
}

export function ControlledPasswordInputExample() {
  const [revealed, setRevealed] = React.useState(false);
  return (
    <div className="w-full max-w-sm space-y-2">
      <Field>
        <FieldLabel>Password</FieldLabel>
        <PasswordInput defaultValue="correct-horse-battery" revealed={revealed} onRevealedChange={setRevealed} />
      </Field>
      <p className="text-sm text-muted-foreground">{revealed ? "Shown" : "Hidden"}</p>
    </div>
  );
}
