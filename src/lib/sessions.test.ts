import { expect, it } from 'vitest'
import { makeSession } from '../test/fixtures'
import { groupSessions } from './sessions'

// A settings session that already exited still waits for save/discard, and a
// cleanup-pending one already lost its process: only `running` owns a live SAS.
it('only_a_running_process_belongs_to_the_running_group', () => {
  const sessions = [
    makeSession({ id: 'live', status: 'running' }),
    makeSession({ id: 'done', status: 'exited' }),
    makeSession({ id: 'settings', status: 'setup' }),
    makeSession({ id: 'cleanup', status: 'cleanupPending' }),
    makeSession({ id: 'unknown', status: 'unknown' }),
  ]

  const groups = groupSessions(sessions)

  expect(groups.running.map((session) => session.id)).toEqual(['live'])
  expect(groups.exited.map((session) => session.id)).toEqual([
    'done',
    'settings',
    'cleanup',
    'unknown',
  ])
})

it('a_group_keeps_the_order_the_backend_gave', () => {
  const sessions = [
    makeSession({ id: 'newest', status: 'exited', startedAt: 3 }),
    makeSession({ id: 'middle', status: 'running', startedAt: 2 }),
    makeSession({ id: 'oldest', status: 'exited', startedAt: 1 }),
  ]

  const groups = groupSessions(sessions)

  expect(groups.running.map((session) => session.id)).toEqual(['middle'])
  expect(groups.exited.map((session) => session.id)).toEqual(['newest', 'oldest'])
})

it('no_records_means_two_empty_groups', () => {
  expect(groupSessions([])).toEqual({ running: [], exited: [] })
})
