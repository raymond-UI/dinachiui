"use client";

import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { HoldToReveal } from "@/components/ui/hold-to-reveal";

export function DefaultHoldToRevealExample() {
  return (
    <Field className="w-full max-w-sm">
      <FieldLabel>Secret key</FieldLabel>
      <HoldToReveal value="sk_live_51Hq8vT2eZvKYlo2C" />
      <FieldDescription>Hold the eye, or focus it and hold Space.</FieldDescription>
    </Field>
  );
}

export function SlowHoldToRevealExample() {
  return (
    <Field className="w-full max-w-sm">
      <FieldLabel>Recovery code</FieldLabel>
      <HoldToReveal value="7KQ2-M9XD-44PL-ZR8C" duration={1200} toggleLabel="Hold to reveal recovery code" />
    </Field>
  );
}
