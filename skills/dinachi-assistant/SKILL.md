---
name: dinachi-assistant
description: Builds React UI with Dinachi, a copy-paste component library on Base UI and Tailwind whose components an AI agent can also operate. Use when the user asks to add, compose, style, theme or animate Dinachi components, when a project's components/ui files import @base-ui/react and a cn helper from Dinachi, or when the user wants an AI agent to read and act on their app's UI.
---

# Dinachi

Dinachi components are copied into the project as source by a CLI, like any file the user
owns. They are built on Base UI, styled with Tailwind through semantic tokens, and register
with an optional agent bridge so a model can read and operate the page.

## Start with the project

Run this before anything else, in the app that uses the components. In a monorepo that is
the package with `components.json`, not the workspace root.

```bash
npx @dinachi/cli@latest info --json
```

It reports what you would otherwise guess:

- `initialized`: whether `components.json` exists. If false, run `init` first.
- `problems`: anything that makes the rest unreliable, such as an unreadable `components.json`
  or a config in another workspace package. Resolve these first; do not rerun `init` over a
  config that exists.
- `framework`, `isRSC`, `typescript`, `packageManager`.
- `tailwindVersion` and `tailwindCssFile`: where tokens live and which Tailwind syntax applies.
  `null` means Tailwind was not found.
- `aliases`: the import paths. `resolvedPaths`: where those files are on disk.
- `installed`: components already in the project. Use these before adding more.
- `agentBridge`: whether `agent` is installed.
- `available`: every slug by tier, and `docs`, the URL pattern for each component's docs.

Use the project's package runner in place of `npx` (`pnpm dlx`, `yarn dlx`, `bunx`).

## Workflow

1. `info --json`. If not initialized: `npx @dinachi/cli@latest init`.
2. Pick components with the table below, or [references/components.md](references/components.md) for the full list.
3. Read the docs for each before writing code, linked from the component list. A page lists
   the parts, props and a working example. Do not guess part names.
4. Add them all in one command: `npx @dinachi/cli@latest add dialog field input select`.
   Component dependencies come along on their own.
5. Import from `aliases.ui`, usually `@/components/ui/<slug>`.
6. Compose with the rules below, then run the project's type-check.

`add` options: `--yes` skips prompts, `--overwrite` replaces existing files, `--skip-install`
copies files without installing packages, `--all` adds every core component, `--motion`
adds the motion tier.

## Critical rules

Each links to wrong and right examples.

- **Compose with `render`, not `asChild`.** `<DialogTrigger render={<Button />}>`. See [rules/composition.md](rules/composition.md).
- **Style with semantic tokens.** `bg-primary`, `text-muted-foreground`, never raw palette colors or hex. See [rules/styling.md](rules/styling.md).
- **Use the variant props before writing classes.** `variant="destructive"`, `size="sm"`. Use `buttonVariants()` for a non-button element that must look like one.
- **Label every control.** A visible label through `Field`, or `aria-label` on icon buttons. People with screen readers and agents both read it.
- **Agent support is a provider, not a rewrite.** Add `agent`, wrap the app in `AgentProvider`, gate risky actions. See [rules/agent.md](rules/agent.md).
- **Motion components are opt-in.** They depend on `motion` and `add --all` skips them. See [rules/motion.md](rules/motion.md).
- **The installed files belong to the user.** Edit them when the project needs it. Never rerun `add --overwrite` over files the user changed without asking.

## Component selection

| Need | Use |
| --- | --- |
| Labelled text field with description and error | `field` (`FieldControl` is the input); `textarea` for long text |
| Toggles and checks | `checkbox`, `checkbox-group`, `switch`, `toggle` |
| Form with submit and server errors | `form`, `field`, `fieldset` for groups |
| One choice from a few visible options | `radio`, or `toggle-group` for a segmented control |
| One choice from a long list | `select`; `combobox` when the user should type to filter |
| Free text with suggestions | `autocomplete` |
| A date, or a range | `date-picker`, `date-range-picker`; `calendar` for an inline grid |
| Months, weeks, bookings | `month-picker`, `week-strip`, `time-slots`, `year-view` |
| Numbers and codes | `number-field`, `slider`, `otp-field` |
| Focused task over the page | `dialog`; `alert-dialog` to confirm something destructive |
| Panel from an edge, or a phone sheet | `drawer` |
| Anchored content | `popover`; `tooltip` for a short hint only; `preview-card` for a link preview |
| Actions on a thing | `menu`, `context-menu`, `menubar`, `toolbar` |
| Search pages and actions | `command-palette` (Cmd+K), `omnibar` (header search), `ask-bar` (plain-language requests) |
| Sections of a page | `tabs`, `accordion`, `collapsible` |
| Site and page navigation | `navigation-menu`, `breadcrumb`, `pagination`, `link` |
| Rows of data | `table` for display; `data-table` to sort, filter and select; `detail-list` for one record |
| Compare plans or values | `comparison-table`, `heat-table` |
| Status | `alert` inline, `toast` transient, `progress`, `meter`, `skeleton` while loading |
| Grouping | `card`, `separator`, `scroll-area` |

Motion-tier picks such as `animated-tabs`, `expandable-card`, `hold-to-confirm`, `sortable`
and `number-ticker` are in [rules/motion.md](rules/motion.md).

## Troubleshooting

- **`No components.json found`:** check `problems` in `info --json`, then run `init` in the app package.
- **Component not found:** the slug is wrong, or this skill is older than the CLI. `info --json` lists every valid slug.
- **Import path errors:** compare the import with `aliases.ui` and check the file is in `resolvedPaths.ui`. `init` writes the `@` alias when it is missing.
- **No colors or theme:** `tailwindCssFile` must be the CSS file the app loads. Rerun `init` to write the token block into it.
- **Animations missing on Tailwind 3:** the config needs the `tailwindcss-animate` plugin. Tailwind 4 uses `@import "tw-animate-css"` in the CSS file. `add` sets up whichever applies.
- **Files skipped:** `add` keeps existing files. Pass `--overwrite` only when replacing them is intended.
- **Package install failed:** rerun with `--skip-install` and install the listed packages with the project's package manager.

## Staying current

This skill is installed apart from the CLI and does not update itself. When `add` or `init`
prints that the skill knows fewer components than the CLI can add, tell the user to run
`npx skills update dinachi-assistant` (`-g` for a global install) and use `info --json`
for the current list meanwhile.
