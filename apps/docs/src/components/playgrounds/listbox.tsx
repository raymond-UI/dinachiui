"use client";

import * as React from "react";
import { isAgentChange } from "@/components/ui/agent";
import {
  Listbox,
  ListboxGroup,
  ListboxGroupLabel,
  ListboxItem,
  ListboxLabel,
  ListboxList,
  ListboxSeparator,
} from "@/components/ui/listbox";
import { playground } from "@/components/component-page/workbench";
import type { DemoProps } from "@/components/component-page/workbench-types";

const TOPICS = [
  { value: "mentions", label: "Mentions", group: "Activity" },
  { value: "replies", label: "Replies", group: "Activity" },
  { value: "followers", label: "New followers", group: "Activity" },
  { value: "digest", label: "Weekly digest", group: "Account" },
  { value: "security", label: "Security alerts", group: "Account" },
];
const GROUPS = ["Activity", "Account"];

type V = {
  multiple: string;
  orientation: string;
  activateOnFocus: boolean;
  groups: boolean;
  showIndicator: boolean;
  disabled: boolean;
};

type Multiple = boolean | "opt-in";

const multipleOf = (m: string): Multiple => (m === "opt-in" ? "opt-in" : m === "true");

function Demo({ values: v, refuse }: DemoProps<V>) {
  const multiple = multipleOf(v.multiple);
  const [value, setValue] = React.useState<string[]>(["mentions"]);
  const horizontal = v.orientation === "horizontal";
  const grouped = v.groups && !horizontal;
  const items = (list: typeof TOPICS) =>
    list.map((t) => (
      <ListboxItem key={t.value} value={t.value} showIndicator={v.showIndicator}>
        {t.label}
      </ListboxItem>
    ));

  return (
    <div className="flex w-full max-w-[300px] flex-col gap-2">
      <Listbox<string, Multiple>
        multiple={multiple}
        orientation={horizontal ? "horizontal" : "vertical"}
        activateOnFocus={v.activateOnFocus}
        disabled={v.disabled}
        value={multiple ? value : (value[0] ?? null)}
        onValueChange={(next, details) => {
          if (refuse && isAgentChange(details)) return details.cancel();
          setValue(Array.isArray(next) ? next : next == null ? [] : [next as string]);
        }}
      >
        <ListboxLabel>Notify me about</ListboxLabel>
        <ListboxList className={horizontal ? "flex-wrap" : undefined}>
          {grouped
            ? GROUPS.map((g, i) => (
                <React.Fragment key={g}>
                  {i > 0 && <ListboxSeparator />}
                  <ListboxGroup>
                    <ListboxGroupLabel>{g}</ListboxGroupLabel>
                    {items(TOPICS.filter((t) => t.group === g))}
                  </ListboxGroup>
                </React.Fragment>
              ))
            : items(TOPICS)}
        </ListboxList>
      </Listbox>
    </div>
  );
}

function code(v: V, { refuse }: { refuse: boolean }): string {
  const multiple = multipleOf(v.multiple);
  const horizontal = v.orientation === "horizontal";
  const grouped = v.groups && !horizontal;
  const parts = ["Listbox", "ListboxItem", "ListboxLabel", "ListboxList"];
  if (grouped) parts.push("ListboxGroup", "ListboxGroupLabel", "ListboxSeparator");
  parts.sort();

  const L: string[] = [];
  L.push(`import { ${parts.join(", ")} } from "@/components/ui/listbox"`);
  if (refuse) L.push(`import { isAgentChange } from "@/components/ui/agent"`);
  L.push("", "const topics = [");
  for (const t of TOPICS) L.push(`  { value: "${t.value}", label: "${t.label}"${grouped ? `, group: "${t.group}"` : ""} },`);
  L.push("]", "", "export function NotificationTopics() {", "  return (");

  const rootProps: string[] = [];
  if (multiple === true) rootProps.push("multiple");
  if (multiple === "opt-in") rootProps.push('multiple="opt-in"');
  if (horizontal) rootProps.push('orientation="horizontal"');
  if (v.activateOnFocus) rootProps.push("activateOnFocus");
  if (v.disabled) rootProps.push("disabled");
  rootProps.push(multiple ? 'defaultValue={["mentions"]}' : 'defaultValue="mentions"');
  if (refuse) {
    L.push("    <Listbox");
    rootProps.forEach((p) => L.push(`      ${p}`));
    L.push("      onValueChange={(value, details) => {", "        if (isAgentChange(details)) details.cancel()", "      }}", "    >");
  } else {
    L.push(`    <Listbox ${rootProps.join(" ")}>`);
  }
  L.push("      <ListboxLabel>Notify me about</ListboxLabel>");
  L.push(`      <ListboxList${horizontal ? ' className="flex-wrap"' : ""}>`);
  const item = (pad: string, list: string) => {
    L.push(`${pad}{${list}.map((t) => (`);
    L.push(`${pad}  <ListboxItem key={t.value} value={t.value}${v.showIndicator ? "" : " showIndicator={false}"}>`);
    L.push(`${pad}    {t.label}`, `${pad}  </ListboxItem>`, `${pad}))}`);
  };
  if (grouped) {
    L.push(`        {["Activity", "Account"].map((group, i) => (`, "          <React.Fragment key={group}>");
    L.push("            {i > 0 && <ListboxSeparator />}", "            <ListboxGroup>", "              <ListboxGroupLabel>{group}</ListboxGroupLabel>");
    item("              ", "topics.filter((t) => t.group === group)");
    L.push("            </ListboxGroup>", "          </React.Fragment>", "        ))}");
  } else {
    item("        ", "topics");
  }
  L.push("      </ListboxList>", "    </Listbox>", "  )", "}");
  if (grouped) L.unshift(`import * as React from "react"`);
  return L.join("\n");
}

export default playground<V>({
  file: "notification-topics.tsx",
  refusable: true,
  controls: [
    { name: "multiple", type: "select", options: ["false", "true", "opt-in"], default: "true" },
    { name: "orientation", type: "select", options: ["vertical", "horizontal"], default: "vertical" },
    { name: "activateOnFocus", type: "boolean", default: false },
    { name: "groups", type: "boolean", default: true },
    { name: "showIndicator", type: "boolean", default: true },
    { name: "disabled", type: "boolean", default: false },
  ],
  tries: [
    { label: "Select Replies", action: "select", args: ["Replies"] },
    { label: "Set two", action: "setValue", args: [["Weekly digest", "Security alerts"]] },
    { label: "Select Pigeons", action: "select", args: ["Pigeons"] },
  ],
  Demo,
  code,
});
