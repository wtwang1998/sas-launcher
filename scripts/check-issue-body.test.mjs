import { describe, expect, it } from 'vitest'
import { assessBody, extractHeadings, parseTemplate } from './check-issue-body.mjs'

/**
 * An issue created through the API or the CLI arrives as plain markdown: the
 * form headings and the template labels only exist if the author assembled
 * them by hand. The check behind the issue workflow has to tell that hand
 * assembled body apart from a freeform one, and the judgement is pure text
 * work, so it is pinned here with fixture bodies instead of live issues.
 */
const bugTemplate = parseTemplate(`name: Bug report
description: Something behaves differently.
labels: [bug]
body:
  - type: markdown
    attributes:
      value: |
        Intro text that renders without a heading.
  - type: textarea
    id: what-happened
    attributes:
      label: What happened
    validations:
      required: true
  - type: textarea
    id: notes
    attributes:
      label: Notes
    validations:
      required: false
  - type: checkboxes
    id: preflight
    attributes:
      label: Before submitting
      options:
        - label: I searched the existing issues.
          required: true
`)

const featureTemplate = parseTemplate(`name: Feature request
description: A workflow that should be easier.
labels: [enhancement]
body:
  - type: textarea
    id: problem
    attributes:
      label: The problem
    validations:
      required: true
  - type: textarea
    id: proposal
    attributes:
      label: What you would like
    validations:
      required: true
`)

const templates = [bugTemplate, featureTemplate]

const compliantBugBody = `### What happened

It broke.

### Steps to reproduce

1. Do it.

### Diagnostics record

_No response_

### Notes

_No response_

### Before submitting

- [x] I searched the existing issues.
`

describe('parseTemplate', () => {
  it('reads the name and labels from the front matter', () => {
    expect(bugTemplate.name).toBe('Bug report')
    expect(bugTemplate.labels).toEqual(['bug'])
    expect(featureTemplate.labels).toEqual(['enhancement'])
  })

  it('collects the non-markdown fields in order with their required flags', () => {
    expect(bugTemplate.fields).toEqual([
      { id: 'what-happened', label: 'What happened', required: true },
      { id: 'notes', label: 'Notes', required: false },
      { id: 'preflight', label: 'Before submitting', required: true },
    ])
  })
})

describe('extractHeadings', () => {
  it('returns heading text outside fenced code blocks', () => {
    const body = [
      '### What happened',
      '',
      'text',
      '```',
      '### Not a heading',
      '```',
      '## Second level',
    ].join('\n')
    expect(extractHeadings(body)).toEqual(['What happened', 'Second level'])
  })
})

describe('assessBody', () => {
  it('rejects a freeform body and lists the missing sections', () => {
    const result = assessBody('## Summary\n\nIt broke.\n', templates)
    expect(result.compliant).toBe(false)
    expect(result.template).toBeNull()
    // The feature template is the closest match (fewest missing sections),
    // so its missing sections are the ones reported.
    expect(result.missing).toEqual(['The problem', 'What you would like'])
  })

  it('accepts a body carrying one whole template', () => {
    const result = assessBody(compliantBugBody, templates)
    expect(result.compliant).toBe(true)
    expect(result.template).toBe('Bug report')
  })

  it('accepts a body carrying the other template', () => {
    const body = '### The problem\n\nSlow.\n\n### What you would like\n\nFaster.\n'
    const result = assessBody(body, templates)
    expect(result.compliant).toBe(true)
    expect(result.template).toBe('Feature request')
  })

  it('reports a required section left at the empty marker', () => {
    const body = compliantBugBody.replace('It broke.', '_No response_')
    const result = assessBody(body, templates)
    expect(result.compliant).toBe(false)
    expect(result.emptyRequired).toContain('What happened')
  })

  it('reports a required section holding only whitespace', () => {
    const body = compliantBugBody.replace('It broke.', '   ')
    const result = assessBody(body, templates)
    expect(result.compliant).toBe(false)
    expect(result.emptyRequired).toContain('What happened')
  })

  it('does not count a heading that only appears inside a code fence', () => {
    const body = ['```', '### What happened', '```', '', '### Notes', '', 'x'].join('\n')
    const result = assessBody(body, templates)
    expect(result.compliant).toBe(false)
    expect(result.missing).toContain('What happened')
  })

  it('treats a missing body as empty', () => {
    const result = assessBody(undefined, templates)
    expect(result.compliant).toBe(false)
    expect(result.missing.length).toBeGreaterThan(0)
  })
})
