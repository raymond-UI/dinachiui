"use client";

import { Field, FieldLabel } from "@/components/ui/field";
import { PasswordStrength, defaultPasswordRules, type PasswordRule } from "@/components/ui/password-strength";

export function DefaultPasswordStrengthExample() {
  return (
    <Field className="w-full max-w-sm">
      <FieldLabel>Create password</FieldLabel>
      <PasswordStrength name="password" />
    </Field>
  );
}

export function CustomRulesPasswordStrengthExample() {
  const rules: PasswordRule[] = [
    ...defaultPasswordRules,
    { id: "no-name", label: "Not your name", test: (value) => value.length > 0 && !/ada/i.test(value) },
  ];
  return (
    <Field className="w-full max-w-sm">
      <FieldLabel>Create password</FieldLabel>
      <PasswordStrength name="password" rules={rules} />
    </Field>
  );
}
