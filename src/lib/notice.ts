import type { MessageKey } from '../i18n'

/**
 * Where an action's result belongs. There are three kinds of message, and only
 * the last two hold space on the page:
 *
 * - a receipt: the control that acted already shows the outcome (a launching
 *   row turns into "running"), so it must not keep the top of the page. The
 *   transient toast is the one exception, because it removes itself.
 * - an instruction: it waits for the user to do something, so it stays where
 *   the work happens.
 * - an ambient problem: the state of the page itself, which keeps its own place
 *   at the top and is not a notice.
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
      tone: 'success'
      target: NoticeTarget
      key: MessageKey
      values?: Record<string, string | number>
    }
