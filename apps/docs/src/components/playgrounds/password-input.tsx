"use client";

import { isAgentChange } from "@/components/ui/agent";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { PasswordInput } from "@/components/ui/password-input";
import { playground } from "@/components/component-page/workbench";
import type { DemoProps } from "@/components/component-page/workbench-types";

type V = {
  toggleLabel: string;
  defaultRevealed: boolean;
  hideToggle: boolean;
  disabled: boolean;
  invalid: boolean;
};

function Demo({ values: v, refuse }: DemoProps<V>) {
  return (
    <Field className="w-full max-w-sm" invalid={v.invalid} disabled={v.disabled}>
      <FieldLabel>Password</FieldLabel>
      <PasswordInput
        key={String(v.defaultRevealed)}
        name="password"
        toggleLabel={v.toggleLabel}
        defaultRevealed={v.defaultRevealed}
        hideToggle={v.hideToggle}
        onValueChange={(_, details) => {
          if (refuse && isAgentChange(details)) details.cancel();
        }}
      />
      <FieldDescription>Use 12 or more characters.</FieldDescription>
    </Field>
  );
}

function code(v: V, { refuse }: { refuse: boolean }): string {
  const field = [`className="w-full max-w-sm"`];
  if (v.invalid) field.push("invalid");
  if (v.disabled) field.push("disabled");
  const props = [`name="password"`];
  if (v.toggleLabel !== "Show password") props.push(`toggleLabel=${JSON.stringify(v.toggleLabel)}`);
  if (v.defaultRevealed) props.push("defaultRevealed");
  if (v.hideToggle) props.push("hideToggle");
  const L: string[] = [];
  L.push(`import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"`);
  L.push(`import { PasswordInput } from "@/components/ui/password-input"`);
  if (refuse) L.push(`import { isAgentChange } from "@/components/ui/agent"`);
  L.push("", "export function PasswordField() {", "  return (", `    <Field ${field.join(" ")}>`, "      <FieldLabel>Password</FieldLabel>");
  L.push("      <PasswordInput");
  props.forEach((p) => L.push(`        ${p}`));
  if (refuse) L.push("        onValueChange={(value, details) => {", "          if (isAgentChange(details)) details.cancel()", "        }}");
  L.push("      />", "      <FieldDescription>Use 12 or more characters.</FieldDescription>", "    </Field>", "  )", "}");
  return L.join("\n");
}

export default playground<V>({
  file: "password-field.tsx",
  refusable: true,
  controls: [
    { name: "toggleLabel", type: "text", default: "Show password" },
    { name: "defaultRevealed", type: "boolean", default: false },
    { name: "hideToggle", type: "boolean", default: false },
    { name: "disabled", type: "boolean", default: false },
    { name: "invalid", type: "boolean", default: false },
  ],
  tries: [
    { label: "Type a password", action: "setValue", args: ["correct-horse-battery"] },
    { label: "Clear", action: "clear" },
  ],
  Demo,
  code,
});
