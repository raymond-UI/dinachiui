# Agent support

`agent` is a bridge installed as source like any component. Components marked `(agent)` in
[the component list](../references/components.md) register their state and actions with it,
so a model can read the page as labelled controls and act on them by name. Adding any of
them adds `agent` too. Outside `AgentProvider` every component behaves exactly as before.

Full guide: `https://www.dinachi.dev/docs/components/agent.md`.

## Wrap once, at the app root

Incorrect, a provider per feature, or a custom registry kept beside the components:

```tsx
<AgentProvider agent={useAgent()}><SettingsForm /></AgentProvider>
<AgentProvider agent={useAgent()}><Billing /></AgentProvider>
```

Correct:

```tsx
import { AgentProvider, useAgent } from "@/components/ui/agent"

export function Providers({ children }: { children: React.ReactNode }) {
  const agent = useAgent({ allow: approveRiskySteps })
  return <AgentProvider agent={agent}>{children}</AgentProvider>
}
```

In a Next.js App Router project (`isRSC: true`), this file needs `"use client"`.

## Label for the agent the way you label for people

The agent names a control by its label. An unlabelled icon button is listed as nothing useful.

Incorrect:

```tsx
<Button variant="ghost" size="icon"><Trash2 /></Button>
```

Correct:

```tsx
<Button variant="ghost" size="icon" aria-label="Delete project"><Trash2 /></Button>
```

Use `data-agent-label` only when the agent needs a different name than the accessible one.

## Gate risky actions; do not rely on the prompt

Incorrect, trusting the model to ask first:

```tsx
<Button onClick={deleteWorkspace}>Delete workspace</Button>
// system prompt: "always ask before deleting"
```

Correct:

```tsx
<Button data-agent-confirm="This deletes the workspace for everyone" onClick={deleteWorkspace}>
  Delete workspace
</Button>

const agent = useAgent({
  allow: async (step, { signal }) => {
    if (!step.confirm) return true
    return askPerson(`${step.confirm}. Let the assistant ${step.action} "${step.label}"?`, { signal })
  },
})
```

Without `allow`, a step on a `data-agent-confirm` control fails and the agent is told only a
person can do it. Everything inside an `AlertDialog` except its cancel already needs
confirmation, and so does `hold-to-confirm`. One `data-agent-confirm` on a form covers every
control in it.

## Keep private content out of the snapshot

Whatever the snapshot lists is sent to the model provider.

- `data-agent-hidden` removes a region and everything in it.
- `data-agent-secret` reports a value as `[redacted]`. Password, one-time-code and card fields already are.
- Hide user-written content the agent does not need. It may contain prompt injection.

## Refuse by value in your own callbacks

Agent changes go through the same `onValueChange` and `onOpenChange` as a person's.

```tsx
<Select
  onValueChange={(role, details) => {
    if (role === "owner" && isAgentChange(details)) return details.cancel()
    setRole(role)
  }}
/>
```

## Offer app actions that are not a control

Incorrect, a hidden button that exists only for the agent:

```tsx
<button className="sr-only" onClick={() => archive(project.id)}>Archive</button>
```

Correct:

```tsx
useAgentAction({
  name: "archiveProject",
  description: "Archive this project. It can be restored from Settings.",
  input: z.object({ reason: z.string().optional() }),
  confirm: "Archiving hides the project from the team",
  element: cardRef,
  run: ({ reason }) => archive(project.id, reason),
})
```

`input` takes any Standard Schema that can describe itself as JSON Schema, such as zod 4.2+.

## Connect a model

```ts
const tools = agentToolsFor(agent)
const result = await runAgentTool(agent, call.name, call.input)
```

`agentToolsFor` gives `snapshot`, `query`, `act` and one tool per app action, in a shape any
model SDK accepts. Run tools in the browser as the signed-in person, so the agent has exactly
their permissions.

## Your own components

A custom control registers with `useAgentControl`. Read state inside the callback, and mark
elements that belong to it with `data-agent-part`.

```tsx
useAgentControl(() => ({
  kind: "slider",
  element: ref.current,
  value: volume,
  min: 0,
  max: 100,
  actions: { setValue: (next: number) => setVolume(next) },
}))
```
