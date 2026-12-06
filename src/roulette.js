export function getWinnerIndex(count, random = Math.random) {
  if (!Number.isInteger(count) || count < 1) return -1
  return Math.floor(random() * count)
}

export function getTargetRotation(currentRotation, count, winnerIndex) {
  if (count < 1 || winnerIndex < 0 || winnerIndex >= count) return currentRotation
  const extraTurns = 5 * 360
  if (count === 1) return currentRotation + extraTurns

  const step = 360 / count
  const desired = (90 - winnerIndex * step - step / 2 + 360) % 360
  const currentNormalized = ((currentRotation % 360) + 360) % 360
  return currentRotation + extraTurns + (desired - currentNormalized + 360) % 360
}

export function getLabelFontSize(text, count, wheelDiameter) {
  if (!text || count < 1 || wheelDiameter <= 0) return 0

  const radius = wheelDiameter / 2
  const labelRadius = radius * 0.75
  const availableTextWidth = radius * 0.45
  const estimatedTextWidth = Array.from(text).reduce((width, character) => {
    const codePoint = character.codePointAt(0)
    if (codePoint > 0x2e7f) return width + 1
    if (/[MW@#%&]/.test(character)) return width + 0.9
    if (/[il.,'!|]/.test(character)) return width + 0.35
    return width + 0.7
  }, 0)
  const sinHalfSlice = Math.sin(Math.PI / count)
  const sliceFontSize = count === 1
    ? 16
    : (2 * labelRadius * sinHalfSlice - 24)
      / (1.25 + estimatedTextWidth * sinHalfSlice)
  if (sliceFontSize < 7) return 0

  const currentFontSize = Math.min(
    14,
    sliceFontSize,
    Math.max(7, availableTextWidth / estimatedTextWidth),
  )
  const largerSliceLimit = count === 1
    ? 16
    : (2 * labelRadius * sinHalfSlice - 12)
      / (1.25 + estimatedTextWidth * sinHalfSlice)

  return Math.min(
    18.2,
    currentFontSize * 1.3,
    largerSliceLimit,
    Math.max(7, availableTextWidth / estimatedTextWidth),
  )
}
