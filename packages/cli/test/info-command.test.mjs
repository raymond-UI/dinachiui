import test from 'node:test'
import assert from 'node:assert/strict'
import os from 'node:os'
import path from 'node:path'
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'

const cliPath = path.resolve(process.cwd(), 'dist/index.js')
const home = fs.mkdtempSync(path.join(os.tmpdir(), 'dinachi-home-'))

function run(args, cwd) {
  return execFileSync(process.execPath, [cliPath, ...args], {
    cwd,
    encoding: 'utf-8',
    env: { ...process.env, HOME: home, USERPROFILE: home, FORCE_COLOR: '0' },
  })
}

function project(deps) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'dinachi-info-test-'))
  fs.writeFileSync(path.join(root, 'package.json'), JSON.stringify({ name: 't', dependencies: deps }))
  return root
}

function initialized(deps) {
  const root = project(deps)
  fs.writeFileSync(
    path.join(root, 'components.json'),
    JSON.stringify({
      style: 'default',
      rsc: true,
      tsx: true,
      tailwind: { config: 'tailwind.config.ts', css: 'src/app/globals.css', baseColor: 'slate', cssVariables: true },
      aliases: { components: '@/components', utils: '@/lib/utils', ui: '@/components/ui', lib: '@/lib' },
    })
  )
  fs.writeFileSync(
    path.join(root, 'tsconfig.json'),
    JSON.stringify({ compilerOptions: { baseUrl: '.', paths: { '@/*': ['./src/*'] } } })
  )
  return root
}

test('info reports an uninitialized project and what it would detect', () => {
  const root = project({ react: '19.2.3', next: '16.0.0', tailwindcss: '^4.1.0' })
  fs.mkdirSync(path.join(root, 'app'))

  const info = JSON.parse(run(['info', '--json'], root))

  assert.equal(info.initialized, false)
  assert.equal(info.framework, 'next.js')
  assert.equal(info.isRSC, true)
  assert.equal(info.tailwindVersion, 4)
  assert.equal(info.tailwindConfig, null)
  assert.equal(info.resolvedPaths, null)
  assert.deepEqual(info.installed, [])
  assert.ok(info.available.core.includes('button'))
  assert.ok(info.docs.includes('{slug}'))
})

test('info resolves aliases through tsconfig paths and lists installed components', () => {
  const root = initialized({ react: '19.2.3', next: '16.0.0', tailwindcss: '^3.4.0' })
  const ui = path.join(root, 'src', 'components', 'ui')
  fs.mkdirSync(ui, { recursive: true })
  fs.writeFileSync(path.join(ui, 'button.tsx'), '')
  fs.writeFileSync(path.join(ui, 'agent.tsx'), '')
  fs.writeFileSync(path.join(ui, 'index.ts'), '')
  fs.writeFileSync(path.join(root, 'tailwind.config.ts'), '')

  const info = JSON.parse(run(['info', '--json'], root))

  assert.equal(info.initialized, true)
  assert.equal(info.tailwindVersion, 3)
  assert.equal(info.tailwindConfig, 'tailwind.config.ts')
  assert.deepEqual(info.resolvedPaths, { ui: 'src/components/ui', lib: 'src/lib', utils: 'src/lib/utils' })
  assert.deepEqual(info.installed.sort(), ['agent', 'button'])
  assert.equal(info.agentBridge, true)
})

test('info lists motion components apart from core ones', () => {
  const info = JSON.parse(run(['info', '--json'], project({ react: '19.2.3' })))

  assert.ok(info.available.motion.length > 0)
  for (const name of info.available.motion) {
    assert.ok(!info.available.core.includes(name))
  }
})

test('info without --json prints a readable summary', () => {
  const out = run(['info'], project({ react: '19.2.3' }))

  assert.match(out, /framework\s+react/)
  assert.match(out, /initialized\s+no, run npx @dinachi\/cli@latest init/)
})

test('info reads the installed Tailwind when the declared range is not a version', () => {
  const root = project({ react: '19.2.3', tailwindcss: 'catalog:' })
  const tw = path.join(root, 'node_modules', 'tailwindcss')
  fs.mkdirSync(tw, { recursive: true })
  fs.writeFileSync(path.join(tw, 'package.json'), JSON.stringify({ name: 'tailwindcss', version: '3.4.17' }))

  const info = JSON.parse(run(['info', '--json'], root))

  assert.equal(info.tailwindVersion, 3)
  assert.deepEqual(info.problems, [])
})

test('info reports broken files instead of failing or calling the project new', () => {
  const root = project({ react: '19.2.3' })
  fs.writeFileSync(path.join(root, 'package.json'), '{ "name": ')
  fs.writeFileSync(path.join(root, 'components.json'), '{ "style": ')

  const info = JSON.parse(run(['info', '--json'], root))

  assert.equal(info.initialized, false)
  assert.equal(info.tailwindVersion, null)
  assert.ok(info.problems.some((problem) => problem.startsWith('package.json is not valid JSON')))
  assert.ok(info.problems.some((problem) => problem.startsWith('components.json is not valid JSON')))
})

test('info points at the workspace package that holds components.json', () => {
  const root = project({ tailwindcss: '^4.1.0' })
  const app = path.join(root, 'apps', 'web')
  fs.mkdirSync(app, { recursive: true })
  fs.writeFileSync(path.join(app, 'components.json'), '{}')

  const info = JSON.parse(run(['info', '--json'], root))

  assert.ok(info.problems.includes('components.json found in apps/web. Run commands there instead.'))
})
