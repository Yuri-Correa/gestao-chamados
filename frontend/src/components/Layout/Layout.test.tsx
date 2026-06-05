import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { ThemeProvider } from '../../context/ThemeContext'
import { Layout } from './Layout'

vi.mock('../../context/AuthContext', () => ({
  useAuth: () => ({
    user: {
      id: '1',
      name: 'Admin Teste',
      email: 'admin.recomendado@demo.local',
      role: 'Admin',
      demoScenario: 'Recommended',
    },
    flags: {
      notifications: true,
      attachments: false,
      slaOverdueBadges: false,
      reports: true,
      roleDashboards: true,
      lgpdPages: false,
      emailFeatures: false,
      slaConfig: false,
    },
    login: vi.fn(),
    logout: vi.fn(),
    canAdminUsers: true,
    canNotifications: true,
    canReports: true,
    canSlaSettings: false,
    canLgpd: false,
  }),
}))

function renderLayout(isMobile = false) {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: isMobile && query.includes('max-width'),
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }))

  return render(
    <ThemeProvider>
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<div>Página inicial</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </ThemeProvider>,
  )
}

describe('Layout', () => {
  it('exibe links principais de navegação', () => {
    renderLayout(false)
    expect(screen.getByRole('link', { name: 'Painel' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Chamados' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Relatórios' })).toBeInTheDocument()
  })

  it('mantém accordion de recursos fechado até o clique', async () => {
    cleanup()
    renderLayout(false)
    const user = userEvent.setup()

    await user.click(screen.getByRole('button', { name: 'Perfil de Admin Teste' }))
    expect(screen.queryByText('Painéis por perfil')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /Recursos desta versão/i }))
    expect(screen.getByText('Painéis por perfil')).toBeInTheDocument()
  })

  it('no mobile exibe botão de menu e sheet de perfil com aria-modal', async () => {
    cleanup()
    renderLayout(true)
    const user = userEvent.setup()

    expect(screen.getByRole('button', { name: 'Abrir menu' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Abrir perfil' }))
    const dialog = screen.getByRole('dialog', { name: 'Perfil do usuário' })
    expect(dialog).toHaveAttribute('aria-modal', 'true')
  })
})
