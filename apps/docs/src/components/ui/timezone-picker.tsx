"use client"

import * as React from "react"
import type { Select as SelectPrimitive } from "@base-ui/react/select"
import { useAgentState } from "@/components/ui/agent"
import {
  Select,
  SelectContent,
  SelectEmpty,
  SelectFieldLabel,
  SelectGroup,
  SelectHighlight,
  SelectItem,
  SelectLabel,
  SelectSearch,
  SelectTrigger,
  SelectValue,
  useSelectQuery,
} from "@/components/ui/select"

type ChangeDetails = SelectPrimitive.Root.ChangeEventDetails

/** Abbreviations and common names each zone also answers to. */
const ALIASES: Record<string, readonly string[]> = {
  UTC: ["UTC", "GMT", "Zulu"],
  "Pacific/Honolulu": ["HST"],
  "America/Anchorage": ["AKST", "AKDT"],
  "America/Los_Angeles": ["PST", "PDT", "PT", "Pacific Time"],
  "America/Denver": ["MST", "MDT", "MT", "Mountain Time"],
  "America/Phoenix": ["MST"],
  "America/Chicago": ["CST", "CDT", "CT", "Central Time"],
  "America/New_York": ["EST", "EDT", "ET", "Eastern Time"],
  "America/Toronto": ["EST", "EDT"],
  "America/Halifax": ["AST", "ADT"],
  "America/St_Johns": ["NST", "NDT"],
  "America/Sao_Paulo": ["BRT"],
  "America/Argentina/Buenos_Aires": ["ART"],
  "America/Mexico_City": ["CST"],
  "Europe/London": ["GMT", "BST", "UK"],
  "Europe/Dublin": ["GMT", "IST"],
  "Europe/Lisbon": ["WET", "WEST"],
  "Europe/Paris": ["CET", "CEST"],
  "Europe/Berlin": ["CET", "CEST"],
  "Europe/Madrid": ["CET", "CEST"],
  "Europe/Rome": ["CET", "CEST"],
  "Europe/Amsterdam": ["CET", "CEST"],
  "Europe/Brussels": ["CET", "CEST"],
  "Europe/Zurich": ["CET", "CEST"],
  "Europe/Stockholm": ["CET", "CEST"],
  "Europe/Warsaw": ["CET", "CEST"],
  "Europe/Athens": ["EET", "EEST"],
  "Europe/Helsinki": ["EET", "EEST"],
  "Europe/Kyiv": ["EET", "EEST"],
  "Europe/Bucharest": ["EET", "EEST"],
  "Europe/Istanbul": ["TRT"],
  "Europe/Moscow": ["MSK"],
  "Africa/Lagos": ["WAT"],
  "Africa/Kinshasa": ["WAT"],
  "Africa/Cairo": ["EET", "EEST"],
  "Africa/Johannesburg": ["SAST"],
  "Africa/Maputo": ["CAT"],
  "Africa/Nairobi": ["EAT"],
  "Asia/Dubai": ["GST"],
  "Asia/Karachi": ["PKT"],
  "Asia/Kolkata": ["IST"],
  "Asia/Kathmandu": ["NPT"],
  "Asia/Yangon": ["MMT"],
  "Asia/Jakarta": ["WIB"],
  "Asia/Bangkok": ["ICT"],
  "Asia/Ho_Chi_Minh": ["ICT"],
  "Asia/Shanghai": ["CST"],
  "Asia/Hong_Kong": ["HKT"],
  "Asia/Singapore": ["SGT"],
  "Asia/Manila": ["PHT"],
  "Asia/Seoul": ["KST"],
  "Asia/Tokyo": ["JST"],
  "Australia/Perth": ["AWST"],
  "Australia/Darwin": ["ACST"],
  "Australia/Adelaide": ["ACST", "ACDT"],
  "Australia/Brisbane": ["AEST"],
  "Australia/Sydney": ["AEST", "AEDT"],
  "Australia/Melbourne": ["AEST", "AEDT"],
  "Pacific/Auckland": ["NZST", "NZDT"],
}

/** Ids some engines still list or resolve to, by the name IANA uses now. */
const CURRENT: Record<string, string> = {
  "Africa/Asmera": "Africa/Asmara",
  "America/Buenos_Aires": "America/Argentina/Buenos_Aires",
  "America/Catamarca": "America/Argentina/Catamarca",
  "America/Coral_Harbour": "America/Atikokan",
  "America/Cordoba": "America/Argentina/Cordoba",
  "America/Godthab": "America/Nuuk",
  "America/Indianapolis": "America/Indiana/Indianapolis",
  "America/Jujuy": "America/Argentina/Jujuy",
  "America/Louisville": "America/Kentucky/Louisville",
  "America/Mendoza": "America/Argentina/Mendoza",
  "Asia/Calcutta": "Asia/Kolkata",
  "Asia/Katmandu": "Asia/Kathmandu",
  "Asia/Rangoon": "Asia/Yangon",
  "Asia/Saigon": "Asia/Ho_Chi_Minh",
  "Atlantic/Faeroe": "Atlantic/Faroe",
  "Europe/Kiev": "Europe/Kyiv",
  "Pacific/Enderbury": "Pacific/Kanton",
  "Pacific/Ponape": "Pacific/Pohnpei",
  "Pacific/Truk": "Pacific/Chuuk",
}

const renamed = (id: string) => CURRENT[id] ?? id

const canonicals = new Map<string, string>()

/** The current IANA name for any id the runtime accepts, such as `US/Pacific` or `Asia/Calcutta`. */
function canonical(id: string): string {
  let found = canonicals.get(id)
  if (found === undefined) {
    try {
      found = renamed(new Intl.DateTimeFormat("en-US", { timeZone: id }).resolvedOptions().timeZone)
    } catch {
      found = id
    }
    canonicals.set(id, found)
  }
  return found
}

interface Zone {
  id: string
  region: string
  city: string
  aliases: readonly string[]
  /** City and id, folded for matching. */
  search: string
}

interface ZoneTime {
  /** `UTC+5:30` */
  offset: string
  minutes: number
  /** `14:05` */
  time: string
}

const fold = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[_/]/g, " ")

function toZone(id: string, extra: Record<string, readonly string[]> | undefined): Zone {
  const segments = id.split("/")
  const name = (s: string) => s.replace(/_/g, " ")
  const city =
    segments.length > 2
      ? `${name(segments[segments.length - 1])}, ${name(segments[segments.length - 2])}`
      : name(segments[segments.length - 1])
  return {
    id,
    region: segments.length > 1 ? segments[0] : "UTC",
    city,
    aliases: [...(ALIASES[id] ?? []), ...(extra?.[id] ?? [])],
    search: fold(`${city} ${id}`),
  }
}

/** Every zone the runtime lists, or the zones with known abbreviations where it lists none. */
function supportedZones(): string[] {
  const intl = Intl as { supportedValuesOf?: (key: "timeZone") => string[] }
  return [...(intl.supportedValuesOf?.("timeZone").map(renamed) ?? Object.keys(ALIASES)), "UTC"]
}

// One formatter per zone, reused, and each zone's reading kept for the minute it was taken in.
const formatters = new Map<string, Intl.DateTimeFormat>()
const readings = new Map<string, { minute: number; reading: ZoneTime | null }>()

function zoneTime(id: string, minute: number): ZoneTime | null {
  const cached = readings.get(id)
  if (cached?.minute === minute) return cached.reading
  let reading: ZoneTime | null = null
  try {
    let format = formatters.get(id)
    if (!format) {
      format = new Intl.DateTimeFormat("en-US", {
        timeZone: id,
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
        timeZoneName: "shortOffset",
      })
      formatters.set(id, format)
    }
    const parts = format.formatToParts(new Date(minute * 60_000))
    const part = (type: string) => parts.find((p) => p.type === type)?.value ?? ""
    const [, sign = "+", hours = "0", mins = "0"] = /^GMT(?:([+-])(\d+)(?::(\d+))?)?$/.exec(part("timeZoneName")) ?? []
    const minutes = (sign === "-" ? -1 : 1) * (Number(hours) * 60 + Number(mins))
    reading = {
      offset: `UTC${sign}${hours}${mins !== "0" ? `:${mins}` : ""}`,
      minutes,
      time: `${part("hour")}:${part("minute")}`,
    }
  } catch {
    reading = null
  }
  readings.set(id, { minute, reading })
  return reading
}

/** `+9`, `-5`, `+5:30`, `UTC+1`, `GMT-3` as minutes from UTC, with whether minutes were given. */
function readOffset(query: string): { hours: number; minutes?: number } | null {
  const match = /^(?:utc|gmt)?\s*([+-])\s*(\d{1,2})(?::?(\d{2}))?$/i.exec(query.trim())
  if (!match) return null
  const sign = match[1] === "-" ? -1 : 1
  return { hours: sign * Number(match[2]), minutes: match[3] === undefined ? undefined : sign * Number(match[3]) }
}

function matchesOffset(reading: ZoneTime | null, wanted: { hours: number; minutes?: number }): boolean {
  if (!reading) return false
  const hours = Math.trunc(reading.minutes / 60)
  if (hours !== wanted.hours) return false
  return wanted.minutes === undefined || reading.minutes % 60 === wanted.minutes
}

/** The alias that made `zone` match `query`, when its city and id did not. */
function aliasMatch(zone: Zone, query: string): string | undefined {
  const folded = fold(query.trim())
  if (!folded || zone.search.includes(folded)) return undefined
  return zone.aliases.find((a) => fold(a).startsWith(folded))
}

function matchZone(zone: Zone, query: string, minute: number | null): boolean {
  const offset = readOffset(query)
  if (offset) return minute !== null && matchesOffset(zoneTime(zone.id, minute), offset)
  const folded = fold(query.trim())
  return zone.search.includes(folded) || zone.aliases.some((a) => fold(a).startsWith(folded))
}

const noSubscribe = () => () => {}
const localZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone
const onServer = () => null

function subscribeMinute(notify: () => void) {
  let timer: ReturnType<typeof setTimeout>
  const tick = () => {
    notify()
    timer = setTimeout(tick, 60_000 - (Date.now() % 60_000))
  }
  timer = setTimeout(tick, 60_000 - (Date.now() % 60_000))
  return () => clearTimeout(timer)
}
const currentMinute = () => Math.floor(Date.now() / 60_000)

/**
 * The person's zone and the current minute, read only in the browser. The server renders
 * neither, so the markup it sends matches the first client render.
 */
function useClock() {
  const zone = React.useSyncExternalStore(noSubscribe, localZone, onServer)
  const minute = React.useSyncExternalStore(subscribeMinute, currentMinute, onServer)
  return { zone, minute }
}

const ZoneOption = React.memo(function ZoneOption({ zone, minute }: { zone: Zone; minute: number }) {
  const query = useSelectQuery() ?? ""
  const reading = zoneTime(zone.id, minute)
  const alias = readOffset(query) ? undefined : aliasMatch(zone, query)
  return (
    <SelectItem value={zone.id} label={zone.city} showIndicator>
      <span className="flex w-full min-w-0 items-center gap-2">
        <span className="truncate">
          <SelectHighlight text={zone.city} />
        </span>
        {alias && (
          <span className="shrink-0 rounded border px-1 text-[11px] leading-4 text-muted-foreground">
            <SelectHighlight text={alias} />
          </span>
        )}
        {reading && (
          <span className="ml-auto shrink-0 pl-2 font-mono text-xs text-muted-foreground">
            {reading.offset} · {reading.time}
          </span>
        )}
      </span>
    </SelectItem>
  )
})

type RootProps = Omit<
  SelectPrimitive.Root.Props<string, false>,
  | "children"
  | "items"
  | "multiple"
  | "value"
  | "defaultValue"
  | "onValueChange"
  | "itemToStringLabel"
  | "itemToStringValue"
  | "isItemEqualToValue"
>

export interface TimezonePickerProps extends RootProps {
  /** The chosen zone. Any id the runtime accepts; legacy ids such as `Asia/Calcutta` resolve to `Asia/Kolkata`. */
  value?: string | null
  /** Defaults to the person's own zone, once known in the browser. */
  defaultValue?: string | null
  /** Receives the current IANA name, such as `Asia/Kolkata`, whatever form the value or list used. */
  onValueChange?: (value: string | null, details: ChangeDetails) => void
  /** IANA zone ids to offer. Defaults to every zone the runtime supports, plus `UTC`. */
  timeZones?: readonly string[]
  /** More names a zone answers to in the search, by IANA id. */
  aliases?: Record<string, readonly string[]>
  /** A visible label. Without one, give the trigger an `aria-label`. */
  label?: React.ReactNode
  placeholder?: React.ReactNode
  searchPlaceholder?: string
  /** Styles the trigger. */
  className?: string
  "aria-label"?: string
  /** Renders the popup into the body. */
  portal?: boolean
}

interface ZoneCatalog {
  byId: Map<string, Zone>
  byCity: Map<string, Zone[]>
  regions: Map<string, Zone[]>
  items: { value: string; label: string }[]
}

function catalogOf(zones: Zone[]): ZoneCatalog {
  const byId = new Map<string, Zone>()
  const byCity = new Map<string, Zone[]>()
  const regions = new Map<string, Zone[]>()
  for (const zone of zones) {
    byId.set(zone.id, zone)
    byCity.set(zone.city, [...(byCity.get(zone.city) ?? []), zone])
    regions.set(zone.region, [...(regions.get(zone.region) ?? []), zone])
  }
  return { byId, byCity, regions, items: zones.map((z) => ({ value: z.id, label: z.city })) }
}

/** The zones on offer under current names, sorted by region then city. */
function zoneList(
  timeZones: readonly string[] | undefined,
  aliases: Record<string, readonly string[]> | undefined,
  local: string | null
): Zone[] {
  const ids = new Set(timeZones ? timeZones.map(canonical) : supportedZones())
  if (!timeZones && local) ids.add(local)
  const extra = aliases && Object.fromEntries(Object.entries(aliases).map(([id, list]) => [canonical(id), list]))
  return Array.from(ids, (id) => toZone(id, extra)).sort(
    (a, b) => a.region.localeCompare(b.region) || a.city.localeCompare(b.city)
  )
}

/**
 * The catalog, empty until the browser has taken over, so the server's list, sort order
 * and clock never meet the browser's.
 */
function useZoneCatalog(
  mounted: boolean,
  timeZones: readonly string[] | undefined,
  aliases: Record<string, readonly string[]> | undefined,
  local: string | null
): ZoneCatalog {
  return React.useMemo(
    () => catalogOf(mounted ? zoneList(timeZones, aliases, local) : []),
    [mounted, timeZones, aliases, local]
  )
}

/**
 * The chosen zone under its current name, falling back to the person's own zone when
 * uncontrolled and nothing is chosen yet.
 */
function useZoneValue(
  valueProp: string | null | undefined,
  defaultValue: string | null | undefined,
  onValueChange: TimezonePickerProps["onValueChange"],
  local: string | null,
  catalog: ZoneCatalog,
  mounted: boolean
) {
  const [chosen, change] = useAgentState<string | null | undefined, ChangeDetails>(
    valueProp,
    defaultValue,
    onValueChange as (value: string | null | undefined, details: ChangeDetails) => void
  )
  const wanted = chosen !== undefined ? chosen : local && catalog.byId.has(local) ? local : null
  const value = wanted == null ? null : mounted ? canonical(wanted) : renamed(wanted)
  return [value, change as (value: string | null, details: ChangeDetails) => void] as const
}

/** The zone to show on the trigger. Before mounting, a chosen id is named without the catalog. */
function shownZone(value: string | null, catalog: ZoneCatalog, mounted: boolean): Zone | undefined {
  if (!value) return undefined
  return catalog.byId.get(value) ?? (mounted ? undefined : toZone(value, undefined))
}

function ZoneValue({
  shown,
  minute,
  value,
  placeholder,
}: {
  shown: Zone | undefined
  minute: number | null
  value: string | null
  placeholder: React.ReactNode
}) {
  if (!shown) return <span className="text-muted-foreground">{value ?? placeholder}</span>
  const reading = minute !== null ? zoneTime(shown.id, minute) : null
  return (
    <span className="flex min-w-0 items-center gap-2">
      <span className="truncate">{shown.city}</span>
      {reading && <span className="shrink-0 font-mono text-xs text-muted-foreground">{reading.offset}</span>}
    </span>
  )
}

function TimezonePicker({
  value: valueProp,
  defaultValue,
  onValueChange,
  timeZones,
  aliases,
  label,
  placeholder = "Select a timezone",
  searchPlaceholder = "City, abbreviation or offset",
  className,
  "aria-label": ariaLabel,
  portal,
  ...props
}: TimezonePickerProps) {
  const { zone: localZone, minute } = useClock()
  const mounted = minute !== null
  const local = localZone && canonical(localZone)
  const catalog = useZoneCatalog(mounted, timeZones, aliases, local)
  const [value, change] = useZoneValue(valueProp, defaultValue, onValueChange, local, catalog, mounted)

  // Base UI hands the filter each item's label, the city, so it is looked up again here.
  const filter = React.useCallback(
    (city: string, text: string) => catalog.byCity.get(city)?.some((z) => matchZone(z, text, minute)) ?? false,
    [catalog, minute]
  )
  const shown = shownZone(value, catalog, mounted)
  // The closed popup stays mounted, so its 400-odd options wait until the trigger is wanted.
  const [wanted, setWanted] = React.useState(Boolean(props.open || props.defaultOpen))
  const want = () => setWanted(true)

  return (
    <Select<string>
      {...props}
      items={catalog.items}
      value={value}
      onValueChange={change}
      filter={filter}
      onOpenChange={(open, details) => {
        if (open) want()
        props.onOpenChange?.(open, details)
      }}
    >
      <div data-slot="timezone-picker">
        {label && <SelectFieldLabel className="mb-2">{label}</SelectFieldLabel>}
        <SelectTrigger aria-label={ariaLabel} className={className} onPointerEnter={want} onFocus={want}>
          <SelectValue>
            {() => <ZoneValue shown={shown} minute={minute} value={value} placeholder={placeholder} />}
          </SelectValue>
        </SelectTrigger>
        <SelectContent
          portal={portal}
          className="w-[var(--anchor-width)] min-w-[18rem]"
          search={<SelectSearch placeholder={searchPlaceholder} />}
          empty={<SelectEmpty>No timezones found</SelectEmpty>}
        >
          {minute !== null &&
            (wanted || props.open) &&
            Array.from(catalog.regions, ([region, list]) => (
              <SelectGroup key={region}>
                <SelectLabel className="px-2 pb-1 pt-2 text-xs text-muted-foreground">{region}</SelectLabel>
                {list.map((zone) => (
                  <ZoneOption key={zone.id} zone={zone} minute={minute} />
                ))}
              </SelectGroup>
            ))}
        </SelectContent>
      </div>
    </Select>
  )
}

export { TimezonePicker }
