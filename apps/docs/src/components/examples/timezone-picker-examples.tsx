"use client";

import { useState } from "react";
import { TimezonePicker } from "@/components/ui/timezone-picker";

export function DefaultTimezonePickerExample() {
  const [zone, setZone] = useState<string | null>(null);
  return (
    <div className="grid w-80 gap-2">
      <TimezonePicker label="Timezone" value={zone} onValueChange={setZone} />
      <p className="font-mono text-sm text-muted-foreground">{zone ?? "Your own zone"}</p>
    </div>
  );
}

const OFFICES = ["America/New_York", "America/Sao_Paulo", "Europe/London", "Africa/Lagos", "Asia/Singapore", "Australia/Sydney"];

export function OfficesTimezonePickerExample() {
  return (
    <div className="w-80">
      <TimezonePicker
        label="Office"
        timeZones={OFFICES}
        defaultValue="Europe/London"
        aliases={{ "Africa/Lagos": ["Abuja"], "Australia/Sydney": ["Melbourne"] }}
      />
    </div>
  );
}
