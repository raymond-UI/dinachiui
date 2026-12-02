import fs from 'fs-extra'
import path from 'path'
import { parseJsonWithComments } from './json.js'

export interface CompilerPathConfig {
  baseUrl: string
  paths: Record<string, string[]>
}

function matchPathPattern(pattern: string, input: string): string | null {
  if (!pattern.includes('*')) {
    return pattern === input ? '' : null
  }

  const [prefix, suffix] = pattern.split('*')
  if (!input.startsWith(prefix) || !input.endsWith(suffix)) {
    return null
  }

  return input.slice(prefix.length, input.length - suffix.length)
}

export function readCompilerPathConfig(projectRoot: string): CompilerPathConfig | null {
  const configFiles = ['tsconfig.json', 'jsconfig.json']

  for (const configFile of configFiles) {
    const configPath = path.join(projectRoot, configFile)
    if (!fs.existsSync(configPath)) {
      continue
    }

    try {
      const content = fs.readFileSync(configPath, 'utf-8')
      const parsed = parseJsonWithComments<{
        compilerOptions?: {
          baseUrl?: unknown
          paths?: Record<string, unknown>
        }
      }>(content)
      const compilerOptions = parsed.compilerOptions ?? {}
      const baseUrl = path.resolve(
        projectRoot,
        typeof compilerOptions.baseUrl === 'string' ? compilerOptions.baseUrl : '.'
      )

      const rawPaths = compilerOptions.paths ?? {}
      const paths: Record<string, string[]> = {}

      for (const [key, value] of Object.entries(rawPaths)) {
        if (!Array.isArray(value)) {
          continue
        }
        const targets = value.filter((entry): entry is string => typeof entry === 'string')
        if (targets.length > 0) {
          paths[key] = targets
        }
      }

      return { baseUrl, paths }
    } catch {
      continue
    }
  }

  return null
}

export function resolveConfiguredPath(aliasOrPath: string, projectRoot: string, compilerConfig: CompilerPathConfig | null): string {
  const normalized = aliasOrPath.replace(/\\/g, '/').trim()

  if (path.isAbsolute(normalized)) {
    return normalized
  }

  if (normalized.startsWith('./') || normalized.startsWith('../')) {
    return path.resolve(projectRoot, normalized)
  }

  if (normalized.startsWith('/')) {
    return path.resolve(projectRoot, `.${normalized}`)
  }

  if (compilerConfig) {
    for (const [pattern, targets] of Object.entries(compilerConfig.paths)) {
      const wildcard = matchPathPattern(pattern, normalized)
      if (wildcard === null) {
        continue
      }

      const target = targets[0]
      if (!target) {
        continue
      }

      const mappedTarget = target.includes('*') ? target.replace('*', wildcard) : target
      return path.resolve(compilerConfig.baseUrl, mappedTarget)
    }
  }

  if (normalized.startsWith('@/') || normalized.startsWith('~/')) {
    return path.resolve(projectRoot, normalized.slice(2))
  }

  return path.resolve(projectRoot, normalized)
}

function majorOf(version: unknown): number | null {
  if (typeof version !== 'string') return null
  const match = version.match(/^[\^~>=v\s]*(\d+)/)
  return match ? parseInt(match[1], 10) : null
}

function readJson(file: string): Record<string, unknown> | null {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf-8')) as Record<string, unknown>
  } catch {
    return null
  }
}

/**
 * The installed Tailwind wins over the declared range, which may be `catalog:`, `workspace:*`
 * or live in a monorepo root. Both are looked up from the project towards the filesystem root.
 * Null when neither is found.
 */
export function findTailwindMajorVersion(projectRoot: string): number | null {
  let declared: number | null = null
  let dir = path.resolve(projectRoot)

  while (true) {
    const installed = readJson(path.join(dir, 'node_modules', 'tailwindcss', 'package.json'))
    const installedMajor = majorOf(installed?.version)
    if (installedMajor !== null) return installedMajor

    if (declared === null) {
      const pkg = readJson(path.join(dir, 'package.json')) as {
        dependencies?: Record<string, string>
        devDependencies?: Record<string, string>
      } | null
      declared = majorOf(pkg?.dependencies?.tailwindcss ?? pkg?.devDependencies?.tailwindcss)
    }

    const parent = path.dirname(dir)
    if (parent === dir) return declared
    dir = parent
  }
}

export function detectTailwindMajorVersion(projectRoot: string): number {
  return findTailwindMajorVersion(projectRoot) ?? 4
}
