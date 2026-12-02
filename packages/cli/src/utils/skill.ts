import fs from 'fs-extra'
import os from 'os'
import path from 'path'
import chalk from 'chalk'
import { getComponentRegistry } from './registry.js'

const SKILL = 'dinachi-assistant'
const SKILL_LIST = path.join('references', 'components.registry.json')

export interface StaleSkill {
  path: string
  scope: 'project' | 'global'
  known: number
  total: number
}

/**
 * The agent skill is installed from GitHub with `npx skills`, apart from this CLI, and
 * nothing updates it. Its component list is checked against the CLI registry in CI, so a
 * copy that lacks a component this CLI can add is a copy from before that component.
 */
export function findStaleSkill(cwd: string, components: string[]): StaleSkill | null {
  const home = os.homedir()
  const places: Array<[string, StaleSkill['scope']]> = [
    [path.join(cwd, '.claude', 'skills'), 'project'],
    [path.join(cwd, '.agents', 'skills'), 'project'],
    [path.join(home, '.claude', 'skills'), 'global'],
    [path.join(home, '.agents', 'skills'), 'global'],
  ]

  const seen = new Set<string>()
  for (const [dir, scope] of places) {
    const skillDir = path.join(dir, SKILL)
    let real: string
    try {
      real = fs.realpathSync(skillDir)
    } catch {
      continue
    }
    if (seen.has(real)) continue
    seen.add(real)

    const known = new Set(readSlugs(path.join(real, SKILL_LIST)))
    const count = components.filter((name) => known.has(name)).length
    if (count < components.length) {
      return { path: skillDir, scope, known: count, total: components.length }
    }
  }
  return null
}

function readSlugs(file: string): string[] {
  try {
    const entries: unknown = JSON.parse(fs.readFileSync(file, 'utf-8'))
    if (!Array.isArray(entries)) return []
    return entries
      .map((entry) => (entry && typeof entry === 'object' ? (entry as { slug?: unknown }).slug : undefined))
      .filter((slug): slug is string => typeof slug === 'string')
  } catch {
    return []
  }
}

export function warnIfSkillStale(cwd: string): void {
  try {
    const stale = findStaleSkill(cwd, Object.keys(getComponentRegistry()))
    if (!stale) return
    const flag = stale.scope === 'global' ? ' -g' : ' -p'
    console.log()
    console.log(chalk.yellow(`Your ${SKILL} skill knows ${stale.known} of ${stale.total} components.`))
    console.log(`  Update it: ${chalk.cyan(`npx skills update ${SKILL}${flag}`)}`)
  } catch {
    // A note about the skill is never worth failing the command it follows.
  }
}
