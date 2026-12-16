import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

/**
 * contract: The workflow rules in AGENTS.md are load-bearing instructions, not
 * background reading: dropping the worktree, pull-request or stop-at-acceptance
 * clauses would silently reopen the direct-to-main path they exist to close.
 */
const agents = readFileSync('AGENTS.md', 'utf8')
const workflowStart = agents.indexOf('\n## Workflow')
const workflowEnd = agents.indexOf('\n## ', workflowStart + 1)
const workflow =
  workflowStart >= 0 ? agents.slice(workflowStart, workflowEnd < 0 ? undefined : workflowEnd) : ''

describe('the agent workflow section', () => {
  it('exists', () => {
    expect(workflowStart).toBeGreaterThanOrEqual(0)
  })

  it('routes changes through a worktree from origin/main', () => {
    expect(workflow).toContain('git worktree add')
    expect(workflow).toContain('origin/main')
    expect(workflow).toContain('.cargo/config.toml')
    expect(workflow).toContain('target-dir')
  })

  it('keeps the local cargo config out of version control', () => {
    const ignore = readFileSync('.gitignore', 'utf8')
    expect(ignore).toMatch(/^\.cargo\/\s*$/m)
  })

  it('forbids direct pushes and stops at the pull request', () => {
    expect(workflow).toMatch(/never push to `main`/i)
    expect(workflow).toContain('pull request')
    expect(workflow).toContain('stop at the pull request')
  })

  it('points at the design note that carries the rationale', () => {
    expect(workflow).toContain('docs/design/2026-12-16-agent-workflow.md')
    expect(existsSync('docs/design/2026-12-16-agent-workflow.md')).toBe(true)
  })

  it('requires the exact squash-merge message to pass commitlint before merging', () => {
    expect(workflow).toMatch(/squash-merge/i)
    expect(workflow).toContain('100 columns')
    expect(workflow).toContain('commitlint')
    expect(workflow).toContain('gh pr merge --body')
  })
})
