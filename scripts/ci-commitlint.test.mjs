import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

/**
 * A force-push rewrites main without the push event's `before` commit in the
 * new history, so `commitlint --from <before>` dies on an invalid revision
 * range before it ever reads a message. The pushed-commits step has to notice
 * the missing start and validate the pushed commits another way; silently
 * skipping them would let a bad message land unchecked.
 */
const workflow = readFileSync('.github/workflows/ci.yml', 'utf8')
const stepStart = workflow.indexOf('- name: pushed commits')
const step = stepStart < 0 ? '' : workflow.slice(stepStart)

describe('the pushed-commits commitlint step survives a rewritten history', () => {
  it('exists', () => {
    expect(stepStart).toBeGreaterThanOrEqual(0)
  })

  it('checks the before commit exists before using it as a range start', () => {
    const guard = step.search(/git (cat-file -e|rev-parse --verify)/)
    const range = step.search(/commitlint --from/)
    expect(guard, 'no existence check for the before commit').toBeGreaterThanOrEqual(0)
    expect(range).toBeGreaterThan(guard)
  })

  it('falls back to the pushed commits from the event instead of the range', () => {
    expect(step).toContain('event.commits')
    expect(step).toContain('::warning::')
  })
})
