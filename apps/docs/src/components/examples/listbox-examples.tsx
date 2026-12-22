"use client"

import * as React from "react"
import {
  Listbox,
  ListboxGroup,
  ListboxGroupLabel,
  ListboxItem,
  ListboxLabel,
  ListboxList,
  ListboxSeparator,
} from "@/components/ui/listbox"

export function ListboxGroupsExample() {
  return (
    <Listbox multiple defaultValue={["mentions", "replies", "security"]}>
      <div className="flex w-full max-w-[300px] flex-col gap-2">
        <ListboxLabel>Notify me about</ListboxLabel>
        <ListboxList>
          <ListboxGroup>
            <ListboxGroupLabel>Activity</ListboxGroupLabel>
            <ListboxItem value="mentions">
              Mentions
              <span className="ml-auto text-xs text-muted-foreground">Instant</span>
            </ListboxItem>
            <ListboxItem value="replies">Replies to my comments</ListboxItem>
            <ListboxItem value="followers">New followers</ListboxItem>
          </ListboxGroup>
          <ListboxSeparator />
          <ListboxGroup>
            <ListboxGroupLabel>Account</ListboxGroupLabel>
            <ListboxItem value="digest">
              Weekly digest
              <span className="ml-auto text-xs text-muted-foreground">Mondays</span>
            </ListboxItem>
            <ListboxItem value="security" disabled>
              Security alerts
              <span className="ml-auto text-xs text-muted-foreground">Required</span>
            </ListboxItem>
          </ListboxGroup>
        </ListboxList>
      </div>
    </Listbox>
  )
}

const files = ["README.md", "package.json", "tsconfig.json", "src/index.ts", "src/app.tsx", "vite.config.ts"]

export function ListboxOptInExample() {
  const [selected, setSelected] = React.useState<string[]>(["src/index.ts"])
  return (
    <div className="flex w-full max-w-[300px] flex-col gap-2">
      <Listbox multiple="opt-in" value={selected} onValueChange={setSelected}>
        <ListboxLabel>Files</ListboxLabel>
        <ListboxList>
          {files.map((file) => (
            <ListboxItem key={file} value={file} className="font-mono text-xs">
              {file}
            </ListboxItem>
          ))}
        </ListboxList>
      </Listbox>
      <p className="text-xs text-muted-foreground">
        {selected.length} selected. Shift adds a range, Ctrl or Cmd adds one.
      </p>
    </div>
  )
}

const sizes = ["XS", "S", "M", "L", "XL"]

export function ListboxHorizontalExample() {
  return (
    <Listbox orientation="horizontal" activateOnFocus defaultValue="M">
      <div className="flex flex-col gap-2">
        <ListboxLabel>Size</ListboxLabel>
        <ListboxList>
          {sizes.map((size) => (
            <ListboxItem key={size} value={size} showIndicator={false} className="w-10 justify-center data-[selected]:bg-primary data-[selected]:text-primary-foreground data-[selected]:data-[highlighted]:bg-primary/90">
              {size}
            </ListboxItem>
          ))}
        </ListboxList>
      </div>
    </Listbox>
  )
}

const timezones = [
  { value: "utc", label: "UTC" },
  { value: "est", label: "Eastern (EST)" },
  { value: "cet", label: "Central European (CET)" },
  { value: "jst", label: "Japan (JST)" },
]

export function ListboxControlledExample() {
  const [value, setValue] = React.useState<string | null>("cet")
  return (
    <div className="flex w-full max-w-[300px] flex-col gap-2">
      <Listbox value={value} onValueChange={setValue}>
        <ListboxLabel>Timezone</ListboxLabel>
        <ListboxList>
          {timezones.map((tz) => (
            <ListboxItem key={tz.value} value={tz.value}>
              {tz.label}
            </ListboxItem>
          ))}
        </ListboxList>
      </Listbox>
      <p className="text-xs text-muted-foreground">Value: {value ?? "none"}</p>
    </div>
  )
}
