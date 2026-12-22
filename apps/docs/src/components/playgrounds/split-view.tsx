"use client";

import * as React from "react";
import { isAgentChange } from "@/components/ui/agent";
import {
  SplitView,
  SplitViewBack,
  SplitViewContent,
  SplitViewEmpty,
  SplitViewItem,
  SplitViewItemMeta,
  SplitViewItemPreview,
  SplitViewItemTitle,
  SplitViewList,
  SplitViewPanel,
} from "@/components/ui/split-view";
import { playground } from "@/components/component-page/workbench";
import type { DemoProps } from "@/components/component-page/workbench-types";

const THREADS = [
  { id: "token", from: "Adaeze Okafor", time: "9:41", subject: "Token review", body: "Two failures in Slider. Can you look before the release?" },
  { id: "cards", from: "Marco Bellini", time: "Tue", subject: "Card spacing", body: "The padding on Card feels tight at the small size." },
  { id: "rules", from: "Priya Natarajan", time: "Mon", subject: "Lint rules", body: "I turned on the stricter import order rule." },
  { id: "strip", from: "Tomás Herrera", time: "Sun", subject: "Avatar strip", body: "The overlap on the avatar strip clips the ring." },
];

type V = {
  activateOnFocus: boolean;
  startEmpty: boolean;
  disabledItem: boolean;
  disabled: boolean;
};

function Demo(props: DemoProps<V>) {
  return <Inbox key={String(props.values.startEmpty)} {...props} />;
}

function Inbox({ values: v, refuse }: DemoProps<V>) {
  const [value, setValue] = React.useState<string | null>(v.startEmpty ? null : "token");

  return (
    <SplitView
      className="h-72 w-full max-w-[520px]"
      value={value}
      activateOnFocus={v.activateOnFocus}
      disabled={v.disabled}
      onValueChange={(next, details) => {
        if (refuse && isAgentChange(details)) return details.cancel();
        setValue(next);
      }}
    >
      <SplitViewList aria-label="Inbox">
        {THREADS.map((t) => (
          <SplitViewItem key={t.id} value={t.id} disabled={v.disabledItem && t.id === "rules"}>
            <SplitViewItemTitle>{t.from}</SplitViewItemTitle>
            <SplitViewItemMeta>{t.time}</SplitViewItemMeta>
            <SplitViewItemPreview>{t.subject}</SplitViewItemPreview>
          </SplitViewItem>
        ))}
      </SplitViewList>
      <SplitViewPanel>
        <SplitViewBack />
        {THREADS.map((t) => (
          <SplitViewContent key={t.id} value={t.id}>
            <h3 className="mb-2 text-base font-semibold">{t.subject}</h3>
            <p className="text-muted-foreground">{t.body}</p>
          </SplitViewContent>
        ))}
        <SplitViewEmpty>Select a message to read it.</SplitViewEmpty>
      </SplitViewPanel>
    </SplitView>
  );
}

function code(v: V, { refuse }: { refuse: boolean }): string {
  const L: string[] = [];
  L.push(`import {
  SplitView,
  SplitViewBack,
  SplitViewContent,
  SplitViewEmpty,
  SplitViewItem,
  SplitViewItemMeta,
  SplitViewItemPreview,
  SplitViewItemTitle,
  SplitViewList,
  SplitViewPanel,
} from "@/components/ui/split-view"`);
  if (refuse) L.push(`import { isAgentChange } from "@/components/ui/agent"`);
  L.push("", "const threads = [");
  for (const t of THREADS) {
    const dis = v.disabledItem && t.id === "rules" ? ", disabled: true" : "";
    L.push(`  { id: "${t.id}", from: "${t.from}", time: "${t.time}", subject: "${t.subject}", body: "${t.body}"${dis} },`);
  }
  L.push("]", "", "export function Inbox() {", "  return (");

  const props: string[] = [];
  props.push(v.startEmpty ? "defaultValue={null}" : 'defaultValue="token"');
  if (!v.activateOnFocus) props.push("activateOnFocus={false}");
  if (v.disabled) props.push("disabled");
  if (refuse) {
    L.push("    <SplitView");
    props.forEach((p) => L.push(`      ${p}`));
    L.push("      onValueChange={(value, details) => {", "        if (isAgentChange(details)) details.cancel()", "      }}", "    >");
  } else {
    L.push(`    <SplitView ${props.join(" ")}>`);
  }
  L.push(
    '      <SplitViewList aria-label="Inbox">',
    "        {threads.map((t) => (",
    `          <SplitViewItem key={t.id} value={t.id}${v.disabledItem ? " disabled={t.disabled}" : ""}>`,
    "            <SplitViewItemTitle>{t.from}</SplitViewItemTitle>",
    "            <SplitViewItemMeta>{t.time}</SplitViewItemMeta>",
    "            <SplitViewItemPreview>{t.subject}</SplitViewItemPreview>",
    "          </SplitViewItem>",
    "        ))}",
    "      </SplitViewList>",
    "      <SplitViewPanel>",
    "        <SplitViewBack />",
    "        {threads.map((t) => (",
    "          <SplitViewContent key={t.id} value={t.id}>",
    "            <h3>{t.subject}</h3>",
    "            <p>{t.body}</p>",
    "          </SplitViewContent>",
    "        ))}",
    "        <SplitViewEmpty>Select a message to read it.</SplitViewEmpty>",
    "      </SplitViewPanel>",
    "    </SplitView>",
    "  )",
    "}",
  );
  return L.join("\n");
}

export default playground<V>({
  file: "inbox.tsx",
  refusable: true,
  tall: true,
  controls: [
    { name: "activateOnFocus", type: "boolean", default: true },
    { name: "startEmpty", type: "boolean", default: false },
    { name: "disabledItem", type: "boolean", default: true },
    { name: "disabled", type: "boolean", default: false },
  ],
  tries: [
    { label: "Open Marco Bellini", action: "select", args: ["Marco Bellini"] },
    { label: "Open Priya Natarajan", action: "select", args: ["Priya Natarajan"] },
    { label: "Open Nobody", action: "select", args: ["Nobody"] },
  ],
  Demo,
  code,
});
