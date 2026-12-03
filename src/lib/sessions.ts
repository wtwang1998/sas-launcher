import type { Session } from '../api'

/**
 * why: The two sections of the diagnostics page: only a `running` record still owns
 * a live SAS process, so everything else — including a settings session that
 * already exited and waits for save/discard — belongs to `已退出`. The backend's
 * `is_exited` groups the same way (Exited / Setup / cleanupPending), but this
 * is a presentation decision, so it stays in the frontend.
 */
export function groupSessions(sessions: readonly Session[]): {
  running: Session[]
  exited: Session[]
} {
  const running: Session[] = []
  const exited: Session[] = []

  for (const session of sessions) {
    if (session.status === 'running') {
      running.push(session)
    } else {
      exited.push(session)
    }
  }

  return { running, exited }
}
