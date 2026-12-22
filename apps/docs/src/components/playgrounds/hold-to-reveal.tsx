"use client";

import { Field, FieldLabel } from "@/components/ui/field";
import { HoldToReveal } from "@/components/ui/hold-to-reveal";
import { playground } from "@/components/component-page/workbench";
import type { DemoProps } from "@/components/component-page/workbench-types";

type V = { duration: number; toggleLabel: string; disabled: boolean };

function Demo({ values: v }: DemoProps<V>) {
  return (
    <Field className="w-full max-w-sm">
      <FieldLabel>Secret key</FieldLabel>
      <HoldToReveal
        value="sk_live_51Hq8vT2eZvKYlo2C"
        duration={v.duration}
        toggleLabel={v.toggleLabel}
        disabled={v.disabled}
      />
    </Field>
  );
}

function code(v: V): string {
  const props = ["value={secret}"];
  if (v.duration !== 400) props.push(`duration={${v.duration}}`);
  if (v.toggleLabel !== "Hold to reveal") props.push(`toggleLabel=${JSON.stringify(v.toggleLabel)}`);
  if (v.disabled) props.push("disabled");
  const L: string[] = [];
  L.push(`import { Field, FieldLabel } from "@/components/ui/field"`);
  L.push(`import { HoldToReveal } from "@/components/ui/hold-to-reveal"`);
  L.push("", "export function ApiKey({ secret }: { secret: string }) {", "  return (", `    <Field className="w-full max-w-sm">`);
  L.push("      <FieldLabel>Secret key</FieldLabel>");
  L.push(props.length === 1 ? `      <HoldToReveal ${props[0]} />` : "      <HoldToReveal");
  if (props.length > 1) {
    props.forEach((p) => L.push(`        ${p}`));
    L.push("      />");
  }
  L.push("    </Field>", "  )", "}");
  return L.join("\n");
}

export default playground<V>({
  file: "api-key.tsx",
  refusable: false,
  controls: [
    { name: "duration", type: "number", default: 400, min: 0, max: 3000, step: 100 },
    { name: "toggleLabel", type: "text", default: "Hold to reveal" },
    { name: "disabled", type: "boolean", default: false },
  ],
  Demo,
  code,
});
