import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { DashboardMetrics } from '../components/dashboard/DashboardMetrics'
import { api } from '../api/client'
import { ListIcon } from '../components/icons/Icons'
import { useAuth } from '../context/AuthContext'
import type { DashboardStats } from '../types'
import { roleLabels } from '../utils/labels'

const defaultStats: DashboardStats = {
  openTickets: 0,
  inProgressTickets: 0,
  resolvedThisMonth: 0,
  overdueTickets: 0,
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
      <DashboardMetrics
        stats={roleStats[activeRole] ?? defaultStats}
        showOverdue={showOverdue}
        role={activeRole}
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
    <div className="page page--dashboard">
      <div className="page-header">
        <div>
          <h2>Olá, {user?.name.split(' ')[0]}</h2>
          <p className="page-subtitle">
            {flags.roleDashboards
              ? `Painel ${roleLabels[user?.role ?? ''] ?? ''}`
              : 'Visão geral dos chamados'}
          </p>
        </div>
        <Link to="/tickets" className="btn btn-primary page-header-cta">
          <ListIcon size={16} />
          Ver chamados
        </Link>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {!flags.roleDashboards ? (
        <DashboardMetrics
          stats={stats}
          showOverdue={false}
          role={user?.role}
          intro="Visão geral simplificada dos chamados da sua organização."
        />
      ) : user?.role === 'Admin' ? (
        <AdminMultiDashboard stats={stats} showOverdue={flags.slaOverdueBadges} />
      ) : (
        <DashboardMetrics
          stats={stats}
          showOverdue={flags.slaOverdueBadges}
          role={user?.role}
        />
      )}
    </div>
  )
}
