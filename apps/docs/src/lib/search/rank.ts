import { roleOrder, roles, type Role } from "./roles";

/** One thing the docs search can find: a component page or a guide. */
export interface SearchEntry {
  id: string;
  href: string;
  title: string;
  /** The component's slug, for its icon. Absent on guides. */
  slug?: string;
  summary: string;
  /** The sidebar section it sits in. */
  section: string;
  roles: Role[];
  /** Prop names and note titles from the page, matched only when nothing better does. */
  mentions: string[];
}

export type Match =
  | { entry: SearchEntry; by: "name"; score: number; corrected?: boolean }
  | { entry: SearchEntry; by: "role"; role: Role; said: number }
  | { entry: SearchEntry; by: "section" }
  | { entry: SearchEntry; by: "text"; mention?: string };

/** Words people type for a thing, mapped to words the docs use for it. */
const synonyms: Record<string, string> = {
  dropdown: "select combobox menu",
  modal: "dialog overlay",
  sheet: "drawer",
  popup: "overlay",
  loading: "progress skeleton shimmer",
  spinner: "progress",
  upload: "progress",
  delete: "destructive confirm",
  notification: "toast",
  banner: "alert",
  callout: "alert",
  hover: "tooltip preview",
  tag: "badge",
  chip: "badge",
  datepicker: "date",
  picker: "pick",
  chooser: "pick",
  choose: "pick",
  grid: "data table",
  typeahead: "search",
  password: "secret",
};

const words = (text: string) => text.toLowerCase().split(/[^a-z0-9+]+/).filter(Boolean);
const stem = (word: string) => word.replace(/(ings|ing|es|s)$/, "");

/** True when `word`, or a word it stands for, is one of `text`'s words, its stem or its start. */
function hits(text: string, word: string): boolean {
  const wanted = [word, ...(synonyms[word]?.split(" ") ?? [])];
  return words(text).some((have) =>
    wanted.some(
      (w) =>
        have === w ||
        stem(have) === stem(w) ||
        (w.length > 3 && have.startsWith(w)) ||
        // "searchable" still finds "search"
        (have.length >= 5 && w.startsWith(have)),
    ),
  );
}

/** Where `query` starts a word of `name`, or -1. "ai" is not in "Detail". */
export function nameAt(name: string, query: string): number {
  const q = query.trim().toLowerCase();
  if (!q) return -1;
  return name.toLowerCase().search(new RegExp(`(?<![a-z0-9])${q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`));
}

/** Edit distance with transpositions, giving up past 2. */
function distance(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 2) return 3;
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) {
    d[0][j] = j;
    for (let i = 1; i <= a.length; i++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
}

function match(entry: SearchEntry, query: string, terms: string[]): Match | null {
  const title = entry.title.toLowerCase();
  if (title === query) return { entry, by: "name", score: 3 };
  const at = nameAt(entry.title, query);
  if (at >= 0) return { entry, by: "name", score: at === 0 ? 2 : 1 };
  // A misspelt name: up to one edit per four letters, from five letters up.
  if (query.length >= 5) {
    const near = [...words(title), title.replace(/\s+/g, ""), ...(entry.slug ? [entry.slug] : [])];
    if (near.some((w) => distance(w, query) <= Math.min(2, Math.floor(query.length / 4)))) {
      return { entry, by: "name", score: 0, corrected: true };
    }
  }
  for (const role of entry.roles) {
    const said = `${roles[role].label} ${roles[role].terms}`;
    // "date input" finds a date role in the Inputs section, but the section alone is not the role
    if (terms.some((t) => hits(said, t)) && terms.every((t) => hits(said, t) || hits(entry.section, t))) {
      // Within a role, a page whose own name or summary uses the word reads as the answer
      const said = terms.every((t) => hits(entry.title, t)) ? 2 : terms.every((t) => hits(entry.summary, t)) ? 1 : 0;
      return { entry, by: "role", role, said };
    }
  }
  if (entry.section && terms.every((t) => hits(entry.section, t))) return { entry, by: "section" };
  if (terms.every((t) => hits(entry.summary, t))) return { entry, by: "text" };
  const mention = entry.mentions.find((m) => terms.every((t) => hits(m, t)));
  return mention ? { entry, by: "text", mention } : null;
}

const tier = { name: 0, role: 1, section: 2, text: 3 } as const;
const roleRank = (m: Match) => (m.by === "role" ? roleOrder.indexOf(m.role) : 0);

/**
 * Every entry the query finds, best first: by name, then by what the component does
 * (grouped in the roles' order), then by its section, then by its words.
 */
export function rank(entries: SearchEntry[], query: string): Match[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const terms = q.split(/\s+/);
  return entries
    .map((entry) => match(entry, q, terms))
    .filter((m): m is Match => m !== null)
    .sort(
      (a, b) =>
        tier[a.by] - tier[b.by] ||
        (b.by === "name" ? b.score : 0) - (a.by === "name" ? a.score : 0) ||
        roleRank(a) - roleRank(b) ||
        (b.by === "role" ? b.said : 0) - (a.by === "role" ? a.said : 0) ||
        Number(a.by === "text" && !!a.mention) - Number(b.by === "text" && !!b.mention) ||
        a.entry.title.localeCompare(b.entry.title),
    );
}
