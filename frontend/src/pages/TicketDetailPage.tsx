import { type FormEvent, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../api/client'
import { FeatureGate } from '../components/FeatureGate'
import {
  ArrowLeftIcon,
  CheckIcon,
  PaperclipIcon,
  PencilIcon,
  SaveIcon,
  SendIcon,
  XIcon,
} from '../components/icons/Icons'
import { useAuth } from '../context/AuthContext'
import type {
  AssigneeOption,
  TicketCategoryTreeItem,
  TicketDetail,
  TicketPriority,
  TicketStatus,
} from '../types'
import {
  formatDate,
  formatFileSize,
  ticketPriorityLabels,
  ticketStatusLabels,
} from '../utils/labels'
import { ticketStatusOptions } from '../utils/ticketStatuses'
import { getCategorySelection, getLeafCategoryId } from '../utils/ticketCategories'

export function TicketDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { flags, user } = useAuth()
  const [ticket, setTicket] = useState<TicketDetail | null>(null)
  const [assignees, setAssignees] = useState<AssigneeOption[]>([])
  const [categories, setCategories] = useState<TicketCategoryTreeItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [comment, setComment] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [editing, setEditing] = useState(false)
  const [pendingStatus, setPendingStatus] = useState<TicketStatus>('Open')
  const [editForm, setEditForm] = useState({
    title: '',
    description: '',
    parentId: '',
    childId: '',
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
  const canChangeStatus = canModify && (user?.role === 'Admin' || user?.role === 'Attendant')

  const loadTicket = async () => {
    if (!id) return
    try {
      const data = await api.tickets.get(id)
      const categoryTree = await api.ticketCategories.listActiveTree()
      setCategories(categoryTree)
      const selection = getCategorySelection(categoryTree, data.categoryItemId)
      setTicket(data)
      setPendingStatus(data.status)
      setEditForm({
        title: data.title,
        description: data.description,
        parentId: selection?.parentId ?? '',
        childId: selection?.childId ?? '',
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
    if (!editForm.parentId) {
      setError('Selecione uma categoria.')
      return
    }
    setSubmitting(true)
    try {
      const updated = await api.tickets.update(ticket.id, {
        title: editForm.title,
        description: editForm.description,
        categoryItemId: getLeafCategoryId(editForm.parentId, editForm.childId),
        priority: editForm.priority,
        status: status ?? ticket.status,
        assigneeId: editForm.assigneeId || null,
      })
      setTicket(updated)
      setPendingStatus(updated.status)
      setEditing(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar chamado')
    } finally {
      setSubmitting(false)
    }
  }

  const applyStatusChange = async () => {
    if (!ticket || pendingStatus === ticket.status) return
    if (!ticket.categoryItemId) {
      setError('Categoria do chamado inválida.')
      return
    }
    setSubmitting(true)
    setError('')
    try {
      const updated = await api.tickets.update(ticket.id, {
        title: ticket.title,
        description: ticket.description,
        categoryItemId: ticket.categoryItemId,
        priority: ticket.priority,
        status: pendingStatus,
        assigneeId: ticket.assigneeId ?? null,
      })
      setTicket(updated)
      setPendingStatus(updated.status)
      window.alert(`Status alterado para "${ticketStatusLabels[updated.status]}".`)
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
          <ArrowLeftIcon size={16} />
          Voltar
        </Link>
      </div>
    )
  }

  return (
    <div className="page ticket-detail">
      <div className="ticket-detail__toolbar">
        <Link to="/tickets" className="back-link">
          <ArrowLeftIcon size={16} />
          Chamados
        </Link>
        {canModify && !editing && (
          <button
            type="button"
            className="icon-action-btn"
            onClick={() => setEditing(true)}
            aria-label="Editar chamado"
            title="Editar"
          >
            <PencilIcon size={16} />
          </button>
        )}
      </div>

      <header className="ticket-detail__hero card">
        <div>
          <p className="ticket-detail__number">Chamado #{ticket.number}</p>
          <h2 className="ticket-detail__title">{ticket.title}</h2>
          <div className="badge-row">
            <span className="badge badge-neutral">
              {ticket.subCategoryName
                ? `${ticket.categoryName} / ${ticket.subCategoryName}`
                : ticket.categoryName ?? ticket.category}
            </span>
            <span className={`badge priority-${ticket.priority.toLowerCase()}`}>
              {ticketPriorityLabels[ticket.priority]}
            </span>
            <span className="badge badge-info">{ticketStatusLabels[ticket.status]}</span>
            {flags.slaOverdueBadges && ticket.isOverdue && (
              <span className="badge badge-danger">Fora do SLA</span>
            )}
          </div>
        </div>

        {canChangeStatus && !editing && (
          <div className="ticket-status-panel">
            <label className="filter-field ticket-status-field">
              Alterar status
              <select
                value={pendingStatus}
                onChange={(e) => setPendingStatus(e.target.value as TicketStatus)}
                disabled={submitting}
              >
                {ticketStatusOptions.map((status) => (
                  <option key={status} value={status}>
                    {ticketStatusLabels[status]}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => void applyStatusChange()}
              disabled={submitting || pendingStatus === ticket.status}
            >
              <CheckIcon size={16} />
              {submitting ? 'Aplicando...' : 'Confirmar'}
            </button>
          </div>
        )}
      </header>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="ticket-detail__layout">
        <div className="ticket-detail__main">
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
                    rows={5}
                    required
                  />
                </label>
                <label>
                  Categoria
                  <select
                    value={editForm.parentId}
                    onChange={(e) => {
                      const selected = categories.find((item) => item.id === e.target.value)
                      setEditForm({
                        ...editForm,
                        parentId: e.target.value,
                        childId: '',
                        priority: selected?.defaultPriority ?? editForm.priority,
                      })
                    }}
                  >
                    {categories.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                </label>
                {(categories.find((item) => item.id === editForm.parentId)?.children.length ?? 0) >
                  0 && (
                  <label>
                    Subcategoria
                    <select
                      value={editForm.childId}
                      onChange={(e) => {
                        const selectedParent = categories.find((item) => item.id === editForm.parentId)
                        const selectedChild = selectedParent?.children.find(
                          (child) => child.id === e.target.value,
                        )
                        setEditForm({
                          ...editForm,
                          childId: e.target.value,
                          priority:
                            selectedChild?.defaultPriority ??
                            selectedParent?.defaultPriority ??
                            editForm.priority,
                        })
                      }}
                    >
                      <option value="">Sem subcategoria</option>
                      {categories
                        .find((item) => item.id === editForm.parentId)
                        ?.children.map((child) => (
                          <option key={child.id} value={child.id}>
                            {child.name}
                          </option>
                        ))}
                    </select>
                  </label>
                )}
                <label>
                  Prioridade
                  <select
                    value={editForm.priority}
                    onChange={(e) =>
                      setEditForm({ ...editForm, priority: e.target.value as TicketPriority })
                    }
                  >
                    {Object.entries(ticketPriorityLabels).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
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
                    <SaveIcon size={16} />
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
                        parentId: getCategorySelection(categories, ticket.categoryItemId)?.parentId ?? '',
                        childId: getCategorySelection(categories, ticket.categoryItemId)?.childId ?? '',
                        priority: ticket.priority,
                        assigneeId: ticket.assigneeId ?? '',
                      })
                    }}
                  >
                    <XIcon size={16} />
                    Cancelar
                  </button>
                </div>
              </form>
            ) : (
              <p className="description">{ticket.description}</p>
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
                <SendIcon size={16} />
                {submitting ? 'Enviando...' : 'Comentar'}
              </button>
            </form>
          </section>
        </div>

        <aside className="ticket-detail__aside">
          <section className="card ticket-meta-card">
            <h3>Informações</h3>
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
              {ticket.closedAt && (
                <div>
                  <dt>Encerrado em</dt>
                  <dd>{formatDate(ticket.closedAt)}</dd>
                </div>
              )}
            </dl>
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
                      <span className="file-icon" aria-hidden>
                        📎
                      </span>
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
              {canModify && (
                <label className="file-upload">
                  <span className="btn btn-secondary btn-sm" title="PDF, PNG ou JPG — máx. 10 MB">
                    <PaperclipIcon size={16} />
                    Anexar
                  </span>
                  <input type="file" accept=".pdf,.png,.jpg,.jpeg" onChange={handleUpload} hidden />
                </label>
              )}
            </section>
          </FeatureGate>
        </aside>
      </div>
    </div>
  )
}
