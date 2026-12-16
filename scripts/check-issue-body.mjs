/**
 * Decides whether an issue body carries a whole issue template, and posts
 * the reminder comment when it does not. Bodies created through the API or
 * the CLI are plain markdown, so the form headings and labels only exist
 * when the author assembled them by hand; this script is the check the
 * issue workflow runs on those bodies, and the same check an author can
 * run locally with --body-file before creating an issue.
 *
 * Template reading is a narrow line scan rather than a YAML parser: the
 * repository carries no YAML dependency for its scripts, and the template
 * shape this scan assumes is locked by scripts/issue-template.test.mjs,
 * so a template restructured beyond the scan fails that test instead of
 * silently disabling the check.
 */
import { execFileSync } from 'node:child_process'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

export const MARKER = '<!-- issue-template-check -->'

function unquote(value) {
  const trimmed = value.trim()
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1)
  }
  return trimmed
}

export function parseTemplate(yamlText) {
  const name = /^name:\s*(.+)$/m.exec(yamlText)?.[1]
  const labelsLine = /^labels:\s*\[(.*)\]\s*$/m.exec(yamlText)?.[1]
  const labels = labelsLine
    ? labelsLine
        .split(',')
        .map((part) => unquote(part))
        .filter(Boolean)
    : []
  const fields = []
  let current = null
  for (const line of yamlText.split(/\r?\n/)) {
    const typeMatch = /^ {2}- type:\s*(\S+)\s*$/.exec(line)
    if (typeMatch) {
      current = { type: typeMatch[1], id: null, label: null, required: false }
      fields.push(current)
      continue
    }
    if (!current) continue
    const indent = line.length - line.trimStart().length
    const text = line.trim()
    if (indent === 4 && text.startsWith('id:')) {
      current.id = unquote(text.slice('id:'.length))
    }
    // Field labels sit at six spaces; checkbox option labels sit deeper
    // behind a dash and must not be read as the field label.
    if (indent === 6 && text.startsWith('label:')) {
      current.label = unquote(text.slice('label:'.length))
    }
    // A required flag at field level, or on any checkbox option, makes the
    // whole section required for the emptiness check below.
    if ((indent === 6 || indent === 10) && text === 'required: true') {
      current.required = true
    }
  }
  return {
    name: name ? unquote(name) : null,
    labels,
    fields: fields
      .filter((field) => field.type !== 'markdown')
      .map((field) => ({ id: field.id, label: field.label, required: field.required })),
  }
}

function fenceMarker(line) {
  const trimmed = line.trimStart()
  if (trimmed.startsWith('```')) return '```'
  if (trimmed.startsWith('~~~')) return '~~~'
  return null
}

function headingText(line) {
  const match = /^(#{1,6})\s+(.*?)\s*$/.exec(line)
  if (!match) return null
  return match[2].replace(/\s+#+$/, '')
}

export function extractHeadings(body) {
  const headings = []
  let fence = null
  for (const line of String(body ?? '').split(/\r?\n/)) {
    const marker = fenceMarker(line)
    if (marker) {
      fence = fence === marker ? null : (fence ?? marker)
      continue
    }
    if (fence) continue
    const heading = headingText(line)
    if (heading) headings.push(heading)
  }
  return headings
}

function sectionContents(body) {
  const sections = new Map()
  let fence = null
  let current = null
  for (const line of String(body ?? '').split(/\r?\n/)) {
    const marker = fenceMarker(line)
    if (marker) {
      fence = fence === marker ? null : (fence ?? marker)
      if (current !== null) sections.get(current).push(line)
      continue
    }
    if (!fence) {
      const heading = headingText(line)
      if (heading) {
        current = heading
        if (!sections.has(current)) sections.set(current, [])
        continue
      }
    }
    if (current !== null) sections.get(current).push(line)
  }
  return new Map([...sections].map(([heading, lines]) => [heading, lines.join('\n')]))
}

export function assessBody(body, templates) {
  const sections = sectionContents(body)
  let best = null
  for (const template of templates) {
    const missing = template.fields
      .map((field) => field.label)
      .filter((label) => !sections.has(label))
    const emptyRequired = template.fields
      .filter((field) => field.required && sections.has(field.label))
      .filter((field) => {
        const content = sections.get(field.label).trim()
        return content === '' || content === '_No response_'
      })
      .map((field) => field.label)
    if (missing.length === 0 && emptyRequired.length === 0) {
      return { compliant: true, template: template.name, missing: [], emptyRequired: [] }
    }
    const score = missing.length + emptyRequired.length
    if (!best || score < best.score) {
      best = { score, missing, emptyRequired }
    }
  }
  return {
    compliant: false,
    template: null,
    missing: best ? best.missing : [],
    emptyRequired: best ? best.emptyRequired : [],
  }
}

function loadTemplates(dir) {
  return readdirSync(dir)
    .filter((file) => /\.ya?ml$/.test(file) && file !== 'config.yml')
    .sort()
    .map((file) => parseTemplate(readFileSync(join(dir, file), 'utf8')))
    .filter((template) => template.name && template.fields.length > 0)
}

function reminderText(result, templates) {
  const lines = [
    MARKER,
    '',
    'This issue does not match an issue template yet, so here is the reminder instead of a silent pass.',
    '',
  ]
  if (result.missing.length > 0) {
    lines.push('Missing sections:', '', ...result.missing.map((label) => `- ${label}`), '')
  }
  if (result.emptyRequired.length > 0) {
    lines.push(
      'Required sections that are still empty:',
      '',
      ...result.emptyRequired.map((label) => `- ${label}`),
      '',
    )
  }
  lines.push(
    `Edit the issue body to follow one of the templates (${templates
      .map((template) => template.name)
      .join(', ')}, headings included), and this reminder goes away on the next edit.`,
  )
  return lines.join('\n')
}

function ghJson(args) {
  return JSON.parse(execFileSync('gh', args, { encoding: 'utf8' }))
}

function syncReminderComment(issue, repoFullName, result, templates) {
  const comments = ghJson([
    'api',
    `repos/${repoFullName}/issues/${issue.number}/comments`,
    '--paginate',
  ])
  const existing = comments.find(
    (comment) => comment.user?.login === 'github-actions[bot]' && comment.body?.includes(MARKER),
  )
  if (result.compliant) {
    if (existing) {
      execFileSync('gh', [
        'api',
        `repos/${repoFullName}/issues/comments/${existing.id}`,
        '-X',
        'DELETE',
      ])
    }
    return
  }
  const body = reminderText(result, templates)
  if (existing) {
    execFileSync('gh', [
      'api',
      `repos/${repoFullName}/issues/comments/${existing.id}`,
      '-X',
      'PATCH',
      '-f',
      `body=${body}`,
    ])
  } else {
    execFileSync('gh', ['issue', 'comment', String(issue.number), '--body', body], {
      cwd: process.cwd(),
      env: { ...process.env, GH_REPO: repoFullName },
    })
  }
}

function argValue(args, flag) {
  const index = args.indexOf(flag)
  return index >= 0 ? args[index + 1] : undefined
}

function main() {
  const args = process.argv.slice(2)
  const templatesDir = argValue(args, '--templates-dir') ?? '.github/ISSUE_TEMPLATE'
  const templates = loadTemplates(templatesDir)
  const bodyFile = argValue(args, '--body-file')
  if (bodyFile) {
    const result = assessBody(readFileSync(bodyFile, 'utf8'), templates)
    console.log(JSON.stringify({ mode: 'body-file', ...result }, null, 2))
    process.exit(result.compliant ? 0 : 1)
  }
  const eventFile = argValue(args, '--event-file') ?? process.env.GITHUB_EVENT_PATH
  if (!eventFile) {
    console.error('expected --body-file or --event-file')
    process.exit(2)
  }
  const event = JSON.parse(readFileSync(eventFile, 'utf8'))
  const result = assessBody(event.issue?.body, templates)
  syncReminderComment(event.issue, event.repository.full_name, result, templates)
  console.log(JSON.stringify({ mode: 'event', ...result }, null, 2))
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main()
}
