import { describe, expect, it } from 'vitest'
import { sleepDuration, sleepHours } from './sleep'

describe('sleepDuration', () => {
  it('same-day sleep (nap)', () => expect(sleepDuration('13:00', '14:30')).toBe(1.5))
  it('past midnight', () => expect(sleepDuration('23:30', '07:00')).toBe(7.5))
  it('exactly midnight bedtime', () => expect(sleepDuration('00:00', '08:00')).toBe(8))
  it('bed late evening, wake just after midnight', () => expect(sleepDuration('23:45', '00:15')).toBe(0.5))
  it('identical times = 0', () => expect(sleepDuration('07:00', '07:00')).toBe(0))
  it('rounds to 2 decimals', () => expect(sleepDuration('22:00', '05:20')).toBe(7.33))
  it('null for missing/invalid', () => {
    expect(sleepDuration(undefined, '07:00')).toBeNull()
    expect(sleepDuration('25:00', '07:00')).toBeNull()
    expect(sleepDuration('22:00', 'abc')).toBeNull()
  })
})

describe('sleepHours', () => {
  it('prefers directly entered hours', () => expect(sleepHours({ hours: 6, bed: '22:00', wake: '07:00' })).toBe(6))
  it('falls back to bed/wake', () => expect(sleepHours({ bed: '22:00', wake: '06:00' })).toBe(8))
  it('null when nothing', () => { expect(sleepHours(undefined)).toBeNull(); expect(sleepHours({ quality: 3 })).toBeNull() })
})
