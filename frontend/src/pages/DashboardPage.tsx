import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api/client'
import { useAuth } from '../context/AuthContext'
import type { DashboardStats } from '../types'
import { roleLabels } from '../utils/labels'

const defaultStats: DashboardStats = {
  openTickets: 0,
  inProgressTickets: 0,
  resolvedThisMonth: 0,
  overdueTickets: 0,
}

function StatCard({ label, value, accent }: { label: string; value: number; accent?: string }) {
  return (
    <div className="stat-card" style={accent ? { borderTopColor: accent } : undefined}>
      <span className="stat-label">{label}</span>
      <strong className="stat-value">{value}</strong>
    </div>
  )
}

function SimpleDashboard({ stats }: { stats: DashboardStats }) {
  return (
    <div className="dashboard-simple">
      <p className="dashboard-intro">
        Visão geral simplificada dos chamados da sua organização.
      </p>
      <div className="stat-grid">
        <StatCard label="Chamados abertos" value={stats.openTickets} accent="#2563eb" />
        <StatCard label="Em andamento" value={stats.inProgressTickets} accent="#7c3aed" />
        <StatCard label="Resolvidos no mês" value={stats.resolvedThisMonth} accent="#059669" />
      </div>
    </div>
  )
}

function RoleDashboard({
  role,
  stats,
  showOverdue,
  hideTitle,
}: {
  role: string
  stats: DashboardStats
  showOverdue: boolean
  hideTitle?: boolean
}) {
  const titles: Record<string, string> = {
    Admin: 'Painel do Administrador',
    Attendant: 'Painel do Atendente',
    Requester: 'Painel do Solicitante',
  }

  const statusLabels: Record<string, string> = {
    Open: 'Abertos',
    InProgress: 'Em andamento',
    Resolved: 'Resolvidos',
    Closed: 'Fechados',
  }

  return (
    <div className="dashboard-role">
      {!hideTitle && (
        <h2 className="section-title">{titles[role] ?? 'Painel'}</h2>
      )}
      <div className="stat-grid">
        <StatCard label="Chamados abertos" value={stats.openTickets} accent="#2563eb" />
        <StatCard label="Em andamento" value={stats.inProgressTickets} accent="#7c3aed" />
        <StatCard label="Resolvidos no mês" value={stats.resolvedThisMonth} accent="#059669" />
        {showOverdue && (
          <StatCard label="Fora do SLA" value={stats.overdueTickets} accent="#dc2626" />
        )}
      </div>

      {stats.avgResolutionHours != null && (
        <div className="card info-card">
          <strong>Tempo médio de resolução</strong>
          <span>{stats.avgResolutionHours.toFixed(1)} horas</span>
        </div>
      )}

      {stats.ticketsByStatus && (
        <div className="card">
          <h3>Por status</h3>
          <ul className="breakdown-list">
            {Object.entries(stats.ticketsByStatus).map(([key, val]) => (
              <li key={key}>
                <span>{statusLabels[key] ?? key}</span>
                <strong>{val}</strong>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

function AdminMultiDashboard({ stats, showOverdue }: { stats: DashboardStats; showOverdue: boolean }) {
  const roles = ['Admin', 'Attendant', 'Requester'] as const
  const [activeRole, setActiveRole] = useState<(typeof roles)[number]>('Admin')
  const [roleStats, setRoleStats] = useState<Record<string, DashboardStats>>({
    Admin: stats,
  })

  useEffect(() => {
    const load = async () => {
      const results: Record<string, DashboardStats> = { Admin: stats }
      for (const r of ['Attendant', 'Requester'] as const) {
        try {
          results[r] = await api.dashboard.stats(r)
        } catch {
          results[r] = defaultStats
        }
      }
      setRoleStats(results)
    }
    void load()
  }, [stats])

  return (
    <div className="dashboard-multi">
      <div className="tab-bar">
        {roles.map((r) => (
          <button
            key={r}
            type="button"
            className={activeRole === r ? 'tab active' : 'tab'}
            onClick={() => setActiveRole(r)}
          >
            {roleLabels[r]}
          </button>
        ))}
      </div>
      <RoleDashboard
        role={activeRole}
        stats={roleStats[activeRole] ?? defaultStats}
        showOverdue={showOverdue}
        hideTitle
      />
    </div>
  )
}

export function DashboardPage() {
  const { user, flags } = useAuth()
  const [stats, setStats] = useState<DashboardStats>(defaultStats)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const load = async () => {
      try {
        const data = await api.dashboard.stats()
        setStats(data)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erro ao carregar painel')
      } finally {
        setLoading(false)
      }
    }
    void load()
  }, [])

  if (loading) {
    return (
      <div className="page-loading">
        <div className="spinner" />
        <p>Carregando painel...</p>
      </div>
    )
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h2>Olá, {user?.name.split(' ')[0]}</h2>
          <p className="page-subtitle">
            {flags.roleDashboards
              ? `Painel ${roleLabels[user?.role ?? ''] ?? ''}`
              : 'Visão geral dos chamados'}
          </p>
        </div>
        <Link to="/tickets" className="btn btn-primary">
          Ver chamados
        </Link>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {!flags.roleDashboards ? (
        <SimpleDashboard stats={stats} />
      ) : user?.role === 'Admin' ? (
        <AdminMultiDashboard stats={stats} showOverdue={flags.slaOverdueBadges} />
      ) : (
        <RoleDashboard
          role={user?.role ?? 'Requester'}
          stats={stats}
          showOverdue={flags.slaOverdueBadges}
        />
      )}
    </div>
  )
}
