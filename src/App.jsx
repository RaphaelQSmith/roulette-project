import { useEffect, useRef, useState } from 'react'
import { getLabelFontSize, getTargetRotation, getWinnerIndex } from './roulette'
import { createRouletteState, parseRouletteFile } from './rouletteFiles'
import { createSpinSound } from './spinSound'

const palette = ['#E8A87C', '#D4A5A5', '#A7C7A3', '#8FB3C9', '#B8A7D6', '#E8C878', '#9CC7BB', '#D9A59B']
const spinDurationMs = 10000
const translations = {
  'pt-BR': {
    pageTitle: 'Roleta',
    brand: 'Roleta',
    pickerLabel: 'Roleta de escolhas',
    emptyWheel: 'Roleta vazia',
    spinWheelLabel: (count) => `Clique para girar a roleta com ${count} opções`,
    pickedChoices: 'Vencedores',
    noPickedChoices: 'As opções escolhidas aparecerão aqui.',
    clearWinners: 'Limpar vencedores',
    confirmClearWinnersTitle: 'Limpar a lista de vencedores?',
    confirmClearWinnersMessage: 'Essa ação removerá o histórico de vencedores.',
    cancel: 'Cancelar',
    confirmClear: 'Limpar lista',
    noChoices: 'Todas as opções foram escolhidas.',
    winnerAnnouncement: (name) => `Vencedor: “${name}”`,
    continue: 'Continuar',
    language: 'Idioma',
    portuguese: 'Português do Brasil',
    english: 'Inglês',
    enableDarkMode: 'Ativar modo escuro',
    enableLightMode: 'Ativar modo claro',
    addOption: 'Adicionar uma opção',
    choicePlaceholder: 'Digite uma opção',
    addChoice: 'Adicionar opção',
    blankChoiceWarning: 'Digite uma opção antes de adicionar.',
    importChoices: 'Importar arquivo',
    importing: 'Importando…',
    exportState: 'Salvar estado',
    importFailed: (reason) => `Não foi possível importar o arquivo: ${reason}`,
    soundUnsupportedWarning: 'O som da roleta não é compatível com este navegador.',
    soundFailedWarning: 'Não foi possível reproduzir o som da roleta.',
    currentChoices: 'Opções atuais',
    removeChoice: (choice) => `Remover ${choice}`,
    spin: 'Girar a roleta',
    spinning: 'Girando…',
    soundOn: 'Som: ligado',
    soundOff: 'Som: desligado',
    winner: 'Vencedor',
    ready: 'Pronto para escolher',
  },
  en: {
    pageTitle: 'Roulette',
    brand: 'Roulette',
    pickerLabel: 'Roulette picker',
    emptyWheel: 'Empty wheel',
    spinWheelLabel: (count) => `Click to spin the wheel with ${count} choices`,
    pickedChoices: 'Winners',
    noPickedChoices: 'Picked choices will appear here.',
    clearWinners: 'Clear winners',
    confirmClearWinnersTitle: 'Clear the winners list?',
    confirmClearWinnersMessage: 'This will remove the winners history.',
    cancel: 'Cancel',
    confirmClear: 'Clear list',
    noChoices: 'All choices have been picked.',
    winnerAnnouncement: (name) => `Winner: “${name}”`,
    continue: 'Continue',
    language: 'Language',
    portuguese: 'Brazilian Portuguese',
    english: 'English',
    enableDarkMode: 'Enable dark mode',
    enableLightMode: 'Enable light mode',
    addOption: 'Add an option',
    choicePlaceholder: 'Type a choice',
    addChoice: 'Add choice',
    blankChoiceWarning: 'Enter a choice before adding it.',
    importChoices: 'Import file',
    importing: 'Importing…',
    exportState: 'Save state',
    importFailed: (reason) => `Could not import file: ${reason}`,
    soundUnsupportedWarning: 'Spinning sound is not supported in this browser.',
    soundFailedWarning: 'Unable to play the spinning sound.',
    currentChoices: 'Current choices',
    removeChoice: (choice) => `Remove ${choice}`,
    spin: 'Spin the wheel',
    spinning: 'Spinning…',
    soundOn: 'Sound: On',
    soundOff: 'Sound: Off',
    winner: 'Winner',
    ready: 'Ready to choose',
  },
}

function makeWheelBackground(count) {
  if (!count) return 'var(--soft-bg)'
  const step = 360 / count
  const stops = Array.from({ length: count }, (_, index) => {
    const start = index * step
    const end = (index + 1) * step
    return `${palette[index % palette.length]} ${start}deg ${end}deg`
  })
  return `conic-gradient(from -90deg, ${stops.join(', ')})`
}

function makeSliceClipPath(index, count) {
  const step = 360 / count
  const start = -90 + index * step
  const points = ['50% 50%']
  const segments = Math.max(2, Math.ceil(step / 8))

  for (let segment = 0; segment <= segments; segment += 1) {
    const angle = (start + (step * segment) / segments) * (Math.PI / 180)
    const x = 50 + 50 * Math.sin(angle)
    const y = 50 - 50 * Math.cos(angle)
    points.push(`${x.toFixed(2)}% ${y.toFixed(2)}%`)
  }

  return `polygon(${points.join(', ')})`
}

export default function App() {
  const [language, setLanguage] = useState('pt-BR')
  const [theme, setTheme] = useState('light')
  const [choices, setChoices] = useState(['Pizza', 'Tacos', 'Sushi'])
  const [pickedChoices, setPickedChoices] = useState([])
  const [showClearWinnersDialog, setShowClearWinnersDialog] = useState(false)
  const [draft, setDraft] = useState('')
  const [warning, setWarning] = useState('')
  const [winner, setWinner] = useState('')
  const [showWinnerDialog, setShowWinnerDialog] = useState(false)
  const [rotation, setRotation] = useState(0)
  const [spinning, setSpinning] = useState(false)
  const [soundEnabled, setSoundEnabled] = useState(true)
  const [importing, setImporting] = useState(false)
  const spinLock = useRef(false)
  const wheelRef = useRef(null)
  const fileInputRef = useRef(null)
  const fileOperationLock = useRef(false)
  const audioContextRef = useRef(null)
  const activeSoundRef = useRef(null)
  const [wheelDiameter, setWheelDiameter] = useState(320)
  const copy = translations[language]

  useEffect(() => {
    document.documentElement.lang = language
    document.title = copy.pageTitle
  }, [copy.pageTitle, language])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.documentElement.style.colorScheme = theme
  }, [theme])

  useEffect(() => {
    const wheel = wheelRef.current
    if (!wheel) return undefined

    const updateWheelSize = () => setWheelDiameter(wheel.clientWidth || 320)
    updateWheelSize()

    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', updateWheelSize)
      return () => window.removeEventListener('resize', updateWheelSize)
    }

    const observer = new ResizeObserver(updateWheelSize)
    observer.observe(wheel)
    return () => observer.disconnect()
  }, [])

  useEffect(() => () => {
    const context = audioContextRef.current
    if (context && context.state !== 'closed') {
      void context.close().catch((error) => {
        console.error('Unable to close wheel audio context', error)
      })
    }
  }, [])

  function startSpinSound() {
    if (!soundEnabled) return
    if (typeof window.AudioContext === 'undefined') {
      setWarning(copy.soundUnsupportedWarning)
      return
    }

    try {
      if (!audioContextRef.current) {
        audioContextRef.current = new window.AudioContext()
      }

      const context = audioContextRef.current
      activeSoundRef.current?.setVolume(0)
      activeSoundRef.current = createSpinSound(context, spinDurationMs)
      if (context.state === 'suspended') {
        void context.resume().catch((error) => {
          console.error('Unable to resume wheel audio context', error)
          setWarning(copy.soundFailedWarning)
        })
      }
    } catch (error) {
      console.error('Unable to play the spinning sound', error)
      setWarning(copy.soundFailedWarning)
    }
  }

  function addChoice(event) {
    event.preventDefault()
    const value = draft.trim()
    if (!value) {
      setWarning(copy.blankChoiceWarning)
      return
    }
    setChoices((current) => [...current, value])
    setDraft('')
    setWarning('')
    setWinner('')
  }

  function removeChoice(index) {
    setChoices((current) => current.filter((_, choiceIndex) => choiceIndex !== index))
    setWarning('')
    setWinner('')
  }

  async function importChoices(event) {
    const file = event.target.files?.[0]
    if (!file) return

    fileOperationLock.current = true
    setImporting(true)
    try {
      const state = await parseRouletteFile(file)
      setChoices(state.choices)
      setPickedChoices(state.pickedChoices)
      setWinner('')
      setShowWinnerDialog(false)
      setWarning('')
    } catch (error) {
      console.error('Unable to import roulette choices', error)
      setWarning(copy.importFailed(error instanceof Error ? error.message : String(error)))
    } finally {
      event.target.value = ''
      fileOperationLock.current = false
      setImporting(false)
    }
  }

  function exportState() {
    const state = createRouletteState(choices, pickedChoices)
    const file = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(file)
    const link = document.createElement('a')
    link.href = url
    link.download = `roulette-state-${new Date().toISOString().slice(0, 10)}.json`
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  }

  function spin() {
    if (spinLock.current || fileOperationLock.current) return
    if (choices.length === 0) return

    const winnerIndex = getWinnerIndex(choices.length)
    const nextWinner = choices[winnerIndex]
    spinLock.current = true
    setSpinning(true)
    setWarning('')
    setWinner('')
    setRotation((current) => getTargetRotation(current, choices.length, winnerIndex))
    startSpinSound()

    window.setTimeout(() => {
      setWinner(nextWinner)
      setChoices((current) => current.filter((_, index) => index !== winnerIndex))
      setPickedChoices((current) => [...current, nextWinner])
      setShowWinnerDialog(true)
      setSpinning(false)
      spinLock.current = false
    }, spinDurationMs)
  }

  function handleWheelKeyDown(event) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      spin()
    }
  }

  const wheelBackground = makeWheelBackground(choices.length)
  const step = choices.length ? 360 / choices.length : 360

  return (
    <main className="app-shell">
      <header className="brand">
        <span className="brand-mark" aria-hidden="true">R</span>
        <span className="brand-title">{copy.brand}</span>
        <div className="language-toggle" role="group" aria-label={copy.language}>
          <button
            type="button"
            lang="pt-BR"
            aria-label={copy.portuguese}
            aria-pressed={language === 'pt-BR'}
            onClick={() => setLanguage('pt-BR')}
          >
            PT-BR
          </button>
          <button
            type="button"
            lang="en"
            aria-label={copy.english}
            aria-pressed={language === 'en'}
            onClick={() => setLanguage('en')}
          >
            EN
          </button>
        </div>
        <button
          type="button"
          className="theme-toggle"
          aria-label={theme === 'light' ? copy.enableDarkMode : copy.enableLightMode}
          aria-pressed={theme === 'dark'}
          onClick={() => setTheme((current) => current === 'light' ? 'dark' : 'light')}
        >
          {theme === 'light' ? (
            <svg aria-hidden="true" viewBox="0 0 24 24" data-icon="moon">
              <path d="M20.9 13.1A9 9 0 0 1 10.9 3.1a9 9 0 1 0 10 10Z" />
            </svg>
          ) : (
            <svg aria-hidden="true" viewBox="0 0 24 24" data-icon="sun">
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" />
            </svg>
          )}
        </button>
      </header>

      <section className="game-layout" aria-label={copy.pickerLabel}>
        <div className="wheel-column">
          <div className="wheel-stage">
            <div className="pointer" aria-hidden="true" />
            <div
              ref={wheelRef}
              className="wheel"
              role="button"
              tabIndex={0}
              aria-label={choices.length ? copy.spinWheelLabel(choices.length) : copy.emptyWheel}
              aria-disabled={spinning || importing || choices.length === 0}
              onClick={spin}
              onKeyDown={handleWheelKeyDown}
              style={{
                background: wheelBackground,
                transform: `rotate(${rotation}deg)`,
                '--spin-duration': `${spinDurationMs}ms`,
              }}
            >
              {choices.map((choice, index) => {
                const angle = index * step + step / 2 - 180
                return (
                  <span
                    className="wheel-label-slice"
                    key={`${choice}-${index}`}
                    style={{ clipPath: makeSliceClipPath(index, choices.length) }}
                  >
                    <span
                      className="wheel-label"
                      style={{
                        transform: `rotate(${angle}deg) translateY(-50%)`,
                        fontSize: `${getLabelFontSize(choice, choices.length, wheelDiameter)}px`,
                      }}
                    >
                      <span>{choice}</span>
                    </span>
                  </span>
                )
              })}
              <span className="wheel-hub" aria-hidden="true" />
            </div>
          </div>

          <div className="wheel-controls">
            <button
              type="button"
              className="spin-button"
              onClick={spin}
              disabled={spinning || importing || choices.length === 0}
            >
              {spinning ? copy.spinning : copy.spin}
            </button>
            <button
              type="button"
              className="sound-toggle"
              aria-pressed={soundEnabled}
              onClick={() => {
                const nextSoundEnabled = !soundEnabled
                setSoundEnabled(nextSoundEnabled)
                activeSoundRef.current?.setVolume(nextSoundEnabled ? 1 : 0)
              }}
            >
              {soundEnabled ? copy.soundOn : copy.soundOff}
            </button>
            <div className="winner-region" aria-live="polite" aria-atomic="true">
              {winner ? (
                <>
                  <p><span>{copy.winner}</span><strong key={winner} className="winner-name">{winner}</strong></p>
                  {choices.length === 0 && <p className="spin-prompt">{copy.noChoices}</p>}
                </>
              ) : (
                <p className="spin-prompt">
                  {spinning ? copy.spinning : choices.length ? copy.ready : copy.noChoices}
                </p>
              )}
            </div>
          </div>
        </div>

        <aside className="options-panel">
          <div className="file-actions">
            <button
              type="button"
              className="file-action-button"
              onClick={() => fileInputRef.current?.click()}
              disabled={spinning || importing}
            >
              {importing ? copy.importing : copy.importChoices}
            </button>
            <input
              ref={fileInputRef}
              className="file-input"
              type="file"
              accept=".json,.csv,.xls,.xlsx,application/json,text/csv,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              aria-label={copy.importChoices}
              onChange={importChoices}
            />
            <button type="button" className="file-action-button" onClick={exportState}>
              {copy.exportState}
            </button>
          </div>
          <form onSubmit={addChoice} className="add-form">
            <label htmlFor="choice-input">{copy.addOption}</label>
            <div className="input-row">
              <input
                id="choice-input"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                placeholder={copy.choicePlaceholder}
                autoComplete="off"
                disabled={spinning || importing}
              />
              <button type="submit" className="add-button" aria-label={copy.addChoice} disabled={spinning || importing}>+</button>
            </div>
          </form>

          {warning && <p className="warning" role="alert">{warning}</p>}

          <ul className="choice-list" aria-label={copy.currentChoices}>
            {choices.map((choice, index) => (
              <li key={`${choice}-${index}`}>
                <span className="choice-dot" style={{ background: palette[index % palette.length] }} />
                <span className="choice-name">{choice}</span>
                <button
                  type="button"
                  className="remove-button"
                  onClick={() => removeChoice(index)}
                  aria-label={copy.removeChoice(choice)}
                  disabled={spinning || importing}
                >
                  ×
                </button>
              </li>
            ))}
          </ul>

        </aside>

        <aside className="picked-panel" aria-label={copy.pickedChoices}>
          <div className="picked-panel-heading">
            <h2>{copy.pickedChoices}</h2>
            {pickedChoices.length > 0 && (
              <button
                type="button"
                className="clear-winners-button"
                aria-label={copy.clearWinners}
                title={copy.clearWinners}
                onClick={() => setShowClearWinnersDialog(true)}
                disabled={spinning || importing}
              >
                <svg aria-hidden="true" viewBox="0 0 24 24">
                  <path d="M3 12a9 9 0 1 0 2.64-6.36L3 8" />
                  <path d="M3 3v5h5" />
                </svg>
              </button>
            )}
          </div>
          {pickedChoices.length ? (
            <ol className="picked-list">
              {pickedChoices.map((choice, index) => (
                <li key={`${choice}-${index}`}>
                  <span className="picked-number">{index + 1}</span>
                  <span className="choice-name">{choice}</span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="picked-empty">{copy.noPickedChoices}</p>
          )}
        </aside>
      </section>

      {showWinnerDialog && (
        <div className="winner-dialog-backdrop">
          <section
            className="winner-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="winner-dialog-title"
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                setShowWinnerDialog(false)
                wheelRef.current?.focus()
              }
              if (event.key === 'Tab') event.preventDefault()
            }}
          >
            <h2 id="winner-dialog-title">{copy.winnerAnnouncement(winner)}</h2>
            <button
              type="button"
              className="continue-button"
              autoFocus
              onClick={() => {
                setShowWinnerDialog(false)
                wheelRef.current?.focus()
              }}
            >
              {copy.continue}
            </button>
          </section>
        </div>
      )}

      {showClearWinnersDialog && (
        <div className="winner-dialog-backdrop">
          <section
            className="winner-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="clear-winners-dialog-title"
            onKeyDown={(event) => {
              if (event.key === 'Escape') setShowClearWinnersDialog(false)
              if (event.key === 'Tab') event.preventDefault()
            }}
          >
            <h2 id="clear-winners-dialog-title">{copy.confirmClearWinnersTitle}</h2>
            <p className="confirm-dialog-message">{copy.confirmClearWinnersMessage}</p>
            <div className="confirm-dialog-actions">
              <button
                type="button"
                className="cancel-button"
                autoFocus
                onClick={() => setShowClearWinnersDialog(false)}
              >
                {copy.cancel}
              </button>
              <button
                type="button"
                className="confirm-clear-button"
                onClick={() => {
                  setPickedChoices([])
                  setShowClearWinnersDialog(false)
                }}
              >
                {copy.confirmClear}
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  )
}
