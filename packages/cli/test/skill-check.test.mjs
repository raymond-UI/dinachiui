import test from 'node:test'
import assert from 'node:assert/strict'
import os from 'node:os'
import path from 'node:path'
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'

const cliPath = path.resolve(process.cwd(), 'dist/index.js')
const currentList = path.resolve(process.cwd(), '../../skills/dinachi-assistant/references/components.md')
const total = fs.readFileSync(currentList, 'utf-8').match(/^- `[a-z0-9-]+`/gm).length

function setup() {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'dinachi-home-'))
  const project = fs.mkdtempSync(path.join(os.tmpdir(), 'dinachi-skill-test-'))
  fs.writeFileSync(path.join(project, 'package.json'), JSON.stringify({ name: 't', dependencies: { react: '19.2.3' } }))
  fs.writeFileSync(
    path.join(project, 'components.json'),
    JSON.stringify({
      style: 'default',
      rsc: false,
      tsx: true,
      tailwind: { config: 'tailwind.config.ts', css: 'src/index.css', baseColor: 'slate', cssVariables: true },
      aliases: { components: './src/components', utils: './src/lib/utils', ui: './src/components/ui', lib: './src/lib' },
    })
  )
  return { home, project }
}

function installSkill(root, slugs) {
  const dir = path.join(root, 'dinachi-assistant')
  fs.mkdirSync(path.join(dir, 'references'), { recursive: true })
  fs.writeFileSync(path.join(dir, 'SKILL.md'), '---\nname: dinachi-assistant\n---\n')
  if (slugs) {
    // The line shape every release has used, so older installs are read the same way.
    const lines = slugs.map((slug) => `- \`${slug}\` - category: Form - tier: core - docs: yes`)
    fs.writeFileSync(path.join(dir, 'references/components.md'), `# Components\n\n${lines.join('\n')}\n`)
  }
  return dir
}

function add({ home, project }) {
  return execFileSync(process.execPath, [cliPath, 'add', 'button', '--skip-install'], {
    cwd: project,
    env: { ...process.env, HOME: home, USERPROFILE: home, FORCE_COLOR: '0' },
    encoding: 'utf-8',
    stdio: 'pipe',
  })
}

test('a stale global skill gets one line naming the update', () => {
  const env = setup()
  installSkill(path.join(env.home, '.agents/skills'), ['button', 'input'])

  const out = add(env)
  assert.match(out, new RegExp(`dinachi-assistant skill knows 2 of ${total} components`))
  assert.match(out, /npx skills update dinachi-assistant -g/)
})

test('a skill linked into ~/.claude is found through the link', () => {
  const env = setup()
  const real = installSkill(path.join(env.home, '.agents/skills'), ['button'])
  fs.mkdirSync(path.join(env.home, '.claude/skills'), { recursive: true })
  fs.symlinkSync(real, path.join(env.home, '.claude/skills/dinachi-assistant'))

  const out = add(env)
  assert.equal(out.match(/skill knows/g)?.length, 1)
})

test('a skill with no component list counts as knowing none', () => {
  const env = setup()
  installSkill(path.join(env.home, '.claude/skills'), null)

  assert.match(add(env), new RegExp(`knows 0 of ${total} components`))
})

test('a stale project skill is updated in the project', () => {
  const env = setup()
  installSkill(path.join(env.project, '.claude/skills'), ['button'])

  assert.match(add(env), /npx skills update dinachi-assistant -p/)
})

test('a current skill says nothing', () => {
  const env = setup()
  const dir = installSkill(path.join(env.home, '.agents/skills'), [])
  fs.copyFileSync(currentList, path.join(dir, 'references/components.md'))

  assert.doesNotMatch(add(env), /skill knows/)
})

test('no skill says nothing', () => {
  assert.doesNotMatch(add(setup()), /skill knows/)
})
