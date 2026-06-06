import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { api } from '../api/client'
import { CheckCircleIcon, ExternalLinkIcon } from '../components/icons/Icons'
import { useAuth } from '../context/AuthContext'
import type { Notification } from '../types'
import { formatDate } from '../utils/labels'

export function NotificationsPage() {
  const { canNotifications } = useAuth()
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const load = async () => {
      try {
        const data = await api.notifications.list()
        setNotifications(data)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erro ao carregar notificações')
      } finally {
        setLoading(false)
      }
    }
    void load()
  }, [])

  const markRead = async (id: string) => {
    try {
      await api.notifications.markRead(id)
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)),
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao marcar como lida')
    }
  }

  if (!canNotifications) {
    return <Navigate to="/" replace />
  }

  if (loading) {
    return (
      <div className="page-loading">
        <div className="spinner" />
        <p>Carregando notificações...</p>
      </div>
    )
  }

  const unread = notifications.filter((n) => !n.isRead).length

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h2>Notificações</h2>
          <p className="page-subtitle">
            {unread > 0 ? `${unread} não lida(s)` : 'Todas lidas'}
          </p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {notifications.length === 0 ? (
        <div className="card empty-state">
          <p>Nenhuma notificação no momento.</p>
        </div>
      ) : (
        <ul className="notification-list">
          {notifications.map((n) => (
            <li key={n.id} className={`notification-item ${n.isRead ? 'read' : 'unread'}`}>
              <div className="notification-content">
                <strong>{n.title}</strong>
                <p>{n.message}</p>
                <time>{formatDate(n.createdAt)}</time>
              </div>
              <div className="notification-actions">
                {n.ticketId && (
                  <Link
                    to={`/tickets/${n.ticketId}`}
                    className="icon-action-btn"
                    aria-label={`Ver chamado relacionado`}
                    title="Ver chamado"
                  >
                    <ExternalLinkIcon size={16} />
                  </Link>
                )}
                {!n.isRead && (
                  <button
                    type="button"
                    className="icon-action-btn"
                    aria-label="Marcar como lida"
                    title="Marcar como lida"
                    onClick={() => void markRead(n.id)}
                  >
                    <CheckCircleIcon size={16} />
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
