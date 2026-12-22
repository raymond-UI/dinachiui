"use client";

import * as React from "react";
import { isAgentChange } from "@/components/ui/agent";
import { TimezonePicker } from "@/components/ui/timezone-picker";
import { playground } from "@/components/component-page/workbench";
import type { DemoProps } from "@/components/component-page/workbench-types";

const OFFICES = ["America/New_York", "America/Sao_Paulo", "Europe/London", "Africa/Lagos", "Asia/Tokyo", "Australia/Sydney"];

type V = {
  label: boolean;
  ownList: boolean;
  placeholder: string;
  disabled: boolean;
};

function Demo({ values: v, anatomy, refuse }: DemoProps<V>) {
  const [value, setValue] = React.useState<string | null>(null);
  const [openState, setOpen] = React.useState(false);
  return (
    <div className="grid w-full max-w-[320px] gap-2">
      <TimezonePicker
        label={v.label ? "Timezone" : undefined}
        aria-label={v.label ? undefined : "Timezone"}
        className="bg-background"
        timeZones={v.ownList ? OFFICES : undefined}
        placeholder={v.placeholder}
        disabled={v.disabled}
        onValueChange={(next, details) => {
          if (refuse && isAgentChange(details)) return details.cancel();
          setValue(next);
        }}
        open={anatomy || openState}
        onOpenChange={(o) => !anatomy && setOpen(o)}
        modal={false}
      />
      <p className="font-mono text-xs text-muted-foreground">{value ?? "Your own zone"}</p>
    </div>
  );
}

function code(v: V, { refuse }: { refuse: boolean }): string {
  const props = [v.label ? 'label="Timezone"' : 'aria-label="Timezone"'];
  if (v.ownList) props.push("timeZones={offices}");
  if (v.placeholder !== "Select a timezone") props.push(`placeholder=${JSON.stringify(v.placeholder)}`);
  if (v.disabled) props.push("disabled");
  const L = [`import { useState } from "react"`, `import { TimezonePicker } from "@/components/ui/timezone-picker"`];
  if (refuse) L.push(`import { isAgentChange } from "@/components/ui/agent"`);
  if (v.ownList) L.push("", `const offices = ${JSON.stringify(OFFICES)}`);
  L.push("", "export function ZoneSetting() {", "  const [zone, setZone] = useState<string | null>(null)", "  return (", "    <>", "    <TimezonePicker");
  props.forEach((p) => L.push(`      ${p}`));
  if (refuse) {
    L.push("      onValueChange={(next, details) => {", "        if (isAgentChange(details)) return details.cancel()", "        setZone(next)", "      }}");
  } else {
    L.push("      onValueChange={setZone}");
  }
  L.push("    />", "    <p>{zone ?? \"Your own zone\"}</p>", "    </>", "  )", "}");
  return L.join("\n");
}

export default playground<V>({
  file: "zone-setting.tsx",
  tall: true,
  refusable: true,
  controls: [
    { name: "label", type: "boolean", default: true },
    { name: "ownList", type: "boolean", default: false },
    { name: "placeholder", type: "text", default: "Select a timezone" },
    { name: "disabled", type: "boolean", default: false },
  ],
  tries: [
    { label: "Pick Asia/Tokyo", action: "select", args: ["Asia/Tokyo"] },
    { label: "Pick Lagos", action: "select", args: ["Lagos"] },
    { label: "Pick Mars", action: "select", args: ["Mars"] },
    { label: "Open", action: "open" },
  ],
  Demo,
  code,
});
