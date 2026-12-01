import { expect, it } from 'vitest'
import { onHostEvent } from './host'

it('a_host_event_carries_its_payload_from_either_source', () => {
  const seen: unknown[] = []
  const stop = onHostEvent<{ kind: string; done: number }>('update-state', (payload) =>
    seen.push(payload),
  )

  document.dispatchEvent(
    new CustomEvent('update-state', { detail: { kind: 'downloading', done: 5 } }),
  )
  // A bare event has no payload, and still reaches a handler that ignores one.
  document.dispatchEvent(new Event('update-state'))

  stop()
  document.dispatchEvent(
    new CustomEvent('update-state', { detail: { kind: 'downloading', done: 6 } }),
  )

  expect(seen).toEqual([{ kind: 'downloading', done: 5 }, undefined])
})
