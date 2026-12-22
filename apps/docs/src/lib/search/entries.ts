import { componentDocs } from "@/content/components";
import { summaries } from "@/components/components-index/summaries";
import { getAllDocs } from "@/lib/docs";
import { docsNav } from "@/lib/docs-nav";
import type { SearchEntry } from "./rank";

const COMPONENT = "/docs/components/";

/** Props most components share, such as `value` or `className`, say nothing about any one of them. */
const SHARED_PAST = 8;
const propsOf = (slug: string) => new Set(componentDocs[slug].parts.flatMap((part) => part.props.map((prop) => prop.name)));

/** Everything the docs search can find, in sidebar order. Built at build time. */
export async function getSearchEntries(): Promise<SearchEntry[]> {
  const seen = new Map<string, number>();
  for (const slug of Object.keys(componentDocs)) for (const name of propsOf(slug)) seen.set(name, (seen.get(name) ?? 0) + 1);
  const guides = new Map((await getAllDocs()).map((d) => [`/docs/${d.slug}`, d.summary]));
  return docsNav.flatMap((section) =>
    section.items
      .flatMap((item) => [item, ...(item.children ?? [])])
      .map((item): SearchEntry => {
        if (!item.href.startsWith(COMPONENT)) {
          return {
            id: item.href,
            href: item.href,
            title: item.title,
            summary: guides.get(item.href) ?? "",
            section: section.title,
            roles: [],
            mentions: [],
          };
        }
        const slug = item.href.slice(COMPONENT.length);
        const doc = componentDocs[slug];
        const mentions = new Set([
          ...[...propsOf(slug)].filter((name) => (seen.get(name) ?? 0) <= SHARED_PAST),
          ...(doc.notes ?? []).map((note) => note.title),
        ]);
        return {
          id: item.href,
          href: item.href,
          title: item.title,
          slug,
          summary: summaries[slug] ?? doc.description,
          section: section.title,
          roles: doc.roles,
          mentions: [...mentions],
        };
      }),
  );
}
