import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from './App'

afterEach(() => {
  vi.useRealTimers()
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

    fireEvent.keyDown(wheel, { key: ' ', code: 'Space' })
    expect(wheel).toHaveAttribute('aria-disabled', 'true')
    expect(spinButton).toBeDisabled()
    act(() => vi.advanceTimersByTime(10000))
  })

  it('lets users toggle spinning sounds', () => {
    render(<App />)
    const soundButton = screen.getByRole('button', { name: 'Som: ligado' })

    expect(soundButton).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(soundButton)
    expect(screen.getByRole('button', { name: 'Som: desligado' })).toHaveAttribute('aria-pressed', 'false')
  })

  it('warns when fewer than two choices remain', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Remover Pizza' }))
    fireEvent.click(screen.getByRole('button', { name: 'Remover Tacos' }))
    fireEvent.click(screen.getByRole('button', { name: 'Girar a roleta' }))
    expect(screen.getByRole('alert')).toHaveTextContent('pelo menos duas')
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
  })
})
