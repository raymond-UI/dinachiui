"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { FileText } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  CommandPalette,
  CommandPaletteBody,
  CommandPaletteContent,
  CommandPaletteInput,
  CommandPaletteItem,
  CommandPaletteList,
  type CommandItem,
} from "@/components/ui/command-palette";
import { ComponentIcon } from "@/components/component-icon";
import { nameAt, rank, type Match, type SearchEntry } from "@/lib/search/rank";
import { roles } from "@/lib/search/roles";
import { useSearch } from "./search-provider";

const RECENTS_KEY = "dinachi-recent-search";
const SUGGESTED = ["/docs/installation", "/docs/cli", "/docs/theming", "/docs/agent"];
/** Past this many matches by job, each job shows its first few and folds the rest. */
const FOLD_PAST = 8;
const FOLD_TO = 3;

function getRecents(): string[] {
  try {
    const raw: unknown[] = JSON.parse(localStorage.getItem(RECENTS_KEY) ?? "[]");
    // Older entries were whole items; the href is what they share with the new ones.
    return raw.map((r) => (typeof r === "string" ? r : (r as { href?: string }).href ?? "")).filter(Boolean);
  } catch {
    return [];
  }
}

function saveRecent(href: string) {
  localStorage.setItem(RECENTS_KEY, JSON.stringify([href, ...getRecents().filter((r) => r !== href)].slice(0, 5)));
}

let loading: Promise<SearchEntry[]> | undefined;
const loadEntries = () =>
  (loading ??= fetch("/search-index.json")
    .then((r) => r.json() as Promise<SearchEntry[]>)
    .catch(() => {
      loading = undefined;
      return [];
    }));

/** Rows that matched by name get the larger, two-line row. */
const byName = new WeakSet<CommandItem>();

function toItem(entry: SearchEntry): CommandItem {
  return {
    id: entry.id,
    label: entry.title,
    description: entry.summary,
    group: entry.section,
    icon: entry.slug ? <ComponentIcon slug={entry.slug} /> : <FileText aria-hidden />,
  };
}

/** The palette's `search`: ranks, then names each match's group for this query. */
function arrange(matches: Match[], items: Map<string, CommandItem>, query: string): CommandItem[] {
  const q = `“${query.trim()}”`;
  const as = (m: Match, group: string, meta?: React.ReactNode) => ({ ...items.get(m.entry.id)!, group, ...(meta ? { meta } : {}) });

  const named: CommandItem[] = [];
  const jobs = new Map<string, CommandItem[]>();
  const rest: CommandItem[] = [];
  const guides: CommandItem[] = [];
  for (const m of matches) {
    if (m.by === "name") {
      const item = as(m, m.corrected ? `Close to ${q}` : `Named ${q}`);
      byName.add(item);
      named.push(item);
    } else if (!m.entry.slug) {
      guides.push(as(m, "Guides"));
    } else if (m.by === "text") {
      rest.push(as(m, "Mentioned", m.mention && <span className="font-mono text-[11px]">{m.mention}</span>));
    } else {
      const group = m.by === "role" ? roles[m.role].label : `In ${m.entry.section}`;
      jobs.set(group, [...(jobs.get(group) ?? []), as(m, group)]);
    }
  }

  const fold = [...jobs.values()].flat().length > FOLD_PAST;
  const folded = [...jobs].flatMap(([group, list]) =>
    fold && list.length > FOLD_TO + 1
      ? [...list.slice(0, FOLD_TO), { id: `more:${group}`, label: group, group, items: list.slice(FOLD_TO) }]
      : list,
  );
  return [...named, ...folded, ...rest, ...guides];
}

function Title({ text, query }: { text: string; query: string }) {
  const at = nameAt(text, query);
  if (at < 0) return <>{text}</>;
  const end = at + query.trim().length;
  return (
    <>
      {text.slice(0, at)}
      <mark className="bg-transparent text-foreground underline decoration-muted-foreground/60 underline-offset-[3px]">
        {text.slice(at, end)}
      </mark>
      {text.slice(end)}
    </>
  );
}

const ICON = "grid size-[26px] flex-none place-items-center rounded-[7px] bg-muted text-muted-foreground group-data-[highlighted]:bg-background group-data-[highlighted]:text-foreground [&_svg]:size-4";

export function SearchModal() {
  const { isOpen, open, close } = useSearch();
  const router = useRouter();
  const [entries, setEntries] = useState<SearchEntry[] | null>(null);
  const [query, setQuery] = useState("");
  const [recent, setRecent] = useState<string[]>([]);

  // Read on opening, never on the first render, so the server's HTML still matches
  const [wasOpen, setWasOpen] = useState(isOpen);
  if (wasOpen !== isOpen) {
    setWasOpen(isOpen);
    if (isOpen) setRecent(getRecents());
  }

  useEffect(() => {
    if (isOpen && !entries) loadEntries().then(setEntries);
  }, [isOpen, entries]);

  const byId = useMemo(() => new Map((entries ?? []).map((e) => [e.id, e])), [entries]);
  const items = useMemo(() => new Map((entries ?? []).map((e) => [e.id, toItem(e)])), [entries]);
  const list = useMemo(() => [...items.values()], [items]);

  const search = useCallback(
    (level: CommandItem[], q: string) =>
      arrange(rank(level.flatMap((i) => byId.get(i.id) ?? []), q), items, q),
    [byId, items],
  );

  return (
    <CommandPalette
      items={list}
      search={search}
      recent={recent}
      suggested={SUGGESTED}
      limit={60}
      label="Search documentation"
      open={isOpen}
      onOpenChange={(next) => (next ? open() : close())}
      value={query}
      onValueChange={setQuery}
      onRun={(item) => {
        saveRecent(item.id);
        router.push(item.id);
      }}
    >
      <CommandPaletteContent className="sm:w-[640px]">
        <CommandPaletteInput placeholder="Search by name, or by what it does" />
        <CommandPaletteBody>
          <CommandPaletteList className="[scrollbar-width:auto]" empty={(q) => (entries ? `Nothing matches “${q}”` : "Loading…")}>
            {(item) => {
              if (item.items) {
                return (
                  <CommandPaletteItem
                    key={item.id}
                    item={item}
                    aria-label={`${item.items.length} more under ${item.label}`}
                    className="min-h-11 pl-[46px] text-[13px] text-muted-foreground data-[highlighted]:text-foreground sm:min-h-0 sm:py-1.5 sm:text-[12.5px]"
                  >
                    {item.items.length} more
                  </CommandPaletteItem>
                );
              }
              const two = byName.has(item);
              return (
                <CommandPaletteItem key={item.id} item={item}>
                  <span className={ICON}>{item.icon}</span>
                  <span className={cn("flex min-w-0 flex-1", two ? "flex-col" : "items-baseline gap-2")}>
                    <span className={cn("flex-none", two && "text-[14.5px] font-medium")}>
                      {two ? <Title text={item.label} query={query} /> : item.label}
                    </span>
                    {item.description && (
                      <span className={cn("truncate text-muted-foreground", two ? "text-[13px]" : "text-[12.5px]")}>
                        {item.description}
                      </span>
                    )}
                  </span>
                  {item.meta && <span className="ml-auto flex-none text-muted-foreground">{item.meta}</span>}
                </CommandPaletteItem>
              );
            }}
          </CommandPaletteList>
        </CommandPaletteBody>
      </CommandPaletteContent>
    </CommandPalette>
  );
}
