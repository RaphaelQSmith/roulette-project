import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
const rouletteFiles = vi.hoisted(() => ({
  parseRouletteFile: vi.fn(),
  createRouletteState: vi.fn((choices, pickedChoices) => ({
    formatVersion: 1,
    choices,
    pickedChoices,
  })),
}))

vi.mock('./rouletteFiles', () => rouletteFiles)

import App from './App'

afterEach(() => {
  vi.useRealTimers()
  vi.clearAllMocks()
})

describe('roulette app', () => {
  it('defaults to Brazilian Portuguese and lets users switch languages', () => {
    render(<App />)

    expect(screen.getByLabelText('Adicionar uma opção')).toBeInTheDocument()
    expect(document.documentElement).toHaveAttribute('lang', 'pt-BR')
    expect(document.title).toBe('Roleta')

    fireEvent.click(screen.getByRole('button', { name: 'Inglês' }))
    expect(screen.getByLabelText('Add an option')).toBeInTheDocument()
    expect(document.documentElement).toHaveAttribute('lang', 'en')
    fireEvent.click(screen.getByRole('button', { name: 'Add choice' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Enter a choice')

    fireEvent.click(screen.getByRole('button', { name: 'Brazilian Portuguese' }))
    expect(screen.getByLabelText('Adicionar uma opção')).toBeInTheDocument()
    expect(document.documentElement).toHaveAttribute('lang', 'pt-BR')
  })

  it('toggles between light and dark themes with the matching icon', () => {
    const { container } = render(<App />)
    const themeButton = screen.getByRole('button', { name: 'Ativar modo escuro' })

    expect(container.querySelector('.language-toggle').nextElementSibling).toBe(themeButton)
    expect(themeButton).toHaveAttribute('aria-pressed', 'false')
    expect(themeButton.querySelector('svg')).toHaveAttribute('data-icon', 'moon')
    expect(document.documentElement).toHaveAttribute('data-theme', 'light')

    fireEvent.click(themeButton)
    const lightModeButton = screen.getByRole('button', { name: 'Ativar modo claro' })
    expect(lightModeButton).toHaveAttribute('aria-pressed', 'true')
    expect(lightModeButton.querySelector('svg')).toHaveAttribute('data-icon', 'sun')
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark')

    fireEvent.click(lightModeButton)
    expect(screen.getByRole('button', { name: 'Ativar modo escuro' })).toHaveAttribute('aria-pressed', 'false')
    expect(document.documentElement).toHaveAttribute('data-theme', 'light')
  })

  it('adds, displays, and removes choices', () => {
    render(<App />)
    const input = screen.getByLabelText('Adicionar uma opção')

    fireEvent.change(input, { target: { value: 'Noodles' } })
    fireEvent.click(screen.getByRole('button', { name: 'Adicionar opção' }))

    expect(screen.getAllByText('Noodles').length).toBeGreaterThan(0)
    fireEvent.click(screen.getByRole('button', { name: 'Remover Noodles' }))
    expect(screen.queryAllByText('Noodles')).toHaveLength(0)
  })

  it('imports choices and picked history from a selected file', async () => {
    const { container } = render(<App />)
    const file = new File(['[]'], 'roulette.json', { type: 'application/json' })
    rouletteFiles.parseRouletteFile.mockResolvedValue({
      choices: ['Tea', 'Coffee'],
      pickedChoices: ['Water'],
    })

    fireEvent.change(container.querySelector('input[type="file"]'), { target: { files: [file] } })

    await waitFor(() => {
      expect(screen.getByRole('list', { name: 'Opções atuais' })).toHaveTextContent('Tea')
    })
    expect(rouletteFiles.parseRouletteFile).toHaveBeenCalledWith(file)
    expect(screen.getByRole('complementary', { name: 'Vencedores' })).toHaveTextContent('1Water')
    expect(screen.getByRole('list', { name: 'Opções atuais' })).not.toHaveTextContent('Pizza')
  })

  it('shows an import error without replacing the current wheel', async () => {
    const { container } = render(<App />)
    rouletteFiles.parseRouletteFile.mockRejectedValue(new Error('Invalid file'))
    fireEvent.change(container.querySelector('input[type="file"]'), {
      target: { files: [new File(['broken'], 'bad.json')] },
    })

    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível importar o arquivo: Invalid file')
    expect(screen.getByRole('list', { name: 'Opções atuais' })).toHaveTextContent('Pizza')
  })

  it('confirms clearing the winners history without changing the remaining choices', async () => {
    const { container } = render(<App />)
    rouletteFiles.parseRouletteFile.mockResolvedValue({
      choices: ['Tea', 'Coffee'],
      pickedChoices: ['Water', 'Juice'],
    })
    fireEvent.change(container.querySelector('input[type="file"]'), {
      target: { files: [new File(['[]'], 'state.json')] },
    })

    const clearButton = await screen.findByRole('button', { name: 'Limpar vencedores' })
    fireEvent.click(clearButton)
    expect(screen.getByRole('dialog')).toHaveTextContent('Limpar a lista de vencedores?')
    expect(screen.getByRole('button', { name: 'Limpar lista' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(screen.getByRole('complementary', { name: 'Vencedores' })).toHaveTextContent('Water')

    fireEvent.click(clearButton)
    fireEvent.click(screen.getByRole('button', { name: 'Limpar lista' }))

    expect(screen.queryByRole('button', { name: 'Limpar vencedores' })).not.toBeInTheDocument()
    expect(screen.getByRole('complementary', { name: 'Vencedores' })).toHaveTextContent(
      'As opções escolhidas aparecerão aqui.',
    )
    expect(screen.getByRole('list', { name: 'Opções atuais' })).toHaveTextContent('Tea')
    expect(screen.getByRole('list', { name: 'Opções atuais' })).toHaveTextContent('Coffee')
  })

  it('validates blank choices', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Adicionar opção' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Digite uma opção')
  })

  it('clips each wheel label to its slice', () => {
    const { container } = render(<App />)
    const slices = container.querySelectorAll('.wheel-label-slice')

    expect(slices).toHaveLength(3)
    slices.forEach((slice) => expect(slice.style.clipPath).toMatch(/^polygon\(/))
  })

  it('places the spin button below the wheel, outside the options panel', () => {
    render(<App />)
    const spinButton = screen.getByRole('button', { name: 'Girar a roleta' })

    expect(spinButton.closest('.wheel-column')).not.toBeNull()
    expect(spinButton.closest('.options-panel')).toBeNull()
  })

  it('places the picked choices panel to the right of the options panel in document order', () => {
    const { container } = render(<App />)
    const optionsPanel = container.querySelector('.options-panel')
    const pickedPanel = container.querySelector('.picked-panel')

    expect(optionsPanel.nextElementSibling).toBe(pickedPanel)
  })

  it('starts a spin when the wheel is clicked or activated from the keyboard', () => {
    vi.useFakeTimers()
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Som: ligado' }))
    const wheel = screen.getByRole('button', { name: 'Clique para girar a roleta com 3 opções' })
    const spinButton = screen.getByRole('button', { name: 'Girar a roleta' })

    fireEvent.click(wheel)
    expect(wheel).toHaveAttribute('aria-disabled', 'true')
    expect(spinButton).toBeDisabled()

    act(() => vi.advanceTimersByTime(10000))
    expect(wheel).toHaveAttribute('aria-disabled', 'false')
    expect(spinButton).toBeEnabled()
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }))

    fireEvent.keyDown(wheel, { key: ' ', code: 'Space' })
    expect(wheel).toHaveAttribute('aria-disabled', 'true')
    expect(spinButton).toBeDisabled()
    act(() => vi.advanceTimersByTime(10000))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('lets users toggle spinning sounds', () => {
    render(<App />)
    const soundButton = screen.getByRole('button', { name: 'Som: ligado' })

    expect(soundButton).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(soundButton)
    expect(screen.getByRole('button', { name: 'Som: desligado' })).toHaveAttribute('aria-pressed', 'false')
  })

  it('disables spinning when there are no remaining choices', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Remover Pizza' }))
    fireEvent.click(screen.getByRole('button', { name: 'Remover Tacos' }))
    fireEvent.click(screen.getByRole('button', { name: 'Remover Sushi' }))
    expect(screen.getByRole('button', { name: 'Girar a roleta' })).toBeDisabled()
    expect(screen.getByText('Todas as opções foram escolhidas.')).toBeInTheDocument()
  })

  it('shows the winner only after the ten-second spin', () => {
    vi.useFakeTimers()
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Som: ligado' }))
    fireEvent.click(screen.getByRole('button', { name: 'Girar a roleta' }))

    act(() => vi.advanceTimersByTime(9999))
    expect(screen.queryByText('Vencedor')).not.toBeInTheDocument()

    act(() => vi.advanceTimersByTime(1))
    expect(screen.getByText('Vencedor')).toBeInTheDocument()
    expect(screen.getByRole('dialog')).toHaveTextContent('Vencedor:')
    expect(screen.getByRole('button', { name: 'Continuar' })).toBeInTheDocument()
  })

  it('localizes the winner popup and dismisses it with Continue', () => {
    vi.useFakeTimers()
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Som: ligado' }))
    fireEvent.click(screen.getByRole('button', { name: 'Girar a roleta' }))
    act(() => vi.advanceTimersByTime(10000))
    expect(screen.getByRole('dialog')).toHaveTextContent('Vencedor:')
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Inglês' }))
    fireEvent.click(screen.getByRole('button', { name: 'Spin the wheel' }))
    act(() => vi.advanceTimersByTime(10000))
    expect(screen.getByRole('dialog')).toHaveTextContent('Winner:')
    expect(screen.getByRole('button', { name: 'Continue' })).toBeInTheDocument()
  })

  it('removes each picked choice and records the selection order through the final option', () => {
    vi.useFakeTimers()
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Som: ligado' }))
    const spinButton = screen.getByRole('button', { name: 'Girar a roleta' })
    const currentChoices = screen.getByRole('list', { name: 'Opções atuais' })
    const pickedPanel = screen.getByRole('complementary', { name: 'Vencedores' })

    for (let index = 0; index < 3; index += 1) {
      fireEvent.click(spinButton)
      act(() => vi.advanceTimersByTime(10000))

      const winner = screen.getByText('Vencedor').nextElementSibling.textContent
      expect(currentChoices).not.toHaveTextContent(winner)
      const pickedEntry = pickedPanel.querySelectorAll('li')[index]
      expect(pickedEntry.querySelector('.picked-number')).toHaveTextContent(String(index + 1))
      expect(pickedEntry.querySelector('.choice-name')).toHaveTextContent(winner)
      fireEvent.click(screen.getByRole('button', { name: 'Continuar' }))
    }

    expect(currentChoices.querySelectorAll('li')).toHaveLength(0)
    expect(spinButton).toBeDisabled()
    expect(screen.getByText('Todas as opções foram escolhidas.')).toBeInTheDocument()
  })
})
