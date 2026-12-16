import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { parseTemplate } from './check-issue-body.mjs'

/**
 * The issue templates are an interface three consumers share: the GitHub
 * web form, an author assembling a body by hand for the CLI or the API,
 * and the checker script. Renaming a label or dropping a required field
 * in the YAML breaks the second and third silently, so the field list,
 * the automatic labels and the blank-issue switch are pinned here
 * against literal expectations instead of being re-derived from the
 * files under test.
 */
const bugTemplate = parseTemplate(readFileSync('.github/ISSUE_TEMPLATE/bug_report.yml', 'utf8'))
const featureTemplate = parseTemplate(
  readFileSync('.github/ISSUE_TEMPLATE/feature_request.yml', 'utf8'),
)
const configPath = '.github/ISSUE_TEMPLATE/config.yml'
const configText = existsSync(configPath) ? readFileSync(configPath, 'utf8') : ''

describe('the bug report template', () => {
  it('keeps its name and automatic label', () => {
    expect(bugTemplate.name).toBe('Bug report')
    expect(bugTemplate.labels).toEqual(['bug'])
  })

  it('keeps its field list, order and required flags', () => {
    expect(bugTemplate.fields).toEqual([
      { id: 'what-happened', label: 'What happened', required: true },
      { id: 'steps', label: 'Steps to reproduce', required: true },
      { id: 'diagnostics', label: 'Diagnostics record', required: false },
      { id: 'app-version', label: 'SAS Launcher version', required: true },
      { id: 'sas-version', label: 'SAS version', required: true },
      { id: 'windows', label: 'Windows version', required: true },
      { id: 'additional-context', label: 'Additional context', required: false },
      { id: 'preflight', label: 'Before submitting', required: true },
    ])
  })
})

describe('the feature request template', () => {
  it('keeps its name and automatic label', () => {
    expect(featureTemplate.name).toBe('Feature request')
    expect(featureTemplate.labels).toEqual(['enhancement'])
  })

  it('keeps its field list, order and required flags', () => {
    expect(featureTemplate.fields).toEqual([
      { id: 'problem', label: 'The problem', required: true },
      { id: 'proposal', label: 'What you would like', required: true },
      { id: 'alternatives', label: 'Alternatives you considered', required: false },
      { id: 'preflight', label: 'Before submitting', required: true },
    ])
  })
})

describe('the template chooser configuration', () => {
  it('disables blank issues on the web', () => {
    expect(configText).toMatch(/^blank_issues_enabled:\s*false\s*$/m)
  })
})
