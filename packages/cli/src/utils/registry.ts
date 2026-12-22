import fs from 'fs-extra'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

export interface ComponentFile {
  name: string
  content?: string
}

/**
 * An alternative build of a component: the same exports and the same usage, implemented
 * differently. `add <name> --motion` writes this one instead of the default, to the same
 * paths, so switching builds is a reinstall and no edit to the user's app.
 */
export interface ComponentVariant {
  /** Template directory the files come from, under `packages/cli/templates/`. */
  templateDir: string
  /** Extra packages this build needs on top of the component's own. */
  dependencies?: string[]
  description: string
}

export interface Component {
  name: string
  description: string
  files: ComponentFile[]
  dependencies?: string[]
  componentDependencies?: string[]
  devDependencies?: string[]
  utilityDependencies?: string[]
  targetDir?: string
  integration?: boolean
  /** Components are `core` unless marked. The `motion` tier is opt-in and pulls in `motion`. */
  tier?: 'core' | 'motion'
  /** Alternative builds, keyed by the flag that selects them. */
  variants?: Record<string, ComponentVariant>
}

export interface UtilityFile {
  name: string
  dependencies?: string[]
}

export interface Config {
  style: string
  rsc: boolean
  tsx: boolean
  tailwind: {
    config: string
    css: string
    baseColor: string
    cssVariables: boolean
  }
  aliases: {
    components: string
    utils: string
    ui: string
    lib: string
    hooks?: string
  }
}

interface RawConfig {
  style?: unknown
  rsc?: unknown
  tsx?: unknown
  tailwind?: {
    config?: unknown
    css?: unknown
    baseColor?: unknown
    cssVariables?: unknown
  }
  aliases?: {
    components?: unknown
    utils?: unknown
    ui?: unknown
    lib?: unknown
    hooks?: unknown
  }
}

function dirnameLike(input: string): string {
  const normalized = input.replace(/\/+$/, '')
  const idx = normalized.lastIndexOf('/')
  if (idx <= 0) {
    return normalized
  }
  return normalized.slice(0, idx)
}

function normalizeConfig(raw: RawConfig): Config {
  const style = typeof raw.style === 'string' ? raw.style : 'default'
  const rsc = typeof raw.rsc === 'boolean' ? raw.rsc : false
  const tsx = typeof raw.tsx === 'boolean' ? raw.tsx : true

  const tailwindConfig = typeof raw.tailwind?.config === 'string' ? raw.tailwind.config : 'tailwind.config.js'
  const tailwindCss = typeof raw.tailwind?.css === 'string' ? raw.tailwind.css : 'src/index.css'
  const tailwindBaseColor = typeof raw.tailwind?.baseColor === 'string' ? raw.tailwind.baseColor : 'slate'
  const tailwindCssVariables = typeof raw.tailwind?.cssVariables === 'boolean' ? raw.tailwind.cssVariables : true

  const rawComponentsAlias =
    typeof raw.aliases?.components === 'string' ? raw.aliases.components : './src/components'
  const hasLegacyUiPathInComponents = rawComponentsAlias.replace(/\/+$/, '').endsWith('/ui')
  const componentsAlias = hasLegacyUiPathInComponents ? dirnameLike(rawComponentsAlias) : rawComponentsAlias
  const uiAlias = typeof raw.aliases?.ui === 'string'
    ? raw.aliases.ui
    : hasLegacyUiPathInComponents
      ? rawComponentsAlias
      : `${componentsAlias}/ui`

  const utilsAlias =
    typeof raw.aliases?.utils === 'string' ? raw.aliases.utils : './src/lib/utils'
  const libAlias =
    typeof raw.aliases?.lib === 'string' ? raw.aliases.lib : dirnameLike(utilsAlias)

  const hooksAlias =
    typeof raw.aliases?.hooks === 'string' ? raw.aliases.hooks : './src/hooks'

  return {
    style,
    rsc,
    tsx,
    tailwind: {
      config: tailwindConfig,
      css: tailwindCss,
      baseColor: tailwindBaseColor,
      cssVariables: tailwindCssVariables,
    },
    aliases: {
      components: componentsAlias,
      utils: utilsAlias,
      ui: uiAlias,
      lib: libAlias,
      hooks: hooksAlias,
    },
  }
}

// Utility registry - this defines all available utility files
export function getUtilityRegistry(): Record<string, UtilityFile> {
  return {
    cn: {
      name: 'utils',
      dependencies: ['clsx', 'tailwind-merge']
    }
  }
}

// Component registry - this defines all available components
export function getComponentRegistry(): Record<string, Component> {
  return {
    accordion: {
      name: 'accordion',
      description: 'A vertically stacked set of interactive headings that each reveal a section of content.',
      files: [{ name: 'accordion.tsx' }, { name: 'index.ts' }],
      dependencies: ['@base-ui/react', 'lucide-react'],
      componentDependencies: ['agent'],
      utilityDependencies: ['cn']
    },
    agent: {
      name: 'agent',
      description: 'Lets an AI agent read and operate the controls on a page and call actions the app offers, with a gate on every action and optional WebMCP tools.',
      files: [{ name: 'agent.tsx' }, { name: 'index.ts' }],
      dependencies: [],
    },
    alert: {
      name: 'alert',
      description: 'An inline message that stays on the page, with an optional action and dismiss.',
      files: [{ name: 'alert.tsx' }, { name: 'index.ts' }],
      dependencies: ['class-variance-authority', 'lucide-react'],
      componentDependencies: ['agent', 'button'],
      utilityDependencies: ['cn']
    },
    'alert-dialog': {
      name: 'alert-dialog',
      description: 'A modal dialog that interrupts the user with important content and expects a response.',
      files: [{ name: 'alert-dialog.tsx' }, { name: 'index.ts' }],
      dependencies: ['@base-ui/react'],
      componentDependencies: ['agent'],
      utilityDependencies: ['cn']
    },
    'ask-bar': {
      name: 'ask-bar',
      description: 'A bar docked at the bottom of the page that turns a request into a plan, read back as one editable sentence and run on a press.',
      files: [{ name: 'ask-bar.tsx' }, { name: 'index.ts' }],
      dependencies: ['@base-ui/react', 'lucide-react'],
      componentDependencies: ['agent', 'command-items'],
      utilityDependencies: ['cn']
    },
    autocomplete: {
      name: 'autocomplete',
      description: 'A text input with dynamic suggestions that helps users find and select values quickly.',
      files: [{ name: 'autocomplete.tsx' }, { name: 'index.ts' }],
      dependencies: ['@base-ui/react', 'lucide-react'],
      componentDependencies: ['agent'],
      utilityDependencies: ['cn']
    },
    avatar: {
      name: 'avatar',
      description: 'An image element with a fallback for representing a user.',
      files: [{ name: 'avatar.tsx' }, { name: 'index.ts' }],
      dependencies: ['@base-ui/react', 'class-variance-authority'],
      utilityDependencies: ['cn']
    },
    badge: {
      name: 'badge',
      description: 'A small status indicator for highlighting information.',
      files: [{ name: 'badge.tsx' }, { name: 'index.ts' }],
      dependencies: ['class-variance-authority'],
      utilityDependencies: ['cn']
    },
    breadcrumb: {
      name: 'breadcrumb',
      description: 'A trail of links to the current page that folds its middle into a menu, and a back link with the trail in a sheet on phones.',
      files: [{ name: 'breadcrumb.tsx' }, { name: 'index.ts' }],
      dependencies: ['@base-ui/react', 'lucide-react'],
      componentDependencies: ['agent', 'drawer', 'link', 'menu'],
      utilityDependencies: ['cn']
    },
    button: {
      name: 'button',
      description: 'A customizable button component with multiple variants.',
      files: [{ name: 'button.tsx' }, { name: 'index.ts' }],
      dependencies: ['@base-ui/react', 'class-variance-authority'],
      utilityDependencies: ['cn']
    },
    card: {
      name: 'card',
      description: 'A container for grouping related content with header, body, and footer sections.',
      files: [{ name: 'card.tsx' }, { name: 'index.ts' }],
      dependencies: [],
      utilityDependencies: ['cn']
    },
    checkbox: {
      name: 'checkbox',
      description: 'A control that allows the user to select one or more options from a set.',
      files: [{ name: 'checkbox.tsx' }, { name: 'index.ts' }],
      dependencies: ['@base-ui/react', 'lucide-react'],
      componentDependencies: ['agent'],
      utilityDependencies: ['cn']
    },
    'checkbox-group': {
      name: 'checkbox-group',
      description: 'A group of checkboxes that share a common state.',
      files: [{ name: 'checkbox-group.tsx' }, { name: 'index.ts' }],
      dependencies: ['@base-ui/react'],
      componentDependencies: ['agent', 'checkbox'],
      utilityDependencies: ['cn']
    },
    collapsible: {
      name: 'collapsible',
      description: 'A collapsible panel controlled by a button.',
      files: [{ name: 'collapsible.tsx' }, { name: 'index.ts' }],
      dependencies: ['@base-ui/react'],
      componentDependencies: ['agent'],
      utilityDependencies: ['cn']
    },
    combobox: {
      name: 'combobox',
      description: 'A combobox that combines text input with a selectable popup list of options.',
      files: [{ name: 'combobox.tsx' }, { name: 'index.ts' }],
      dependencies: ['@base-ui/react', 'lucide-react'],
      componentDependencies: ['agent'],
      utilityDependencies: ['cn']
    },
    'command-items': {
      name: 'command-items',
      description: 'The item, action and filter types a command palette, omnibar or assistant list share.',
      files: [{ name: 'command-items.tsx' }, { name: 'index.ts' }],
      dependencies: [],
    },
    'command-palette': {
      name: 'command-palette',
      description: 'A Cmd+K search over pages, actions and records, with groups, recents, a preview pane and sub-lists.',
      files: [{ name: 'command-palette.tsx' }, { name: 'index.ts' }],
      dependencies: ['@base-ui/react', 'lucide-react'],
      componentDependencies: ['agent', 'command-items'],
      utilityDependencies: ['cn']
    },
    'comparison-table': {
      name: 'comparison-table',
      description: 'Plans as columns and features as rows, with a sticky plan row, billing period and only-differences filter.',
      files: [{ name: 'comparison-table.tsx' }, { name: 'index.ts' }],
      dependencies: ['@base-ui/react', 'lucide-react'],
      componentDependencies: ['agent', 'button', 'select', 'switch', 'table'],
      utilityDependencies: ['cn']
    },
    'context-menu': {
      name: 'context-menu',
      description: 'A menu that appears at the pointer on right click or long press.',
      files: [{ name: 'context-menu.tsx' }, { name: 'index.ts' }],
      dependencies: ['@base-ui/react', 'lucide-react'],
      componentDependencies: ['agent'],
      utilityDependencies: ['cn']
    },
    'data-table': {
      name: 'data-table',
      description: 'A sortable, filterable, selectable table on TanStack Table, with its own phone layout.',
      files: [{ name: 'data-table.tsx' }, { name: 'index.ts' }],
      dependencies: ['@tanstack/react-table', '@tanstack/react-virtual', 'lucide-react'],
      componentDependencies: ['agent', 'button', 'checkbox', 'drawer', 'input', 'menu', 'pagination', 'select', 'skeleton', 'table', 'toggle-group'],
      utilityDependencies: ['cn']
    },
    'detail-list': {
      name: 'detail-list',
      description: 'Labelled values in a dl, with copy and inline edit per row.',
      files: [{ name: 'detail-list.tsx' }, { name: 'index.ts' }],
      dependencies: ['lucide-react'],
      componentDependencies: ['agent', 'button'],
      utilityDependencies: ['cn']
    },
    dialog: {
      name: 'dialog',
      description: 'A popup that opens on top of the entire page, providing a modal interface for user interactions.',
      files: [{ name: 'dialog.tsx' }, { name: 'index.ts' }],
      dependencies: ['@base-ui/react'],
      componentDependencies: ['agent'],
      utilityDependencies: ['cn']
    },
    drawer: {
      name: 'drawer',
      description: 'A panel that slides in from the edge of the screen for focused workflows.',
      files: [{ name: 'drawer.tsx' }, { name: 'index.ts' }],
      dependencies: ['@base-ui/react'],
      componentDependencies: ['agent'],
      utilityDependencies: ['cn']
    },
    field: {
      name: 'field',
      description: 'A component for building accessible forms with custom styling and validation.',
      files: [{ name: 'field.tsx' }, { name: 'index.ts' }],
      dependencies: ['@base-ui/react'],
      utilityDependencies: ['cn']
    },
    fieldset: {
      name: 'fieldset',
      description: 'A grouping container for related form controls with an accessible legend.',
      files: [{ name: 'fieldset.tsx' }, { name: 'index.ts' }],
      dependencies: ['@base-ui/react'],
      utilityDependencies: ['cn']
    },
    form: {
      name: 'form',
      description: 'A native form element with consolidated error handling, built on Base UI foundation.',
      files: [{ name: 'form.tsx' }, { name: 'index.ts' }],
      dependencies: ['@base-ui/react'],
      utilityDependencies: ['cn']
    },
    'heat-table': {
      name: 'heat-table',
      description: 'A grid of values shaded by size, with the row and column lit for the cell in focus.',
      files: [{ name: 'heat-table.tsx' }, { name: 'index.ts' }],
      dependencies: ['@tanstack/react-virtual'],
      componentDependencies: ['table'],
      utilityDependencies: ['cn']
    },
    input: {
      name: 'input',
      description: 'A customizable input field component with variants and sizes.',
      files: [{ name: 'input.tsx' }, { name: 'index.ts' }],
      dependencies: ['@base-ui/react'],
      componentDependencies: ['agent'],
      utilityDependencies: ['cn']
    },
    label: {
      name: 'label',
      description: 'A styled label component for form fields.',
      files: [{ name: 'label.tsx' }, { name: 'index.ts' }],
      dependencies: [],
      utilityDependencies: ['cn']
    },
    link: {
      name: 'link',
      description: 'A semantic anchor element with style variants and support for external links and framework router composition.',
      files: [{ name: 'link.tsx' }, { name: 'index.ts' }],
      dependencies: ['@base-ui/react', 'class-variance-authority'],
      utilityDependencies: ['cn']
    },
    listbox: {
      name: 'listbox',
      description: 'An inline list to select one or more items from, with groups and keyboard navigation.',
      files: [{ name: 'listbox.tsx' }, { name: 'index.ts' }],
      dependencies: ['@base-ui/react', 'lucide-react'],
      componentDependencies: ['agent'],
      utilityDependencies: ['cn']
    },
    menu: {
      name: 'menu',
      description: 'A popup menu for actions and options triggered by a button.',
      files: [{ name: 'menu.tsx' }, { name: 'index.ts' }],
      dependencies: ['@base-ui/react', 'lucide-react'],
      componentDependencies: ['agent'],
      utilityDependencies: ['cn']
    },
    menubar: {
      name: 'menubar',
      description: 'A visually persistent menu common in desktop applications that provides access to a consistent set of commands.',
      files: [{ name: 'menubar.tsx' }, { name: 'index.ts' }],
      dependencies: ['@base-ui/react', 'lucide-react'],
      componentDependencies: ['agent'],
      utilityDependencies: ['cn']
    },
    meter: {
      name: 'meter',
      description: 'A visual representation of a scalar measurement within a known range.',
      files: [{ name: 'meter.tsx' }, { name: 'index.ts' }],
      dependencies: ['@base-ui/react'],
      utilityDependencies: ['cn']
    },
    'navigation-menu': {
      name: 'navigation-menu',
      description: 'A collection of links and menus for website navigation.',
      files: [{ name: 'navigation-menu.tsx' }, { name: 'index.ts' }],
      dependencies: ['@base-ui/react', 'lucide-react'],
      componentDependencies: ['agent'],
      utilityDependencies: ['cn']
    },
    'number-field': {
      name: 'number-field',
      description: 'A numeric input with increment, decrement, and optional scrubbing controls.',
      files: [{ name: 'number-field.tsx' }, { name: 'index.ts' }],
      dependencies: ['@base-ui/react', 'lucide-react'],
      componentDependencies: ['agent'],
      utilityDependencies: ['cn']
    },
    'omnibar': {
      name: 'omnibar',
      description: 'A header search field that grows into scoped results with inline actions, and a full-screen search on a phone.',
      files: [{ name: 'omnibar.tsx' }, { name: 'index.ts' }],
      dependencies: ['@base-ui/react', 'lucide-react'],
      componentDependencies: ['agent', 'command-items', 'drawer'],
      utilityDependencies: ['cn']
    },
    'option-cards': {
      name: 'option-cards',
      description: 'A row of rich cards to pick one option from, such as a plan, in three layouts.',
      files: [{ name: 'option-cards.tsx' }, { name: 'index.ts' }],
      dependencies: [],
      componentDependencies: ['listbox'],
      utilityDependencies: ['cn']
    },
    'otp-field': {
      name: 'otp-field',
      description: 'A one-time password / verification code input with auto-focus, paste handling, and validation.',
      files: [{ name: 'otp-field.tsx' }, { name: 'index.ts' }],
      dependencies: ['@base-ui/react'],
      componentDependencies: ['agent'],
      utilityDependencies: ['cn']
    },
    pagination: {
      name: 'pagination',
      description: 'Pages of a list, in seven fixed slots, with gaps that open a go-to-page field.',
      files: [{ name: 'pagination.tsx' }, { name: 'index.ts' }],
      dependencies: ['lucide-react'],
      componentDependencies: ['agent', 'button'],
      utilityDependencies: ['cn']
    },
    'password-confirm': {
      name: 'password-confirm',
      description: 'A new password and its confirmation, revealed together by one switch, with a mismatch error.',
      files: [{ name: 'password-confirm.tsx' }, { name: 'index.ts' }],
      dependencies: [],
      componentDependencies: ['agent', 'field', 'password-input', 'switch'],
      utilityDependencies: ['cn']
    },
    'password-input': {
      name: 'password-input',
      description: 'A password field with a show and hide toggle that hides again when its form submits.',
      files: [{ name: 'password-input.tsx' }, { name: 'index.ts' }],
      dependencies: ['@base-ui/react', 'lucide-react'],
      componentDependencies: ['agent'],
      utilityDependencies: ['cn']
    },
    'password-strength': {
      name: 'password-strength',
      description: 'A new-password field with a strength meter and a checklist of rules that tick off as the user types.',
      files: [{ name: 'password-strength.tsx' }, { name: 'index.ts' }],
      dependencies: ['lucide-react'],
      componentDependencies: ['password-input', 'meter'],
      utilityDependencies: ['cn']
    },
    popover: {
      name: 'popover',
      description: 'An anchored floating panel for contextual information and lightweight interactions.',
      files: [{ name: 'popover.tsx' }, { name: 'index.ts' }],
      dependencies: ['@base-ui/react'],
      componentDependencies: ['agent'],
      utilityDependencies: ['cn']
    },
    'preview-card': {
      name: 'preview-card',
      description: 'A popup that appears when a link is hovered, showing a preview for sighted users.',
      files: [{ name: 'preview-card.tsx' }, { name: 'index.ts' }],
      dependencies: ['@base-ui/react'],
      componentDependencies: ['agent'],
      utilityDependencies: ['cn']
    },
    progress: {
      name: 'progress',
      description: 'A progress bar that communicates task completion to users and assistive technology.',
      files: [{ name: 'progress.tsx' }, { name: 'index.ts' }],
      dependencies: ['@base-ui/react'],
      utilityDependencies: ['cn']
    },
    radio: {
      name: 'radio',
      description: 'A radio input and group for selecting a single option from a set.',
      files: [{ name: 'radio.tsx' }, { name: 'index.ts' }],
      dependencies: ['@base-ui/react'],
      componentDependencies: ['agent'],
      utilityDependencies: ['cn']
    },
    'scroll-area': {
      name: 'scroll-area',
      description: 'A custom scroll container with styled scrollbars and optional corner rendering.',
      files: [{ name: 'scroll-area.tsx' }, { name: 'index.ts' }],
      dependencies: ['@base-ui/react'],
      utilityDependencies: ['cn']
    },
    select: {
      name: 'select',
      description: 'A common form component for choosing a predefined value in a dropdown menu.',
      files: [{ name: 'select.tsx' }, { name: 'index.ts' }],
      dependencies: ['@base-ui/react', 'lucide-react'],
      componentDependencies: ['agent'],
      utilityDependencies: ['cn']
    },
    separator: {
      name: 'separator',
      description: 'A visual divider used to separate and organize content.',
      files: [{ name: 'separator.tsx' }, { name: 'index.ts' }],
      dependencies: ['@base-ui/react'],
      utilityDependencies: ['cn']
    },
    skeleton: {
      name: 'skeleton',
      description: 'A placeholder loading animation component.',
      files: [{ name: 'skeleton.tsx' }, { name: 'index.ts' }],
      dependencies: [],
      utilityDependencies: ['cn']
    },
    calendar: {
      name: 'calendar',
      description: 'A month grid for picking a day, several days or a range, scrolled or paged.',
      files: [{ name: 'calendar.tsx' }, { name: 'index.ts' }],
      dependencies: ['@base-ui/react', 'react-day-picker', 'date-fns', 'lucide-react'],
      componentDependencies: ['agent'],
      utilityDependencies: ['cn']
    },
    'date-picker': {
      name: 'date-picker',
      description: 'A date field that reads what you type, with a calendar in a popover or a phone drawer.',
      files: [{ name: 'date-picker.tsx' }, { name: 'index.ts' }],
      dependencies: ['@base-ui/react', 'date-fns', 'lucide-react'],
      componentDependencies: ['agent', 'button', 'calendar', 'drawer', 'popover'],
      utilityDependencies: ['cn']
    },
    'timezone-picker': {
      name: 'timezone-picker',
      description: 'A searchable select of IANA timezones by region, showing each offset and local time.',
      files: [{ name: 'timezone-picker.tsx' }, { name: 'index.ts' }],
      dependencies: ['@base-ui/react'],
      componentDependencies: ['agent', 'select']
    },
    'date-range-picker': {
      name: 'date-range-picker',
      description: 'A trigger naming a range, opening presets beside a calendar, applied on Apply.',
      files: [{ name: 'date-range-picker.tsx' }, { name: 'index.ts' }],
      dependencies: ['date-fns', 'lucide-react'],
      componentDependencies: ['agent', 'button', 'calendar', 'drawer', 'popover'],
      utilityDependencies: ['cn']
    },
    'month-picker': {
      name: 'month-picker',
      description: 'Twelve months a year at a time, for a billing month or a span of months.',
      files: [{ name: 'month-picker.tsx' }, { name: 'index.ts' }],
      dependencies: ['date-fns', 'lucide-react'],
      componentDependencies: ['agent', 'calendar'],
      utilityDependencies: ['cn']
    },
    'time-slots': {
      name: 'time-slots',
      description: 'A day as a track to drag a booking across, held off busy and past time.',
      files: [{ name: 'time-slots.tsx' }, { name: 'index.ts' }],
      dependencies: ['date-fns'],
      componentDependencies: ['agent'],
      utilityDependencies: ['cn']
    },
    'week-strip': {
      name: 'week-strip',
      description: 'Days in a row that snap a week at a time, with a dot for each booking.',
      files: [{ name: 'week-strip.tsx' }, { name: 'index.ts' }],
      dependencies: ['date-fns', 'lucide-react'],
      componentDependencies: ['agent', 'calendar'],
      utilityDependencies: ['cn']
    },
    'year-view': {
      name: 'year-view',
      description: 'A year of days shaded by count, that turns a day into a filter.',
      files: [{ name: 'year-view.tsx' }, { name: 'index.ts' }],
      dependencies: ['date-fns'],
      componentDependencies: ['agent', 'calendar'],
      utilityDependencies: ['cn']
    },
    slider: {
      name: 'slider',
      description: 'An input where the user selects a value from within a given range.',
      files: [{ name: 'slider.tsx' }, { name: 'index.ts' }],
      dependencies: ['@base-ui/react'],
      componentDependencies: ['agent'],
      utilityDependencies: ['cn']
    },
    'split-view': {
      name: 'split-view',
      description: 'A list beside a detail pane that follows the keyboard, with one pane at a time on narrow screens.',
      files: [{ name: 'split-view.tsx' }, { name: 'index.ts' }],
      dependencies: ['lucide-react'],
      componentDependencies: ['agent', 'listbox'],
      utilityDependencies: ['cn']
    },
    switch: {
      name: 'switch',
      description: 'A control that allows users to toggle a setting on or off.',
      files: [{ name: 'switch.tsx' }, { name: 'index.ts' }],
      dependencies: ['@base-ui/react'],
      componentDependencies: ['agent'],
      utilityDependencies: ['cn']
    },
    table: {
      name: 'table',
      description: 'Styled native table parts, with numeric columns and a stacked phone layout.',
      files: [{ name: 'table.tsx' }, { name: 'index.ts' }],
      dependencies: [],
      utilityDependencies: ['cn']
    },
    tabs: {
      name: 'tabs',
      description: 'A component for toggling between related panels on the same page.',
      files: [{ name: 'tabs.tsx' }, { name: 'index.ts' }],
      dependencies: ['@base-ui/react'],
      componentDependencies: ['agent'],
      utilityDependencies: ['cn']
    },
    text: {
      name: 'text',
      description: 'A typography component for headings, paragraphs, and text styles.',
      files: [{ name: 'text.tsx' }, { name: 'index.ts' }],
      dependencies: ['class-variance-authority'],
      utilityDependencies: ['cn']
    },
    textarea: {
      name: 'textarea',
      description: 'A multi-line text input for longer form content.',
      files: [{ name: 'textarea.tsx' }, { name: 'index.ts' }],
      dependencies: ['@base-ui/react'],
      componentDependencies: ['agent'],
      utilityDependencies: ['cn']
    },
    toast: {
      name: 'toast',
      description: 'Generates toast notifications with support for different types, promises, actions, and global management.',
      files: [{ name: 'toast.tsx' }, { name: 'index.ts' }],
      dependencies: ['@base-ui/react', 'class-variance-authority', 'lucide-react'],
      utilityDependencies: ['cn']
    },
    toggle: {
      name: 'toggle',
      description: 'A two-state button that can be on or off.',
      files: [{ name: 'toggle.tsx' }, { name: 'index.ts' }],
      dependencies: ['@base-ui/react', 'class-variance-authority'],
      componentDependencies: ['agent'],
      utilityDependencies: ['cn']
    },
    'toggle-group': {
      name: 'toggle-group',
      description: 'A grouped set of toggles supporting single or multiple pressed states.',
      files: [{ name: 'toggle-group.tsx' }, { name: 'index.ts' }],
      dependencies: ['@base-ui/react', 'class-variance-authority'],
      componentDependencies: ['agent'],
      utilityDependencies: ['cn']
    },
    toolbar: {
      name: 'toolbar',
      description: 'A container for grouping a set of controls, such as buttons, toggle groups, or dropdown menus.',
      files: [{ name: 'toolbar.tsx' }, { name: 'index.ts' }],
      dependencies: ['@base-ui/react'],
      utilityDependencies: ['cn']
    },
    tooltip: {
      name: 'tooltip',
      description: 'A popup that displays information related to an element when the element receives keyboard focus or the mouse hovers over it.',
      files: [{ name: 'tooltip.tsx' }, { name: 'index.ts' }],
      dependencies: ['@base-ui/react'],
      utilityDependencies: ['cn']
    },
    'transfer-list': {
      name: 'transfer-list',
      description: 'Two lists side by side, with buttons that move selected items between them.',
      files: [{ name: 'transfer-list.tsx' }, { name: 'index.ts' }],
      dependencies: ['lucide-react'],
      componentDependencies: ['agent', 'button', 'listbox'],
      utilityDependencies: ['cn']
    },
    // ---- Motion tier ----------------------------------------------------
    // Opt-in. Nothing in the core tier depends on these, and installing a core
    // component never pulls in `motion`.
    'animated-icon': {
      name: 'animated-icon',
      description: 'Two icons in one place, trading with a transition instead of a swap.',
      files: [{ name: 'animated-icon.tsx' }, { name: 'index.ts' }],
      dependencies: ['motion'],
      utilityDependencies: ['cn'],
      tier: 'motion'
    },
    'animated-list': {
      name: 'animated-list',
      description: 'A list that animates entrances, exits, and the rows displaced by both.',
      files: [{ name: 'animated-list.tsx' }, { name: 'index.ts' }],
      dependencies: ['motion'],
      utilityDependencies: ['cn'],
      tier: 'motion'
    },
    'animated-tabs': {
      name: 'animated-tabs',
      description: 'Tabs whose active pill travels between triggers using a shared layout animation.',
      files: [{ name: 'animated-tabs.tsx' }, { name: 'index.ts' }],
      dependencies: ['@base-ui/react', 'motion'],
      componentDependencies: ['agent'],
      utilityDependencies: ['cn'],
      tier: 'motion'
    },
    carousel: {
      name: 'carousel',
      description: 'A carousel that snaps to where the flick was aimed, not to where it stopped.',
      files: [{ name: 'carousel.tsx' }, { name: 'index.ts' }],
      dependencies: ['motion'],
      componentDependencies: ['agent'],
      utilityDependencies: ['cn'],
      tier: 'motion'
    },
    'compare-slider': {
      name: 'compare-slider',
      description: 'A draggable divider for comparing two layers side by side.',
      files: [{ name: 'compare-slider.tsx' }, { name: 'index.ts' }],
      dependencies: ['motion'],
      componentDependencies: ['agent'],
      utilityDependencies: ['cn'],
      tier: 'motion'
    },
    'expandable-card': {
      name: 'expandable-card',
      description: 'A card that opens into its own detail view using a shared layout animation.',
      files: [{ name: 'expandable-card.tsx' }, { name: 'index.ts' }],
      dependencies: ['motion'],
      componentDependencies: ['agent'],
      utilityDependencies: ['cn'],
      tier: 'motion'
    },
    'hold-to-confirm': {
      name: 'hold-to-confirm',
      description: 'A destructive action gated behind a deliberate press-and-hold.',
      files: [{ name: 'hold-to-confirm.tsx' }, { name: 'index.ts' }],
      dependencies: ['@base-ui/react', 'motion'],
      componentDependencies: ['agent'],
      utilityDependencies: ['cn'],
      tier: 'motion'
    },
    'hold-to-reveal': {
      name: 'hold-to-reveal',
      description: 'A read-only secret that shows only while its eye toggle is pressed and held.',
      files: [{ name: 'hold-to-reveal.tsx' }, { name: 'index.ts' }],
      dependencies: ['@base-ui/react', 'lucide-react', 'motion'],
      componentDependencies: ['agent'],
      utilityDependencies: ['cn'],
      tier: 'motion'
    },
    'load-transition': {
      name: 'load-transition',
      description: 'The handover from skeleton to content, without the height jump.',
      files: [{ name: 'load-transition.tsx' }, { name: 'index.ts' }],
      dependencies: ['motion'],
      utilityDependencies: ['cn'],
      tier: 'motion'
    },
    marquee: {
      name: 'marquee',
      description: 'A seamless looping ticker that pauses on hover and focus.',
      files: [{ name: 'marquee.tsx' }, { name: 'index.ts' }],
      dependencies: ['motion'],
      utilityDependencies: ['cn'],
      tier: 'motion'
    },
    'number-ticker': {
      name: 'number-ticker',
      description: 'A number that springs to its value with tabular figures.',
      files: [{ name: 'number-ticker.tsx' }, { name: 'index.ts' }],
      dependencies: ['motion'],
      utilityDependencies: ['cn'],
      tier: 'motion'
    },
    'progress-ring': {
      name: 'progress-ring',
      description: 'A radial progress arc, spring-driven, with an indeterminate sweep.',
      files: [{ name: 'progress-ring.tsx' }, { name: 'index.ts' }],
      dependencies: ['motion'],
      utilityDependencies: ['cn'],
      tier: 'motion'
    },
    'scroll-progress': {
      name: 'scroll-progress',
      description: 'A spring-smoothed bar tracking how far a container has been scrolled.',
      files: [{ name: 'scroll-progress.tsx' }, { name: 'index.ts' }],
      dependencies: ['motion'],
      utilityDependencies: ['cn'],
      tier: 'motion'
    },
    'scroll-reveal': {
      name: 'scroll-reveal',
      description: 'Content that wipes into view with a clip-path as it enters the viewport.',
      files: [{ name: 'scroll-reveal.tsx' }, { name: 'index.ts' }],
      dependencies: ['motion'],
      utilityDependencies: ['cn'],
      tier: 'motion'
    },
    'sortable': {
      name: 'sortable',
      description: 'A list reordered by drag or by keyboard, both ending in the same place.',
      files: [{ name: 'sortable.tsx' }, { name: 'index.ts' }],
      dependencies: ['motion'],
      componentDependencies: ['agent'],
      utilityDependencies: ['cn'],
      tier: 'motion'
    },
    'stagger-list': {
      name: 'stagger-list',
      description: 'A list whose items rise into place one after another.',
      files: [{ name: 'stagger-list.tsx' }, { name: 'index.ts' }],
      dependencies: ['motion'],
      utilityDependencies: ['cn'],
      tier: 'motion'
    },
    'streaming-text': {
      name: 'streaming-text',
      description: 'Text revealed a word at a time as it streams in, without rewinding.',
      files: [{ name: 'streaming-text.tsx' }, { name: 'index.ts' }],
      dependencies: ['motion'],
      utilityDependencies: ['cn'],
      tier: 'motion'
    },
    'swipeable-row': {
      name: 'swipeable-row',
      description: 'A row whose actions are revealed by a velocity-projected swipe.',
      files: [{ name: 'swipeable-row.tsx' }, { name: 'index.ts' }],
      dependencies: ['motion'],
      componentDependencies: ['agent'],
      utilityDependencies: ['cn'],
      tier: 'motion'
    },
    'text-morph': {
      name: 'text-morph',
      description: 'Text that swaps with a blur-bridged crossfade instead of cutting.',
      files: [{ name: 'text-morph.tsx' }, { name: 'index.ts' }],
      dependencies: ['motion'],
      utilityDependencies: ['cn'],
      tier: 'motion'
    },
    'text-shimmer': {
      name: 'text-shimmer',
      description: 'A highlight sweeping across text for quiet pending states.',
      files: [{ name: 'text-shimmer.tsx' }, { name: 'index.ts' }],
      dependencies: ['motion'],
      utilityDependencies: ['cn'],
      tier: 'motion'
    },
    'json-render': {
      name: 'json-render',
      description: 'Adapter for @json-render — renders DinachiUI components from JSON specs with state binding, validation, and actions.',
      files: [
        { name: 'catalog.ts' },
        { name: 'components.tsx' },
        { name: 'registry.ts' },
        { name: 'index.ts' },
      ],
      dependencies: ['@json-render/core', '@json-render/react', 'zod'],
      componentDependencies: [
        'accordion', 'alert-dialog', 'avatar', 'badge', 'button', 'card',
        'checkbox', 'collapsible', 'dialog', 'drawer', 'fieldset', 'input',
        'number-field', 'popover', 'progress', 'radio', 'scroll-area',
        'select', 'separator', 'slider', 'switch', 'tabs',
        'text', 'textarea', 'toast', 'toggle', 'toggle-group', 'tooltip',
      ],
      targetDir: 'json-render',
      integration: true,
    }
  }
}

export async function getConfig(): Promise<Config | null> {
  const configPath = path.join(process.cwd(), 'components.json')

  if (!fs.existsSync(configPath)) {
    return null
  }

  try {
    const configContent = await fs.readFile(configPath, 'utf-8')
    const parsed = JSON.parse(configContent) as RawConfig
    return normalizeConfig(parsed)
  } catch {
    return null
  }
}

export async function updateConfig(updates: Partial<Config>): Promise<void> {
  const configPath = path.join(process.cwd(), 'components.json')
  const currentConfig = await getConfig()

  if (!currentConfig) {
    throw new Error('No configuration file found')
  }

  const newConfig: Config = {
    ...currentConfig,
    ...updates,
    tailwind: {
      ...currentConfig.tailwind,
      ...(updates.tailwind ?? {})
    },
    aliases: {
      ...currentConfig.aliases,
      ...(updates.aliases ?? {})
    }
  }
  await fs.writeFile(configPath, JSON.stringify(newConfig, null, 2))
}
