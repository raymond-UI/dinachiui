"use client";

import * as React from "react";
import { isAgentChange } from "@/components/ui/agent";
import {
  TransferList,
  TransferListColumn,
  TransferListCount,
  TransferListHeader,
  TransferListLabel,
  TransferListList,
  TransferListMoves,
} from "@/components/ui/transfer-list";
import { playground } from "@/components/component-page/workbench";
import type { DemoProps } from "@/components/component-page/workbench-types";

const PERMISSIONS = [
  { value: "view-projects", label: "View projects" },
  { value: "edit-components", label: "Edit components" },
  { value: "publish-themes", label: "Publish themes" },
  { value: "manage-tokens", label: "Manage tokens" },
  { value: "invite-members", label: "Invite members" },
  { value: "remove-members", label: "Remove members" },
  { value: "view-billing", label: "View billing", disabled: true },
  { value: "export-figma", label: "Export Figma kit" },
  { value: "run-agent", label: "Run agent actions" },
  { value: "delete-projects", label: "Delete projects" },
  { value: "manage-keys", label: "Manage API keys" },
];
const START = ["view-projects", "edit-components", "run-agent"];

type V = {
  counts: boolean;
  disabledItem: boolean;
  disabled: boolean;
};

const itemsOf = (v: V) => (v.disabledItem ? PERMISSIONS : PERMISSIONS.map(({ value, label }) => ({ value, label })));

function Demo({ values: v, refuse }: DemoProps<V>) {
  const [value, setValue] = React.useState<string[]>(START);
  return (
    <div className="w-full max-w-[560px]">
      <TransferList
        items={itemsOf(v)}
        value={value}
        disabled={v.disabled}
        onValueChange={(next, details) => {
          if (refuse && isAgentChange(details)) return details.cancel();
          setValue(next);
        }}
      >
        <TransferListColumn side="source">
          <TransferListHeader>
            <TransferListLabel>Available permissions</TransferListLabel>
            {v.counts && <TransferListCount />}
          </TransferListHeader>
          <TransferListList empty="Everything is granted" />
        </TransferListColumn>
        <TransferListMoves />
        <TransferListColumn side="target">
          <TransferListHeader>
            <TransferListLabel>Granted to Design team</TransferListLabel>
            {v.counts && <TransferListCount />}
          </TransferListHeader>
          <TransferListList empty="Nothing granted yet" />
        </TransferListColumn>
      </TransferList>
    </div>
  );
}

function code(v: V, { refuse }: { refuse: boolean }): string {
  const parts = ["TransferList", "TransferListColumn", "TransferListHeader", "TransferListLabel", "TransferListList", "TransferListMoves"];
  if (v.counts) parts.push("TransferListCount");
  parts.sort();

  const L: string[] = [];
  L.push(`import {`, ...parts.map((p) => `  ${p},`), `} from "@/components/ui/transfer-list"`);
  if (refuse) L.push(`import { isAgentChange } from "@/components/ui/agent"`);
  L.push("", "const permissions = [");
  for (const p of itemsOf(v)) {
    L.push(`  { value: "${p.value}", label: "${p.label}"${"disabled" in p && p.disabled ? ", disabled: true" : ""} },`);
  }
  L.push("]", "", "export function Permissions() {", "  return (");

  const rootProps = ["items={permissions}", `defaultValue={${JSON.stringify(START).replace(/,/g, ", ")}}`];
  if (v.disabled) rootProps.push("disabled");
  if (refuse) {
    L.push("    <TransferList");
    rootProps.forEach((p) => L.push(`      ${p}`));
    L.push("      onValueChange={(value, details) => {", "        if (isAgentChange(details)) details.cancel()", "      }}", "    >");
  } else {
    L.push(`    <TransferList ${rootProps.join(" ")}>`);
  }
  const column = (side: string, label: string, empty: string) => {
    L.push(`      <TransferListColumn side="${side}">`, "        <TransferListHeader>");
    L.push(`          <TransferListLabel>${label}</TransferListLabel>`);
    if (v.counts) L.push("          <TransferListCount />");
    L.push("        </TransferListHeader>", `        <TransferListList empty="${empty}" />`, "      </TransferListColumn>");
  };
  column("source", "Available permissions", "Everything is granted");
  L.push("      <TransferListMoves />");
  column("target", "Granted to Design team", "Nothing granted yet");
  L.push("    </TransferList>", "  )", "}");
  return L.join("\n");
}

export default playground<V>({
  file: "permissions.tsx",
  refusable: true,
  controls: [
    { name: "counts", type: "boolean", default: true },
    { name: "disabledItem", type: "boolean", default: true },
    { name: "disabled", type: "boolean", default: false },
  ],
  tries: [
    { label: "Grant Publish themes", action: "select", args: ["Publish themes"] },
    { label: "Set two", action: "setValue", args: [["View projects", "Manage tokens"]] },
    { label: "Grant View billing", action: "select", args: ["View billing"] },
  ],
  Demo,
  code,
});
