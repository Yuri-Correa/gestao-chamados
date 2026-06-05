import { useEffect, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../api/client'
import { FeatureGate } from '../components/FeatureGate'
import { useAuth } from '../context/AuthContext'
import type { TicketDetail, TicketStatus } from '../types'
import {
  formatDate,
  formatFileSize,
  ticketCategoryLabels,
  ticketPriorityLabels,
  ticketStatusLabels,
} from '../utils/labels'

export function TicketDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { flags, user } = useAuth()
  const [ticket, setTicket] = useState<TicketDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [comment, setComment] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const loadTicket = async () => {
    if (!id) return
    try {
      const data = await api.tickets.get(id)
      setTicket(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar chamado')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadTicket()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  const handleComment = async (e: FormEvent) => {
    e.preventDefault()
    if (!id || !comment.trim()) return
    setSubmitting(true)
    try {
      const updated = await api.tickets.addComment(id, comment.trim())
      setTicket(updated)
      setComment('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao enviar comentário')
    } finally {
      setSubmitting(false)
    }
  }

  const changeStatus = async (status: TicketStatus) => {
    if (!ticket) return
    setSubmitting(true)
    try {
      const updated = await api.tickets.update(ticket.id, {
        title: ticket.title,
        description: ticket.description,
        category: ticket.category,
        priority: ticket.priority,
        status,
        assigneeId: ticket.assigneeId ?? null,
      })
      setTicket(updated)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao atualizar status')
    } finally {
      setSubmitting(false)
    }
  }

  const canChangeStatus = user?.role === 'Admin' || user?.role === 'Attendant' || user?.role === 'Requester'

  if (loading) {
    return (
      <div className="page-loading">
        <div className="spinner" />
        <p>Carregando chamado...</p>
      </div>
    )
  }

  if (!ticket) {
    return (
      <div className="page">
        <div className="alert alert-error">{error || 'Chamado não encontrado'}</div>
        <Link to="/tickets" className="btn btn-secondary">
          Voltar
        </Link>
      </div>
    )
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <Link to="/tickets" className="back-link">
            ← Voltar aos chamados
          </Link>
          <h2>
            #{ticket.number} — {ticket.title}
          </h2>
          <div className="badge-row">
            <span className="badge badge-neutral">{ticketCategoryLabels[ticket.category]}</span>
            <span className={`badge priority-${ticket.priority.toLowerCase()}`}>
              {ticketPriorityLabels[ticket.priority]}
            </span>
            <span className="badge badge-neutral">{ticketStatusLabels[ticket.status]}</span>
            {flags.slaOverdueBadges && ticket.isOverdue && (
              <span className="badge badge-danger">Fora do SLA</span>
            )}
          </div>
        </div>
        {canChangeStatus && (
          <div className="action-row">
            <button type="button" className="btn btn-secondary" onClick={() => changeStatus('InProgress')}>
              Em andamento
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => changeStatus('Resolved')}>
              Resolver
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => changeStatus('Closed')}>
              Fechar
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => changeStatus('Cancelled')}>
              Cancelar
            </button>
            {ticket.status === 'Closed' && (
              <button type="button" className="btn btn-primary" onClick={() => changeStatus('Open')}>
                Reabrir
              </button>
            )}
          </div>
        )}
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="detail-grid">
        <section className="card">
          <h3>Descrição</h3>
          <p className="description">{ticket.description}</p>
          <dl className="meta-list">
            <div>
              <dt>Solicitante</dt>
              <dd>{ticket.requesterName}</dd>
            </div>
            {ticket.assigneeName && (
              <div>
                <dt>Responsável</dt>
                <dd>{ticket.assigneeName}</dd>
              </div>
            )}
            <div>
              <dt>Aberto em</dt>
              <dd>{formatDate(ticket.openedAt)}</dd>
            </div>
          </dl>
        </section>

        <section className="card">
          <h3>Comentários</h3>
          {ticket.comments.length === 0 ? (
            <p className="empty-text">Nenhum comentário ainda.</p>
          ) : (
            <ul className="comment-list">
              {ticket.comments.map((c) => (
                <li key={c.id} className="comment-item">
                  <header>
                    <strong>{c.authorName}</strong>
                    <time>{formatDate(c.createdAt)}</time>
                  </header>
                  <p>{c.content}</p>
                </li>
              ))}
            </ul>
          )}

          <form className="comment-form" onSubmit={handleComment}>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Escreva um comentário..."
              rows={3}
              required
            />
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Enviando...' : 'Adicionar comentário'}
            </button>
          </form>
        </section>

        <FeatureGate feature="attachments">
          <section className="card">
            <h3>Anexos</h3>
            {ticket.attachments.length === 0 ? (
              <p className="empty-text">Nenhum anexo.</p>
            ) : (
              <ul className="attachment-list">
                {ticket.attachments.map((a) => (
                  <li key={a.id}>
                    <span className="file-icon">📎</span>
                    <div>
                      <strong>{a.fileName}</strong>
                      <small>
                        {formatFileSize(a.sizeBytes)} · {formatDate(a.uploadedAt ?? a.createdAt ?? '')}
                      </small>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </FeatureGate>

        <FeatureGate feature="emailFeatures">
          <section className="card">
            <h3>E-mail</h3>
            <p className="empty-text">
              Notificações por e-mail habilitadas para este chamado (cenário Completo).
            </p>
            <button type="button" className="btn btn-secondary">
              Enviar atualização por e-mail
            </button>
          </section>
        </FeatureGate>
      </div>
    </div>
  )
}
