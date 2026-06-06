import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ThemeProvider } from '../context/ThemeContext'
import { LoginPage } from './LoginPage'

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    login: vi.fn(),
    isAuthenticated: false,
    isLoading: false,
  }),
}))

function renderLogin() {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }))

  return render(
    <ThemeProvider>
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    </ThemeProvider>,
  )
}

describe('LoginPage', () => {
  afterEach(() => cleanup())

  it('exibe botao de portal publico ao lado do tema', () => {
    renderLogin()
    expect(screen.getByRole('link', { name: /Abrir chamado/i })).toHaveAttribute(
      'href',
      '/abrir-chamado',
    )
  })

  it('mantem contas demo em dropdown fechado por padrao', async () => {
    renderLogin()
    expect(screen.queryByText('admin.completo@demo.local')).not.toBeInTheDocument()

    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: /Contas de demonstração/i }))
    expect(screen.getByText('admin.completo@demo.local')).toBeInTheDocument()
  })
})
