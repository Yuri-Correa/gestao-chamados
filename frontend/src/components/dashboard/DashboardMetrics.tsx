import { Link } from 'react-router-dom'
import type { DashboardStats, UserRole } from '../../types'

const STATUS_LABELS: Record<string, string> = {
  Open: 'Abertos',
  InAnalysis: 'Em análise',
  InProgress: 'Em andamento',
  WaitingClient: 'Aguardando cliente',
  Resolved: 'Resolvidos',
  Closed: 'Fechados',
  Cancelled: 'Cancelados',
}

const PRIORITY_LABELS: Record<string, string> = {
  Low: 'Baixa',
  Medium: 'Média',
  High: 'Alta',
  Critical: 'Crítica',
}

export function StatCard({
  label,
  value,
  accent,
}: {
  label: string
  value: number
  accent?: string
}) {
  return (
    <div className="stat-card" style={accent ? { borderTopColor: accent } : undefined}>
      <span className="stat-label">{label}</span>
      <strong className="stat-value">{value}</strong>
    </div>
  )
}

function BreakdownCard({
  title,
  entries,
  labels,
}: {
  title: string
  entries: Record<string, number>
  labels: Record<string, string>
}) {
  const items = Object.entries(entries).filter(([, value]) => value > 0)
  if (items.length === 0) {
    return (
      <div className="card dashboard-panel">
        <h3>{title}</h3>
        <p className="dashboard-empty">Nenhum dado no momento.</p>
      </div>
    )
  }

  return (
    <div className="card dashboard-panel">
      <h3>{title}</h3>
      <ul className="breakdown-list">
        {items.map(([key, val]) => (
          <li key={key}>
            <span>{labels[key] ?? key}</span>
            <strong>{val}</strong>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function QuickActionsPanel({ role }: { role?: UserRole }) {
  return (
    <div className="card dashboard-panel dashboard-panel--actions">
      <h3>Ações rápidas</h3>
      <div className="quick-actions">
        <Link to="/tickets" className="quick-action">
          Ver chamados
        </Link>
        {(role === 'Requester' || role === 'Admin') && (
          <Link to="/tickets/new" className="quick-action">
            Abrir chamado
          </Link>
        )}
        {role === 'Admin' && (
          <Link to="/admin/users" className="quick-action">
            Gerenciar usuários
          </Link>
        )}
      </div>
    </div>
  )
}

export function DashboardMetrics({
  stats,
  showOverdue,
  role,
  intro,
}: {
  stats: DashboardStats
  showOverdue: boolean
  role?: UserRole
  intro?: string
}) {
  const kpiCount = showOverdue ? 4 : 3

  return (
    <div className="dashboard-body">
      {intro && <p className="dashboard-intro">{intro}</p>}

      <div className={`stat-grid stat-grid--kpis stat-grid--cols-${kpiCount}`}>
        <StatCard label="Chamados abertos" value={stats.openTickets} accent="#2563eb" />
        <StatCard label="Em andamento" value={stats.inProgressTickets} accent="#7c3aed" />
        <StatCard label="Resolvidos no mês" value={stats.resolvedThisMonth} accent="#059669" />
        {showOverdue && (
          <StatCard label="Fora do SLA" value={stats.overdueTickets} accent="#dc2626" />
        )}
      </div>

      <div className="dashboard-panels">
        {stats.ticketsByStatus && (
          <BreakdownCard
            title="Por status"
            entries={stats.ticketsByStatus}
            labels={STATUS_LABELS}
          />
        )}
        {stats.ticketsByPriority && (
          <BreakdownCard
            title="Por prioridade"
            entries={stats.ticketsByPriority}
            labels={PRIORITY_LABELS}
          />
        )}
        <QuickActionsPanel role={role} />
      </div>

      {stats.avgResolutionHours != null && (
        <div className="card info-card dashboard-info">
          <strong>Tempo médio de resolução</strong>
          <span>{stats.avgResolutionHours.toFixed(1)} horas</span>
        </div>
      )}
    </div>
  )
}
