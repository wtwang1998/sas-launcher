import type { MessageKey } from '../i18n'

/**
 * A message that holds space on the page. Only two kinds do, and a receipt is
 * not one of them: the control that acted already shows the outcome (a
 * launching row turns into "running"), so a receipt is a toast instead — it
 * removes itself and never keeps the top of the page.
 *
 * - an instruction: it waits for the user to do something, so it stays where
 *   the work happens.
 * - a failure: it names something to repair, so it stays until it is fixed or
 *   dismissed.
 */
export type NoticeTarget =
  | 'form'
  | 'page'
  | 'dialog'
  | 'interface'
  | 'sas'
  | 'window'
  /** A result about one project, rendered by that project's row. */
  | 'project'

/** A repair the user can run straight from the message that reported the problem. */
export type NoticeAction = { kind: 'migrateStartup'; projectId: string }

export type Notice =
  | {
      tone: 'error'
      target: NoticeTarget
      error: unknown
      action?: NoticeAction
      /** Which project a `project`-targeted result belongs to. */
      projectId?: string
    }
  | {
      tone: 'instruction'
      target: NoticeTarget
      key: MessageKey
      values?: Record<string, string | number>
    }
