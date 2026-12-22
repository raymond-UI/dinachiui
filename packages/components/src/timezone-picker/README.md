# Timezone Picker

A searchable select of IANA timezones, grouped by region, with each zone's UTC offset and current time.

## Usage

```tsx
import { TimezonePicker } from "@/components/ui/timezone-picker"

export function Settings({ onSave }: { onSave: (zone: string | null) => void }) {
  return <TimezonePicker label="Timezone" onValueChange={onSave} />
}
```

Uncontrolled, it starts on the person's own zone. A controlled `value` of `null` stays empty instead.

`onValueChange` always receives the current IANA name, such as `Asia/Kolkata`. `value`, `defaultValue` and `timeZones` also accept older names the runtime knows, such as `Asia/Calcutta` or `US/Pacific`, and show them under the current one.

Where `Intl.supportedValuesOf` is missing, the list falls back to about 60 major zones plus `UTC`.

## Searching

The search matches:

- the city, `new york`
- the IANA id, `america/new`
- an abbreviation, `pst` or `cet`, shown as a tag on the zone it found
- an offset, `+9`, `-5` or `utc+5:30`

Add names with `aliases`:

```tsx
<TimezonePicker label="Timezone" aliases={{ "Africa/Lagos": ["Abuja"] }} />
```

## Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string \| null` | | Controlled IANA id. `null` means none. |
| `defaultValue` | `string \| null` | the person's zone | Starting value when uncontrolled. |
| `onValueChange` | `(value, details) => void` | | Runs for people and agents. `details.cancel()` refuses it. |
| `timeZones` | `string[]` | every supported zone | The zones to offer. |
| `aliases` | `Record<string, string[]>` | | More names a zone answers to, by IANA id. |
| `label` | `ReactNode` | | A visible label. Without one, pass `aria-label`. |
| `placeholder` | `ReactNode` | `"Select a timezone"` | Shown while there is no value. |
| `searchPlaceholder` | `string` | `"City, abbreviation or offset"` | Hint in the search field. |
| `portal` | `boolean` | `false` | Renders the popup into the body. |
| `className` | `string` | | Styles the trigger. |

`disabled`, `readOnly`, `required`, `name`, `open` and `onOpenChange` work as on Select.

## Server rendering

The person's zone and the times are only known in the browser. The server renders the trigger alone, with the placeholder or a controlled zone's city, and no list, offsets or times. The browser fills them in after hydrating, so the two never disagree. Times update each minute.

## Agents

The picker reports as a `select`. Its value and items are city names; `select` takes a city or an IANA id, including zones past the first 50 listed. A miss names the first 50 and counts the rest.
