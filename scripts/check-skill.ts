import fs from "node:fs"
import path from "node:path"

import { getComponentRegistry, repoRoot } from "./repo.ts"

/**
 * The agent skill ships to users as plain files, so nothing type-checks it. This holds the
 * parts that break quietly: the frontmatter agents load it by, links between its files, and
 * component slugs named in its prose. Its component list is generated and held by
 * `sync:check`.
 */

const name = "dinachi-assistant"
const skillDir = path.join(repoRoot, "skills", name)
const registry = getComponentRegistry()
const errors: string[] = []

function markdownFiles(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) return markdownFiles(full)
    return entry.name.endsWith(".md") ? [full] : []
  })
}

const skillFile = path.join(skillDir, "SKILL.md")
const skill = fs.readFileSync(skillFile, "utf-8")
const frontmatter = skill.match(/^---\n([\s\S]*?)\n---\n/)

if (!frontmatter) {
  errors.push("SKILL.md has no frontmatter")
} else {
  const field = (key: string) => frontmatter[1].match(new RegExp(`^${key}: (.+)$`, "m"))?.[1].trim()
  if (field("name") !== name) errors.push(`SKILL.md name must be "${name}", the directory name`)
  const description = field("description")
  if (!description) errors.push("SKILL.md has no description")
  else if (description.length > 1024) errors.push(`SKILL.md description is ${description.length} characters, over 1024`)
  const bodyLines = skill.slice(frontmatter[0].length).split("\n").length
  if (bodyLines > 500) errors.push(`SKILL.md body is ${bodyLines} lines, over 500`)
}

// A skill with scripts asks users to trust code they did not choose to run. Keep it to prose.
for (const entry of fs.readdirSync(skillDir, { recursive: true }) as string[]) {
  if (/\.(m?js|cjs|ts|py|sh)$/.test(entry)) errors.push(`${entry}: the skill ships no scripts`)
}

for (const file of markdownFiles(skillDir)) {
  const rel = path.relative(skillDir, file)
  const content = fs.readFileSync(file, "utf-8")

  if (/\/(Users|home)\/[a-z]/i.test(content)) errors.push(`${rel}: names a local absolute path`)

  for (const [, target] of content.matchAll(/\]\(([^)]+)\)/g)) {
    if (/^[a-z]+:/.test(target) || target.startsWith("#")) continue
    const resolved = path.resolve(path.dirname(file), target.split("#")[0])
    if (!fs.existsSync(resolved)) errors.push(`${rel}: link to ${target} does not resolve`)
  }

  if (rel === path.join("references", "components.md")) continue

  // A slug in a table's last column is a component the skill tells agents to add.
  for (const line of content.split("\n")) {
    if (!line.startsWith("|") || /^\|\s*-/.test(line)) continue
    const cells = line.split("|").slice(1, -1)
    const last = cells[cells.length - 1] ?? ""
    for (const [, slug] of last.matchAll(/`([a-z][a-z0-9-]*)`/g)) {
      if (!registry[slug]) errors.push(`${rel}: "${slug}" is not a component the CLI can add`)
      // The motion rules present their table as the motion tier, so a core slug there misleads.
      else if (rel === path.join("rules", "motion.md") && registry[slug].tier !== "motion") {
        errors.push(`${rel}: "${slug}" is not in the motion tier`)
      }
    }
  }
}

const evalsFile = path.join(skillDir, "evals", "evals.json")
if (fs.existsSync(evalsFile)) {
  try {
    const evals = JSON.parse(fs.readFileSync(evalsFile, "utf-8")) as { evals?: unknown[] }
    if (!Array.isArray(evals.evals) || evals.evals.length === 0) errors.push("evals/evals.json has no evals")
  } catch (error) {
    errors.push(`evals/evals.json is not JSON: ${(error as Error).message}`)
  }
}

if (errors.length > 0) {
  console.error("Agent skill check failed:")
  for (const error of errors) console.error(`  ✗ ${error}`)
  process.exit(1)
}

console.log(`✓ ${name} skill is valid`)
