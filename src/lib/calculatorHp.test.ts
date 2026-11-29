import { describe, expect, it } from 'vitest'
import { hpAfterMaxChange } from './calculatorHp'

describe('hpAfterMaxChange', () => {
  it('keeps full-health units full when maximum HP increases or decreases', () => {
    expect(hpAfterMaxChange(10, 10, 15)).toBe(15)
    expect(hpAfterMaxChange(20, 20, 10)).toBe(10)
  })

  it('preserves injured HP unless it exceeds the new maximum', () => {
    expect(hpAfterMaxChange(7, 10, 20)).toBe(7)
    expect(hpAfterMaxChange(7, 20, 15)).toBe(7)
    expect(hpAfterMaxChange(18, 20, 15)).toBe(15)
  })
})
