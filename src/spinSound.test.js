import { describe, expect, it, vi } from 'vitest'
import { createSpinSound } from './spinSound'

function createAudioContextStub() {
  const oscillators = []
  const gains = []
  const createAudioParam = () => ({
    setValueAtTime: vi.fn(),
    exponentialRampToValueAtTime: vi.fn(),
    setTargetAtTime: vi.fn(),
  })

  return {
    currentTime: 10,
    destination: {},
    oscillators,
    gains,
    createOscillator() {
      const oscillator = {
        type: '',
        frequency: { setValueAtTime: vi.fn() },
        connect: vi.fn(),
        start: vi.fn(),
        stop: vi.fn(),
      }
      oscillators.push(oscillator)
      return oscillator
    },
    createGain() {
      const gain = { gain: createAudioParam(), connect: vi.fn() }
      gains.push(gain)
      return gain
    },
  }
}

describe('spin sound', () => {
  it('schedules slowing wheel ticks, a finish chime, and a mute control', () => {
    const context = createAudioContextStub()
    const sound = createSpinSound(context, 10000)
    const tickOscillators = context.oscillators.slice(0, -2)
    const tickStarts = tickOscillators.map((oscillator) => oscillator.start.mock.calls[0][0])

    expect(tickStarts.length).toBeGreaterThan(10)
    expect(tickStarts[1] - tickStarts[0]).toBeLessThan(
      tickStarts[tickStarts.length - 1] - tickStarts[tickStarts.length - 2],
    )
    expect(context.oscillators.slice(-2).map((oscillator) => (
      oscillator.frequency.setValueAtTime.mock.calls[0][0]
    ))).toEqual([740, 988])

    sound.setVolume(0)
    expect(context.gains[0].gain.setTargetAtTime).toHaveBeenCalledWith(0, 10, 0.02)
  })
})
