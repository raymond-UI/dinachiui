"use client";

import { isAgentChange } from "@/components/ui/agent";
import { PasswordConfirm } from "@/components/ui/password-confirm";
import { playground } from "@/components/component-page/workbench";
import type { DemoProps } from "@/components/component-page/workbench-types";

type V = {
  mismatchMessage: string;
  defaultRevealed: boolean;
  disabled: boolean;
};

function Demo({ values: v, refuse }: DemoProps<V>) {
  const cancelAgent = (_: string, details: { cancel(): void }) => {
    if (refuse && isAgentChange(details)) details.cancel();
  };
  return (
    <PasswordConfirm
      key={String(v.defaultRevealed)}
      className="max-w-sm"
      mismatchMessage={v.mismatchMessage}
      defaultRevealed={v.defaultRevealed}
      disabled={v.disabled}
      onValueChange={cancelAgent}
      onConfirmValueChange={cancelAgent}
    />
  );
}

function code(v: V, { refuse }: { refuse: boolean }): string {
  const props = [`className="max-w-sm"`, `name="password"`, `confirmName="password-confirm"`];
  if (v.mismatchMessage !== "Passwords don't match") props.push(`mismatchMessage=${JSON.stringify(v.mismatchMessage)}`);
  if (v.defaultRevealed) props.push("defaultRevealed");
  if (v.disabled) props.push("disabled");
  const L: string[] = [];
  L.push(`import { PasswordConfirm } from "@/components/ui/password-confirm"`);
  if (refuse) L.push(`import { isAgentChange } from "@/components/ui/agent"`);
  L.push("", "export function SetPassword() {");
  if (refuse) {
    L.push("  const refuseAgent = (_value: string, details: { cancel(): void }) => {", "    if (isAgentChange(details)) details.cancel()", "  }");
  }
  L.push("  return (", "    <PasswordConfirm");
  props.forEach((p) => L.push(`      ${p}`));
  if (refuse) L.push("      onValueChange={refuseAgent}", "      onConfirmValueChange={refuseAgent}");
  L.push("    />", "  )", "}");
  return L.join("\n");
}

export default playground<V>({
  file: "set-password.tsx",
  refusable: true,
  controls: [
    { name: "mismatchMessage", type: "text", default: "Passwords don't match" },
    { name: "defaultRevealed", type: "boolean", default: false },
    { name: "disabled", type: "boolean", default: false },
  ],
  tries: [
    { label: "Fill new password", action: "setValue", args: ["Saffron-river-82"], target: "New password" },
    { label: "Confirm it wrong", action: "setValue", args: ["Saffron-river-28"], target: "Confirm password" },
    { label: "Confirm it right", action: "setValue", args: ["Saffron-river-82"], target: "Confirm password" },
    { label: "Show passwords", action: "toggle", target: "Show passwords" },
  ],
  Demo,
  code,
});
