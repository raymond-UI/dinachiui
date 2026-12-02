import { Command } from 'commander'
import fs from 'fs-extra'
import path from 'path'
import chalk from 'chalk'
import { getConfig, getComponentRegistry, type Component } from '../utils/registry.js'
import { detectPackageManager } from '../utils/package-manager.js'
import { detectTailwindMajorVersion, readCompilerPathConfig, resolveConfiguredPath } from '../utils/paths.js'
import { detectProjectType, detectRsc } from './init.js'

const DOCS = 'https://www.dinachi.dev/docs/components/{slug}.md'

export interface ProjectInfo {
  cliVersion: string
  initialized: boolean
  framework: string
  isRSC: boolean
  typescript: boolean
  tailwindVersion: number
  tailwindCssFile: string
  tailwindConfig: string | null
  packageManager: string
  aliases: Record<string, string> | null
  resolvedPaths: { ui: string; lib: string; utils: string } | null
  installed: string[]
  agentBridge: boolean
  available: { core: string[]; motion: string[]; integrations: string[] }
  docs: string
}

function toRelative(projectRoot: string, target: string): string {
  return path.relative(projectRoot, target).replace(/\\/g, '/') || '.'
}

function isInstalled(component: Component, uiDir: string, libDir: string): boolean {
  const dir = component.targetDir ? path.join(libDir, component.targetDir) : uiDir
  const files = component.files.filter(file => file.name !== 'index.ts')
  return files.length > 0 && files.every(file => fs.existsSync(path.join(dir, file.name)))
}

export async function collectInfo(projectRoot: string, cliVersion: string): Promise<ProjectInfo> {
  const config = await getConfig()
  const project = detectProjectType()
  const registry = getComponentRegistry()
  const tailwindVersion = detectTailwindMajorVersion(projectRoot)

  const available = { core: [] as string[], motion: [] as string[], integrations: [] as string[] }
  for (const [name, component] of Object.entries(registry)) {
    if (component.integration) available.integrations.push(name)
    else available[component.tier ?? 'core'].push(name)
  }

  let resolvedPaths: ProjectInfo['resolvedPaths'] = null
  let installed: string[] = []

  if (config) {
    const compiler = readCompilerPathConfig(projectRoot)
    const ui = resolveConfiguredPath(config.aliases.ui, projectRoot, compiler)
    const lib = resolveConfiguredPath(config.aliases.lib, projectRoot, compiler)
    const utils = resolveConfiguredPath(config.aliases.utils, projectRoot, compiler)
    resolvedPaths = {
      ui: toRelative(projectRoot, ui),
      lib: toRelative(projectRoot, lib),
      utils: toRelative(projectRoot, utils),
    }
    installed = Object.entries(registry)
      .filter(([, component]) => isInstalled(component, ui, lib))
      .map(([name]) => name)
  }

  const tailwindConfig = config?.tailwind.config ?? project.tailwindConfig

  return {
    cliVersion,
    initialized: config !== null,
    framework: project.framework,
    isRSC: config ? config.rsc : detectRsc(projectRoot, project.framework),
    typescript: config ? config.tsx : project.isTypeScript,
    tailwindVersion,
    tailwindCssFile: config?.tailwind.css ?? project.cssPath,
    // Tailwind 4 is configured in CSS, so a config file name means nothing there.
    tailwindConfig: tailwindVersion >= 4 ? null : tailwindConfig,
    packageManager: detectPackageManager(projectRoot),
    aliases: config ? { ...config.aliases } as Record<string, string> : null,
    resolvedPaths,
    installed,
    agentBridge: installed.includes('agent'),
    available,
    docs: DOCS,
  }
}

function printInfo(info: ProjectInfo): void {
  const row = (label: string, value: string) => console.log(`  ${chalk.dim(label.padEnd(16))}${value}`)

  console.log()
  console.log(chalk.bold('Project'))
  row('framework', info.framework)
  row('rsc', String(info.isRSC))
  row('typescript', String(info.typescript))
  row('tailwind', `v${info.tailwindVersion}`)
  row('css', info.tailwindCssFile)
  if (info.tailwindConfig) row('tailwind config', info.tailwindConfig)
  row('package manager', info.packageManager)

  console.log()
  console.log(chalk.bold('Dinachi'))
  row('cli', info.cliVersion)
  if (!info.initialized) {
    row('initialized', `no, run ${chalk.cyan('npx @dinachi/cli@latest init')}`)
  } else if (info.resolvedPaths) {
    row('components', info.resolvedPaths.ui)
    row('lib', info.resolvedPaths.lib)
    row('utils', info.resolvedPaths.utils)
    row('agent bridge', info.agentBridge ? 'installed' : 'not installed')
    row('installed', info.installed.length > 0 ? info.installed.join(', ') : 'none')
  }

  const { core, motion, integrations } = info.available
  console.log()
  row('available', `${core.length} core, ${motion.length} motion, ${integrations.length} integration`)
  row('docs', info.docs)
  console.log()
}

export function createInfoCommand(cliVersion: string): Command {
  return new Command('info')
    .description('Show the project setup and installed components, for you or an agent')
    .option('--json', 'Print JSON')
    .action(async (options: { json?: boolean }) => {
      const info = await collectInfo(process.cwd(), cliVersion)
      if (options.json) {
        console.log(JSON.stringify(info, null, 2))
        return
      }
      printInfo(info)
    })
}
