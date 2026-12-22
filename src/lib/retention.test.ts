import { expect, it } from 'vitest'
import {
  KEEP_SESSION_BYTES_CHOICES,
  KEEP_SESSION_CHOICES,
  retentionChoice,
  retentionEstimate,
  retentionSizeLabel,
  retentionValue,
} from './retention'

const MB = 1024 * 1024

it('offers_the_project_sized_retention_choices', () => {
  expect(KEEP_SESSION_CHOICES).toEqual([10, 20, 50, 100, 200, null])
  expect(KEEP_SESSION_BYTES_CHOICES).toEqual([
    32 * MB,
    64 * MB,
    128 * MB,
    256 * MB,
    512 * MB,
    1024 * MB,
    null,
  ])
})

it('maps_between_choices_and_select_values', () => {
  expect(retentionValue(20)).toBe('20')
  expect(retentionValue(null)).toBe('unlimited')
  expect(retentionChoice('20')).toBe(20)
  expect(retentionChoice('unlimited')).toBeNull()
  expect(retentionChoice('not-a-number')).toBeNull()
})

it('drops_the_empty_tenth_from_whole_storage_limits', () => {
  expect(retentionSizeLabel(32 * MB)).toBe('32 MB')
  expect(retentionSizeLabel(256 * MB)).toBe('256 MB')
  expect(retentionSizeLabel(1024 * MB)).toBe('1 GB')
  expect(retentionSizeLabel(1536 * MB)).toBe('1.5 GB')
})

it('warns_when_both_limits_are_unlimited', () => {
  expect(
    retentionEstimate(
      { keepSessions: null, keepSessionBytes: null },
      { exitedRecords: 3, exitedBytes: 300 },
    ),
  ).toEqual({
    kind: 'unbounded',
  })
  expect(
    retentionEstimate(
      { keepSessions: null, keepSessionBytes: null },
      { exitedRecords: 0, exitedBytes: 0 },
    ),
  ).toEqual({ kind: 'unbounded' })
})

it('shows_no_estimate_before_an_exited_record_exists', () => {
  expect(
    retentionEstimate(
      { keepSessions: 20, keepSessionBytes: 256 * MB },
      { exitedRecords: 0, exitedBytes: 0 },
    ),
  ).toBeNull()
  expect(
    retentionEstimate(
      { keepSessions: 20, keepSessionBytes: null },
      { exitedRecords: 2, exitedBytes: 0 },
    ),
  ).toBeNull()
})

it('reports_whichever_limit_is_reached_first', () => {
  const MBStorage = { exitedRecords: 4, exitedBytes: 4 * MB }
  expect(retentionEstimate({ keepSessions: 20, keepSessionBytes: 256 * MB }, MBStorage)).toEqual({
    kind: 'estimate',
    kept: 20,
    bound: 'count',
    bytes: 20 * MB,
  })
  expect(retentionEstimate({ keepSessions: 200, keepSessionBytes: 25 * MB }, MBStorage)).toEqual({
    kind: 'estimate',
    kept: 25,
    bound: 'space',
    bytes: 25 * MB,
  })
  // A tie belongs to the count limit, matching the order the page reads.
  expect(retentionEstimate({ keepSessions: 20, keepSessionBytes: 20 * MB }, MBStorage)).toEqual({
    kind: 'estimate',
    kept: 20,
    bound: 'count',
    bytes: 20 * MB,
  })
})

it('handles_either_limit_being_absent_and_never_estimates_zero_records', () => {
  const storage = { exitedRecords: 2, exitedBytes: 1 * MB }
  expect(retentionEstimate({ keepSessions: 10, keepSessionBytes: null }, storage)).toEqual({
    kind: 'estimate',
    kept: 10,
    bound: 'count',
    bytes: 5 * MB,
  })
  expect(retentionEstimate({ keepSessions: null, keepSessionBytes: 32 * MB }, storage)).toEqual({
    kind: 'estimate',
    kept: 64,
    bound: 'space',
    bytes: 32 * MB,
  })
  // The newest record is still kept even when one record alone exceeds the cap.
  expect(
    retentionEstimate(
      { keepSessions: null, keepSessionBytes: 1 * MB },
      { exitedRecords: 1, exitedBytes: 5 * MB },
    ),
  ).toEqual({
    kind: 'estimate',
    kept: 1,
    bound: 'space',
    bytes: 5 * MB,
  })
})
