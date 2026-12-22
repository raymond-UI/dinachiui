import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

import {
  getDocumentedPublicComponents,
  publicComponents,
} from "../packages/components/src/component-inventory"
import { getComponentRegistry, type Component } from "../packages/cli/src/utils/registry.js"
import {
  indexPath,
  playgroundIndexPath,
  playgroundSlugs,
  renderIndex,
  renderPlaygroundIndex,
} from "./gen-component-docs-index"

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const repoRoot = path.resolve(__dirname, "..")

const componentsSrcDir = path.join(repoRoot, "packages/components/src")
const componentIndexPath = path.join(componentsSrcDir, "index.ts")
const docsContentDir = path.join(repoRoot, "apps/docs/src/content/components")

const ignoredSourceDirs = new Set(["hooks", "test"])

function readSourceDirectories(): string[] {
  return fs
    .readdirSync(componentsSrcDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !ignoredSourceDirs.has(entry.name))
    .map((entry) => entry.name)
    .sort()
}

function readPublicExports(): string[] {
  const source = fs.readFileSync(componentIndexPath, "utf8")

  return source
    .split("\n")
    .map((line) => {
      const match = line.match(/export \* from ['"]\.\/([^'"]+)['"]/)
      return match?.[1]
    })
    .filter(
      (slug): slug is string => Boolean(slug) && slug !== "component-inventory"
    )
    .sort()
}

function readDocumentedSlugsFromContent(): string[] {
  return fs
    .readdirSync(docsContentDir)
    .filter((file) => file.endsWith(".ts") && file !== "index.ts")
    .map((file) => file.replace(/\.ts$/, ""))
    .sort()
}

function diff(left: string[], right: string[]): string[] {
  const rightSet = new Set(right)
  return left.filter((item) => !rightSet.has(item))
}

function assertNoDiff(label: string, actual: string[], expected: string[]) {
  const missing = diff(expected, actual)
  const unexpected = diff(actual, expected)

  if (missing.length === 0 && unexpected.length === 0) {
    return
  }

  console.error(`\n${label} mismatch:`)

  if (missing.length > 0) {
    console.error(`  Missing: ${missing.join(", ")}`)
  }

  if (unexpected.length > 0) {
    console.error(`  Unexpected: ${unexpected.join(", ")}`)
  }

  process.exitCode = 1
}

const registry = getComponentRegistry()

function needsMotion(dependencies: string[] | undefined): boolean {
  return dependencies?.includes("motion") ?? false
}

/**
 * The tier of the build `add --all` installs. A variant's own dependencies belong to that
 * build alone and say nothing here: Toast is core because the build everyone gets by
 * default is core, whatever its motion build reaches for.
 */
function tierProblems(name: string, component: Component): string[] {
  const declaresTier = component.tier === "motion"
  if (declaresTier === needsMotion(component.dependencies)) return []
  return declaresTier
    ? [`  ${name}: tier is 'motion' but the entry does not depend on 'motion'`]
    : [`  ${name}: depends on 'motion' but is not in the motion tier`]
}

/**
 * The same reasoning one level down. The flag is what a user types and the only description
 * of a build they ever read, so `--motion` that installs no animation library, and an
 * animated build reachable only under some other name, are both a flag that lies.
 */
function variantProblems(name: string, component: Component): string[] {
  return Object.entries(component.variants ?? {}).flatMap(([flag, variant]) => {
    const animated = needsMotion(variant.dependencies)
    if ((flag === "motion") === animated) return []
    return animated
      ? [`  ${name}: the --${flag} build depends on 'motion' but is not keyed 'motion'`]
      : [`  ${name}: has a --motion build that does not depend on 'motion'`]
  })
}

/**
 * `add --all` and `add --motion` both read the tier off the registry, so a component
 * reaches users through whichever flag its entry claims. Nothing else declares the
 * tier, and the one signal that cannot be forgotten is the dependency: a motion
 * component imports `motion` and a core one does not.
 */
function assertTiersMatchDependencies() {
  const mismatched = Object.entries(registry)
    .filter(([, component]) => !component.integration)
    .flatMap(([name, component]) => [
      ...tierProblems(name, component),
      ...variantProblems(name, component),
    ])

  if (mismatched.length === 0) return

  console.error("\nRegistry tiers do not match their dependencies:")
  console.error(mismatched.join("\n"))
  console.error(
    "\nA motion component left in the core tier arrives with `add --all`, which is\n" +
      "meant to install nothing that pulls in an animation library. An alternative\n" +
      "build keyed by the wrong flag is the same mistake one level down: the flag is\n" +
      "the only description of that build a user ever reads.\n"
  )
  process.exitCode = 1
}

const inventorySlugs = publicComponents.map((component) => component.slug).sort()
const documentedInventorySlugs = getDocumentedPublicComponents()
  .map((component) => component.slug)
  .sort()

const sourceDirs = readSourceDirectories()
const publicExports = readPublicExports()
const docsContentSlugs = readDocumentedSlugsFromContent()

assertNoDiff("Public inventory vs component source folders", sourceDirs, inventorySlugs)
assertNoDiff("Public inventory vs package exports", publicExports, inventorySlugs)
assertNoDiff(
  "Documented inventory vs docs content",
  docsContentSlugs,
  documentedInventorySlugs
)

// Integrations are registry entries without a component of their own, so the registry
// is allowed to hold more than the inventory does — but never less, or `dinachi add`
// cannot install something the package exports.
const missingFromRegistry = diff(inventorySlugs, Object.keys(registry))
if (missingFromRegistry.length > 0) {
  console.error("\nPublic components missing from the CLI registry:")
  console.error(`  ${missingFromRegistry.join(", ")}`)
  process.exitCode = 1
}

assertTiersMatchDependencies()

// The docs bundle pages through a generated index of static imports. A content file it
// does not list is a page that 404s, so a stale index fails here rather than in production.
if (!fs.existsSync(indexPath) || fs.readFileSync(indexPath, "utf8") !== renderIndex()) {
  console.error("\nThe docs content index is stale. Run `pnpm docs:index`.")
  process.exitCode = 1
}

// Every component page opens on its playground, so a documented component without one
// would be the only page with a different hero.
assertNoDiff("Documented inventory vs docs playgrounds", playgroundSlugs(), documentedInventorySlugs)
if (!fs.existsSync(playgroundIndexPath) || fs.readFileSync(playgroundIndexPath, "utf8") !== renderPlaygroundIndex()) {
  console.error("\nThe docs playground index is stale. Run `pnpm docs:index`.")
  process.exitCode = 1
}

// The components index draws every component as a specimen, under its sidebar section.
// A slug missing from either shows an empty tile, or lands in Display by default.
const indexDir = path.join(repoRoot, "apps/docs/src/components/components-index")
const keysOf = (file: string) =>
  [...fs.readFileSync(path.join(indexDir, file), "utf8").matchAll(/^ {2}"?([a-z][a-z-]*)"?:/gm)].map((m) => m[1])
const specimenSlugs = new Set(keysOf("specimens.ts"))
const navSource = fs.readFileSync(path.join(repoRoot, "apps/docs/src/lib/docs-nav.ts"), "utf8")
for (const [label, has] of [
  ["specimen in components-index/specimens.ts", (slug: string) => specimenSlugs.has(slug)],
  ["section in lib/docs-nav.ts", (slug: string) => navSource.includes(`"${slug}"`)],
] as const) {
  const missing = documentedInventorySlugs.filter((slug) => !has(slug))
  if (missing.length > 0) {
    console.error(`\nDocumented components with no ${label}:`)
    console.error(`  ${missing.join(", ")}`)
    process.exitCode = 1
  }
}

// Search finds a component by what it does as well as its name. A page with no roles is
// reachable only by name, and a role outside the vocabulary has no label to show.
const rolesSource = fs.readFileSync(path.join(repoRoot, "apps/docs/src/lib/search/roles.ts"), "utf8")
const roles = new Set([...rolesSource.matchAll(/^ {2}"?([a-z-]+)"?: \{ label/gm)].map((m) => m[1]))
const roleProblems = readDocumentedSlugsFromContent().flatMap((slug) => {
  const source = fs.readFileSync(path.join(docsContentDir, `${slug}.ts`), "utf8")
  const listed = source.match(/^ {2}roles: \[([^\]]*)\]/m)
  if (!listed) return [`${slug}: no roles`]
  const keys = [...listed[1].matchAll(/"([^"]+)"/g)].map((m) => m[1])
  if (keys.length === 0) return [`${slug}: no roles`]
  return keys.filter((key) => !roles.has(key)).map((key) => `${slug}: unknown role "${key}"`)
})
if (roleProblems.length > 0) {
  console.error("\nComponent pages need roles from apps/docs/src/lib/search/roles.ts:")
  console.error(`  ${roleProblems.join("\n  ")}`)
  process.exitCode = 1
}

if (process.exitCode !== 1) {
  const motionTier = Object.values(registry).filter(
    (component) => component.tier === "motion"
  ).length

  console.log(
    [
      "Component inventory is in sync.",
      `Public components: ${inventorySlugs.length}`,
      `Documented components: ${documentedInventorySlugs.length}`,
      `Registry: ${Object.keys(registry).length} entries, ${motionTier} in the motion tier`,
      `Excluded source dirs: ${[...ignoredSourceDirs].join(", ")}`,
    ].join("\n")
  )
}
