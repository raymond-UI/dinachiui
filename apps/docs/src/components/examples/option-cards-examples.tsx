"use client"

import * as React from "react"
import {
  OptionCard,
  OptionCardBadge,
  OptionCardDescription,
  OptionCardDetail,
  OptionCardPrice,
  OptionCards,
  OptionCardTitle,
} from "@/components/ui/option-cards"

const plans = [
  { value: "hobby", name: "Hobby", fact: "1 project", price: "$0" },
  { value: "pro", name: "Pro", fact: "Unlimited projects", price: "$20", recommended: true },
  { value: "team", name: "Team", fact: "5 seats included", price: "$48" },
]

const features: Record<string, string[]> = {
  hobby: ["1 project", "Community support"],
  pro: ["Unlimited projects", "Agent access", "Email support"],
  team: ["5 seats included", "Shared themes", "Priority support"],
}

export function OptionCardsContrastExample() {
  return (
    <div className="w-full max-w-[560px]">
      <OptionCards label="Plan" defaultValue="pro">
        {plans.map((plan) => (
          <OptionCard key={plan.value} value={plan.value}>
            <OptionCardTitle>{plan.name}</OptionCardTitle>
            {plan.recommended && <OptionCardBadge>Recommended</OptionCardBadge>}
            <OptionCardDescription>{plan.fact}</OptionCardDescription>
            <OptionCardPrice>
              {plan.price} <small>/ month</small>
            </OptionCardPrice>
          </OptionCard>
        ))}
      </OptionCards>
    </div>
  )
}

export function OptionCardsRowsExample() {
  return (
    <OptionCards label="Plan" layout="rows" defaultValue="pro">
      {plans.map((plan) => (
        <OptionCard key={plan.value} value={plan.value}>
          <OptionCardTitle>{plan.name}</OptionCardTitle>
          {plan.recommended && <OptionCardBadge>Recommended</OptionCardBadge>}
          <OptionCardDescription>{plan.fact}</OptionCardDescription>
          <OptionCardPrice>
            {plan.price} <small>/ month</small>
          </OptionCardPrice>
        </OptionCard>
      ))}
    </OptionCards>
  )
}

export function OptionCardsSpotlightExample() {
  return (
    <OptionCards label="Plan" layout="spotlight" defaultValue="pro">
      {plans.map((plan) => (
        <OptionCard key={plan.value} value={plan.value}>
          <OptionCardTitle>{plan.name}</OptionCardTitle>
          {plan.recommended && <OptionCardBadge>Recommended</OptionCardBadge>}
          <OptionCardDescription>{plan.fact}</OptionCardDescription>
          <OptionCardPrice>
            {plan.price} <small>/ month</small>
          </OptionCardPrice>
          <OptionCardDetail>
            <ul className="grid gap-1">
              {features[plan.value].map((feature) => (
                <li key={feature}>{feature}</li>
              ))}
            </ul>
          </OptionCardDetail>
        </OptionCard>
      ))}
    </OptionCards>
  )
}

export function OptionCardsControlledExample() {
  const [plan, setPlan] = React.useState("hobby")
  const chosen = plans.find((p) => p.value === plan)
  return (
    <div className="flex w-full max-w-[560px] flex-col gap-3">
      <OptionCards label="Plan" value={plan} onValueChange={setPlan}>
        {plans.map((plan) => (
          <OptionCard key={plan.value} value={plan.value}>
            <OptionCardTitle>{plan.name}</OptionCardTitle>
            {plan.recommended && <OptionCardBadge>Recommended</OptionCardBadge>}
            <OptionCardDescription>{plan.fact}</OptionCardDescription>
            <OptionCardPrice>
              {plan.price} <small>/ month</small>
            </OptionCardPrice>
          </OptionCard>
        ))}
      </OptionCards>
      <p className="text-xs text-muted-foreground">
        {chosen?.name}, {chosen?.price} a month.
      </p>
    </div>
  )
}
