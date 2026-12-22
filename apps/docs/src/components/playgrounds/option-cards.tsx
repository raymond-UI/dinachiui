"use client";

import * as React from "react";
import { isAgentChange } from "@/components/ui/agent";
import {
  OptionCard,
  OptionCardBadge,
  OptionCardDescription,
  OptionCardDetail,
  OptionCardPrice,
  OptionCards,
  OptionCardTitle,
  type OptionCardsLayout,
} from "@/components/ui/option-cards";
import { playground } from "@/components/component-page/workbench";
import type { DemoProps } from "@/components/component-page/workbench-types";

const PLANS = [
  { value: "hobby", name: "Hobby", fact: "1 project", price: "$0", features: ["1 project", "Community support"] },
  { value: "pro", name: "Pro", fact: "Unlimited projects", price: "$20", recommended: true, features: ["Unlimited projects", "Agent access", "Email support"] },
  { value: "team", name: "Team", fact: "5 seats included", price: "$48", features: ["5 seats included", "Shared themes", "Priority support"] },
];

/** Contrast fills its container; rows and spotlight carry their own widths. */
const CONTRAST_WIDTH = "w-full max-w-[560px]";

type V = {
  layout: OptionCardsLayout;
  showIndicator: boolean;
  disabled: boolean;
};

function Demo({ values: v, refuse }: DemoProps<V>) {
  const { layout } = v;
  const [value, setValue] = React.useState("pro");
  return (
    <div className={layout === "contrast" ? CONTRAST_WIDTH : "flex w-full justify-center"}>
      <OptionCards
        label="Plan"
        layout={layout}
        disabled={v.disabled}
        value={value}
        onValueChange={(next, details) => {
          if (refuse && isAgentChange(details)) return details.cancel();
          setValue(next);
        }}
      >
        {PLANS.map((plan) => (
          <OptionCard key={plan.value} value={plan.value} showIndicator={v.showIndicator}>
            <OptionCardTitle>{plan.name}</OptionCardTitle>
            {plan.recommended && <OptionCardBadge>Recommended</OptionCardBadge>}
            <OptionCardDescription>{plan.fact}</OptionCardDescription>
            <OptionCardPrice>
              {plan.price} <small>/ month</small>
            </OptionCardPrice>
            <OptionCardDetail>
              <ul className="grid gap-1">
                {plan.features.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            </OptionCardDetail>
          </OptionCard>
        ))}
      </OptionCards>
    </div>
  );
}

function code(v: V, { refuse }: { refuse: boolean }): string {
  const { layout } = v;
  const spotlight = layout === "spotlight";
  const parts = ["OptionCard", "OptionCardBadge", "OptionCardDescription", "OptionCardPrice", "OptionCards", "OptionCardTitle"];
  if (spotlight) parts.push("OptionCardDetail");
  parts.sort();

  const L: string[] = [];
  L.push(`import { ${parts.join(", ")} } from "@/components/ui/option-cards"`);
  if (refuse) L.push(`import { isAgentChange } from "@/components/ui/agent"`);
  L.push("", "const plans = [");
  for (const p of PLANS) {
    const rec = p.recommended ? ", recommended: true" : "";
    const features = spotlight ? `, features: [${p.features.map((f) => `"${f}"`).join(", ")}]` : "";
    L.push(`  { value: "${p.value}", name: "${p.name}", fact: "${p.fact}", price: "${p.price}"${rec}${features} },`);
  }
  L.push("]", "", "export function PlanPicker() {", "  return (", `    <div className="${CONTRAST_WIDTH}">`);
  const body = L.length;

  const rootProps = ['label="Plan"'];
  if (layout !== "contrast") rootProps.push(`layout="${layout}"`);
  if (v.disabled) rootProps.push("disabled");
  rootProps.push('defaultValue="pro"');
  if (refuse) {
    L.push("      <OptionCards");
    rootProps.forEach((p) => L.push(`        ${p}`));
    L.push("        onValueChange={(value, details) => {", "          if (isAgentChange(details)) details.cancel()", "        }}", "      >");
  } else {
    L.push(`      <OptionCards ${rootProps.join(" ")}>`);
  }
  L.push("        {plans.map((plan) => (");
  L.push(`          <OptionCard key={plan.value} value={plan.value}${v.showIndicator || spotlight ? "" : " showIndicator={false}"}>`);
  L.push("            <OptionCardTitle>{plan.name}</OptionCardTitle>");
  L.push("            {plan.recommended && <OptionCardBadge>Recommended</OptionCardBadge>}");
  L.push("            <OptionCardDescription>{plan.fact}</OptionCardDescription>");
  L.push("            <OptionCardPrice>", "              {plan.price} <small>/ month</small>", "            </OptionCardPrice>");
  if (spotlight) {
    L.push("            <OptionCardDetail>", '              <ul className="grid gap-1">');
    L.push("                {plan.features.map((feature) => (", "                  <li key={feature}>{feature}</li>", "                ))}");
    L.push("              </ul>", "            </OptionCardDetail>");
  }
  L.push("          </OptionCard>", "        ))}", "      </OptionCards>", "    </div>", "  )", "}");
  if (layout !== "contrast") {
    L.splice(body - 1, 1);
    L.splice(L.length - 3, 1);
    for (let i = body - 1; i < L.length - 2; i++) L[i] = L[i].slice(2);
  }
  return L.join("\n");
}

export default playground<V>({
  file: "plan-picker.tsx",
  refusable: true,
  controls: [
    { name: "layout", type: "select", options: ["contrast", "rows", "spotlight"], default: "contrast" },
    { name: "showIndicator", type: "boolean", default: true },
    { name: "disabled", type: "boolean", default: false },
  ],
  tries: [
    { label: "Select Team", action: "select", args: ["Team"] },
    { label: "Select hobby by value", action: "select", args: ["hobby"] },
    { label: "Select Enterprise", action: "select", args: ["Enterprise"] },
  ],
  Demo,
  code,
});
