/**
 * vibe-coding-workframe — Host half of the bundle.
 *
 * Registers the two bundled workflow skills with the DSH skill registry.
 * Skill bodies and every relative resource come from this package's own
 * `skills/<name>/` directory, so the skills work without any copy under
 * `~/.dsh/skills`.
 */
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const name = 'vibe-coding-workframe'
export const inject = ['skills']

const ROOT = path.dirname(fileURLToPath(import.meta.url))
const PROVIDER = 'vibe-coding-workframe'
const SKILL_NAMES = ['ai-dev-workflow', 'debug-workflow']

/** Minimal YAML frontmatter reader: key: value, single-line scalars only. */
function parseFrontmatter(source) {
  const text = source.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n')
  if (!text.startsWith('---\n')) throw new Error('SKILL.md is missing its frontmatter')
  const close = text.indexOf('\n---', 4)
  if (close < 0) throw new Error('SKILL.md frontmatter is not closed')
  const meta = {}
  for (const line of text.slice(4, close).split('\n')) {
    const match = /^([A-Za-z0-9_-]+):\s*(.*)$/.exec(line)
    if (!match) continue
    let value = match[2].trim()
    if (value.startsWith('"') && value.endsWith('"')) {
      try { value = JSON.parse(value) } catch { value = value.slice(1, -1) }
    } else if (value.startsWith("'") && value.endsWith("'")) {
      value = value.slice(1, -1).replace(/''/g, "'")
    }
    meta[match[1]] = value
  }
  const content = text.slice(close + 4).replace(/^\n+/, '')
  return { meta, content }
}

function loadSkill(skillName) {
  const dir = path.join(ROOT, 'skills', skillName)
  const file = path.join(dir, 'SKILL.md')
  const { meta, content } = parseFrontmatter(readFileSync(file, 'utf8'))
  if (meta.name !== skillName) {
    throw new Error(`SKILL.md name "${meta.name}" does not match directory "${skillName}"`)
  }
  if (!meta.description) throw new Error(`SKILL.md for "${skillName}" has no description`)
  return {
    name: skillName,
    description: meta.description,
    content,
    path: file,
    source: 'bundled',
    provider: PROVIDER,
    resourceBase: { kind: 'directory', path: dir },
    invocation: { modelInvocable: true, userInvocable: true },
  }
}

export function apply(ctx) {
  for (const skillName of SKILL_NAMES) {
    let skill
    try {
      skill = loadSkill(skillName)
    } catch (error) {
      ctx.logger.warn(`vibe-coding-workframe: skipped ${skillName}: ${error instanceof Error ? error.message : String(error)}`)
      continue
    }
    // register() returns the Cordis effect disposer, so unload/disable removes the skill.
    ctx.skills.register(skill)
  }
}
