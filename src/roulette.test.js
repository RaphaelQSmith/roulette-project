import { describe, expect, it } from 'vitest'
import { getLabelFontSize, getTargetRotation, getWinnerIndex } from './roulette'

describe('roulette behavior', () => {
  it('returns a valid choice index', () => {
    expect(getWinnerIndex(3, () => 0)).toBe(0)
    expect(getWinnerIndex(3, () => 0.999)).toBe(2)
  })

  it('rejects fewer than two choices', () => {
    expect(getWinnerIndex(1)).toBe(-1)
  })

  it('adds full turns and points the winner at the pointer', () => {
    const rotation = getTargetRotation(0, 3, 1)
    expect(rotation).toBe(5 * 360 + 270)
  })

  it('shrinks labels for longer text and narrower slices', () => {
    const shortLabel = getLabelFontSize('Tea', 3, 320)

    expect(getLabelFontSize('A much longer choice', 3, 320)).toBeLessThan(shortLabel)
    expect(getLabelFontSize('Tea', 30, 320)).toBeLessThan(shortLabel)
    expect(getLabelFontSize('Tea', 3, 120)).toBeLessThan(shortLabel)
    expect(getLabelFontSize('Pizza', 11, 320)).toBeLessThanOrEqual(14)
  })

  it('hides labels when no readable size can maintain slice margins', () => {
    expect(getLabelFontSize('Tea', 80, 320)).toBe(0)
  })
})
