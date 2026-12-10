import { expect, it } from 'vitest'
import { moveItem } from './order'

it('a_move_takes_the_entry_out_and_puts_it_back_at_the_new_index', () => {
  const list = ['a', 'b', 'c', 'd']
  expect(moveItem(list, 0, 2)).toEqual(['b', 'c', 'a', 'd'])
  expect(moveItem(list, 3, 0)).toEqual(['d', 'a', 'b', 'c'])
  expect(moveItem(list, 1, 3)).toEqual(['a', 'c', 'd', 'b'])
})

it('a_move_that_changes_nothing_returns_the_list_untouched', () => {
  const list = ['a', 'b', 'c']
  expect(moveItem(list, 1, 1)).toEqual(list)
  expect(moveItem([], 0, 0)).toEqual([])
  expect(moveItem(['only'], 0, 0)).toEqual(['only'])
})

it('an_index_outside_the_list_is_ignored_instead_of_throwing', () => {
  const list = ['a', 'b', 'c']
  expect(moveItem(list, -1, 1)).toEqual(list)
  expect(moveItem(list, 3, 0)).toEqual(list)
  expect(moveItem(list, 0, -1)).toEqual(list)
  expect(moveItem(list, 0, 3)).toEqual(list)
  expect(moveItem(list, 0.5, 1)).toEqual(list)
})

it('a_move_never_mutates_the_list_it_was_given', () => {
  const list = ['a', 'b', 'c']
  const next = moveItem(list, 0, 2)
  expect(list).toEqual(['a', 'b', 'c'])
  expect(next).not.toBe(list)
})
