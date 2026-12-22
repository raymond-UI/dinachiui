"use client";

import { isAgentChange } from "@/components/ui/agent";
import { Field, FieldLabel } from "@/components/ui/field";
import { PasswordStrength, defaultPasswordRules, type PasswordRule } from "@/components/ui/password-strength";
import { playground } from "@/components/component-page/workbench";
import type { DemoProps } from "@/components/component-page/workbench-types";

type V = {
  extraRule: boolean;
  disabled: boolean;
};

const noName: PasswordRule = { id: "no-name", label: "Not your name", test: (value) => value.length > 0 && !/ada/i.test(value) };

function Demo({ values: v, refuse }: DemoProps<V>) {
  return (
    <Field className="w-full max-w-sm" disabled={v.disabled}>
      <FieldLabel>Create password</FieldLabel>
      <PasswordStrength
        name="password"
        rules={v.extraRule ? [...defaultPasswordRules, noName] : undefined}
        onValueChange={(_, details) => {
          if (refuse && isAgentChange(details)) details.cancel();
        }}
      />
    </Field>
  );
}

function code(v: V, { refuse }: { refuse: boolean }): string {
  const field = [`className="w-full max-w-sm"`];
  if (v.disabled) field.push("disabled");
  const L: string[] = [];
  L.push(`import { Field, FieldLabel } from "@/components/ui/field"`);
  L.push(
    v.extraRule
      ? `import { PasswordStrength, defaultPasswordRules } from "@/components/ui/password-strength"`
      : `import { PasswordStrength } from "@/components/ui/password-strength"`
  );
  if (refuse) L.push(`import { isAgentChange } from "@/components/ui/agent"`);
  if (v.extraRule) {
    L.push("", "const rules = [", "  ...defaultPasswordRules,");
    L.push(`  { id: "no-name", label: "Not your name", test: (value: string) => value.length > 0 && !/ada/i.test(value) },`, "]");
  }
  L.push("", "export function CreatePassword() {", "  return (", `    <Field ${field.join(" ")}>`, "      <FieldLabel>Create password</FieldLabel>");
  L.push("      <PasswordStrength", `        name="password"`);
  if (v.extraRule) L.push("        rules={rules}");
  if (refuse) L.push("        onValueChange={(value, details) => {", "          if (isAgentChange(details)) details.cancel()", "        }}");
  L.push("      />", "    </Field>", "  )", "}");
  return L.join("\n");
}

export default playground<V>({
  file: "create-password.tsx",
  refusable: true,
  controls: [
    { name: "extraRule", type: "boolean", default: false },
    { name: "disabled", type: "boolean", default: false },
  ],
  tries: [
    { label: "Type a weak one", action: "setValue", args: ["saffron"] },
    { label: "Type a strong one", action: "setValue", args: ["Saffron-river-82"] },
    { label: "Clear", action: "clear" },
  ],
  Demo,
  code,
});
