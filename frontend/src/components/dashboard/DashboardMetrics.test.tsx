import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { DashboardMetrics } from './DashboardMetrics'
import type { DashboardStats } from '../../types'

const stats: DashboardStats = {
  openTickets: 3,
  inProgressTickets: 2,
  resolvedThisMonth: 1,
  overdueTickets: 0,
  ticketsByStatus: { Open: 3, InProgress: 2 },
  ticketsByPriority: { High: 1, Medium: 4 },
}

describe('DashboardMetrics', () => {
  it('preenche o painel com KPIs e painéis secundários', () => {
    render(
      <MemoryRouter>
        <DashboardMetrics stats={stats} showOverdue={false} role="Admin" />
      </MemoryRouter>,
    )

    expect(screen.getByText('Chamados abertos')).toBeInTheDocument()
    expect(screen.getByText('Por status')).toBeInTheDocument()
    expect(screen.getByText('Por prioridade')).toBeInTheDocument()
    expect(screen.getByText('Ações rápidas')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Ver chamados/i })).toBeInTheDocument()
  })
})
