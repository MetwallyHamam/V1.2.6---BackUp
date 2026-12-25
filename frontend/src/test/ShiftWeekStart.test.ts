import { describe, expect, it } from 'vitest'
import { startOfShiftWeek } from '../utils/date'

describe('shift calendar and copy week boundaries', () => {
  it.each([20, 21, 23, 26])('includes December %i in the week beginning Sunday', (day) => {
    expect(startOfShiftWeek(new Date(2026, 11, day, 12))).toEqual(new Date(2026, 11, 20))
  })

  it('starts the next copy week on the following Sunday', () => {
    expect(startOfShiftWeek(new Date(2026, 11, 27, 12))).toEqual(new Date(2026, 11, 27))
  })
})
