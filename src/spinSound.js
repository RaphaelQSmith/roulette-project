function scheduleTone(context, output, startTime, frequency, duration, volume, type) {
  const oscillator = context.createOscillator()
  const gain = context.createGain()

  oscillator.type = type
  oscillator.frequency.setValueAtTime(frequency, startTime)
  gain.gain.setValueAtTime(0.0001, startTime)
  gain.gain.exponentialRampToValueAtTime(volume, startTime + 0.004)
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration)
  oscillator.connect(gain)
  gain.connect(output)
  oscillator.start(startTime)
  oscillator.stop(startTime + duration)
}

export function createSpinSound(context, durationMs) {
  const output = context.createGain()
  const duration = durationMs / 1000
  const startTime = context.currentTime + 0.03
  let elapsed = 0

  output.gain.setValueAtTime(1, context.currentTime)
  output.connect(context.destination)

  while (elapsed < duration - 0.4) {
    const progress = elapsed / duration
    scheduleTone(
      context,
      output,
      startTime + elapsed,
      1400 - 500 * progress,
      0.025,
      0.04 * (1 - progress * 0.4),
      'triangle',
    )
    elapsed += 0.09 + 0.52 * progress * progress
  }

  scheduleTone(context, output, startTime + duration, 740, 0.32, 0.035, 'sine')
  scheduleTone(context, output, startTime + duration + 0.08, 988, 0.38, 0.03, 'sine')

  return {
    setVolume(volume) {
      output.gain.setTargetAtTime(volume, context.currentTime, 0.02)
    },
  }
}
