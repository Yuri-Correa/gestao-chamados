import { type FormEvent, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../api/client'
import { FeatureGate } from '../components/FeatureGate'
import { useAuth } from '../context/AuthContext'
import type {
  AssigneeOption,
  TicketCategory,
  TicketDetail,
  TicketPriority,
  TicketStatus,
} from '../types'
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
  const [assignees, setAssignees] = useState<AssigneeOption[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [comment, setComment] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [editing, setEditing] = useState(false)
  const [editForm, setEditForm] = useState({
    title: '',
    description: '',
    category: 'General' as TicketCategory,
    priority: 'Medium' as TicketPriority,
    assigneeId: '' as string,
  })

  const canModify =
    !!ticket &&
    !!user &&
    (user.role === 'Admin' ||
      (user.role === 'Attendant' && (ticket.assigneeId === user.id || ticket.status === 'Open')) ||
      (user.role === 'Requester' &&
        ticket.requesterId === user.id &&
        (ticket.status === 'Open' || ticket.status === 'WaitingClient')))
  const canAssign = user?.role === 'Admin' || user?.role === 'Attendant'

  const loadTicket = async () => {
    if (!id) return
    try {
      const data = await api.tickets.get(id)
      setTicket(data)
      setEditForm({
        title: data.title,
        description: data.description,
        category: data.category,
        priority: data.priority,
        assigneeId: data.assigneeId ?? '',
      })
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

  useEffect(() => {
    if (!canAssign) return
    api.users
      .assignees()
      .then(setAssignees)
      .catch(() => {})
  }, [canAssign])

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

  const saveTicket = async (status?: TicketStatus) => {
    if (!ticket) return
    setSubmitting(true)
    try {
      const updated = await api.tickets.update(ticket.id, {
        title: editForm.title,
        description: editForm.description,
        category: editForm.category,
        priority: editForm.priority,
        status: status ?? ticket.status,
        assigneeId: editForm.assigneeId || null,
      })
      setTicket(updated)
      setEditing(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar chamado')
    } finally {
      setSubmitting(false)
    }
  }

  const changeStatus = async (status: TicketStatus) => {
    if (editing) {
      setEditForm((f) => ({ ...f }))
      await saveTicket(status)
      return
    }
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

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!id || !e.target.files?.[0]) return
    setSubmitting(true)
    try {
      await api.tickets.uploadAttachment(id, e.target.files[0])
      await loadTicket()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao enviar anexo')
    } finally {
      setSubmitting(false)
      e.target.value = ''
    }
  }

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
        <div className="action-row">
          {canModify && !editing && (
            <button type="button" className="btn btn-secondary" onClick={() => setEditing(true)}>
              Editar
            </button>
          )}
          {canModify && (
            <>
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
            </>
          )}
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="detail-grid">
        <section className="card">
          <h3>{editing ? 'Editar chamado' : 'Descrição'}</h3>
          {editing ? (
            <form
              className="form-grid"
              onSubmit={(e) => {
                e.preventDefault()
                void saveTicket()
              }}
            >
              <label>
                Título
                <input
                  value={editForm.title}
                  onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                  required
                />
              </label>
              <label>
                Descrição
                <textarea
                  value={editForm.description}
                  onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                  rows={4}
                  required
                />
              </label>
              <label>
                Categoria
                <select
                  value={editForm.category}
                  onChange={(e) =>
                    setEditForm({ ...editForm, category: e.target.value as TicketCategory })
                  }
                >
                  <option value="Access">Acesso</option>
                  <option value="System">Sistema</option>
                  <option value="Infrastructure">Infraestrutura</option>
                  <option value="General">Geral</option>
                </select>
              </label>
              <label>
                Prioridade
                <select
                  value={editForm.priority}
                  onChange={(e) =>
                    setEditForm({ ...editForm, priority: e.target.value as TicketPriority })
                  }
                >
                  <option value="Low">Baixa</option>
                  <option value="Medium">Média</option>
                  <option value="High">Alta</option>
                  <option value="Critical">Crítica</option>
                </select>
              </label>
              {canAssign && (
                <label>
                  Responsável
                  <select
                    value={editForm.assigneeId}
                    onChange={(e) => setEditForm({ ...editForm, assigneeId: e.target.value })}
                  >
                    <option value="">Sem responsável</option>
                    {assignees.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <div className="action-row">
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  Salvar
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setEditing(false)
                    setEditForm({
                      title: ticket.title,
                      description: ticket.description,
                      category: ticket.category,
                      priority: ticket.priority,
                      assigneeId: ticket.assigneeId ?? '',
                    })
                  }}
                >
                  Cancelar
                </button>
              </div>
            </form>
          ) : (
            <>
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
            </>
          )}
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
                        {formatFileSize(a.sizeBytes)} ·{' '}
                        {formatDate(a.uploadedAt ?? a.createdAt ?? '')}
                      </small>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <label className="file-upload">
              <span className="btn btn-secondary">Enviar anexo (PDF/PNG/JPG, máx. 10 MB)</span>
              <input type="file" accept=".pdf,.png,.jpg,.jpeg" onChange={handleUpload} hidden />
            </label>
          </section>
        </FeatureGate>
      </div>
    </div>
  )
}
