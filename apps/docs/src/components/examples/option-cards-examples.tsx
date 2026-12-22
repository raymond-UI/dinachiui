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
  { value: "hobby", name: "Hobby", fact: "1 project", price: "$0", features: ["1 project", "Community support"] },
  { value: "pro", name: "Pro", fact: "Unlimited projects", price: "$20", recommended: true, features: ["Unlimited projects", "Agent access", "Email support"] },
  { value: "team", name: "Team", fact: "5 seats included", price: "$48", features: ["5 seats included", "Shared themes", "Priority support"] },
]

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
    <div className="w-full max-w-[420px]">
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
    </div>
  )
}

export function OptionCardsSpotlightExample() {
  return (
    <div className="w-full max-w-[360px]">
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
                {plan.features.map((feature) => (
                  <li key={feature}>{feature}</li>
                ))}
              </ul>
            </OptionCardDetail>
          </OptionCard>
        ))}
      </OptionCards>
    </div>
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
