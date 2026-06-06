import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api/client'
import { PlusIcon } from '../components/icons/Icons'
import { useAuth } from '../context/AuthContext'
import type { TicketCategoryTreeItem, TicketStatus, TicketSummary } from '../types'
import { formatDate, ticketPriorityLabels, ticketStatusLabels } from '../utils/labels'

export function TicketsListPage() {
  const { flags } = useAuth()
  const [tickets, setTickets] = useState<TicketSummary[]>([])
  const [categories, setCategories] = useState<TicketCategoryTreeItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [categoryItemId, setCategoryItemId] = useState('')
  const [status, setStatus] = useState<TicketStatus | ''>('')

  useEffect(() => {
    const load = async () => {
      try {
        const params: Record<string, string> = {}
        if (search) params.search = search
        if (categoryItemId) params.categoryItemId = categoryItemId
        if (status) params.status = status
        const data = await api.tickets.list(Object.keys(params).length ? params : undefined)
        setTickets(data)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erro ao carregar chamados')
      } finally {
        setLoading(false)
      }
    }
    void load()
  }, [search, categoryItemId, status])

  useEffect(() => {
    api.ticketCategories
      .listActiveTree()
      .then(setCategories)
      .catch(() => {})
  }, [])

  const filtered = tickets

  if (loading) {
    return (
      <div className="page-loading">
        <div className="spinner" />
        <p>Carregando chamados...</p>
      </div>
    )
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h2>Chamados</h2>
          <p className="page-subtitle">{filtered.length} registros encontrados</p>
        </div>
        <Link to="/tickets/new" className="btn btn-primary">
          <PlusIcon size={16} />
          Novo chamado
        </Link>
      </div>

      <div className="filters-row">
        <input
          type="search"
          className="search-input"
          placeholder="Buscar por título ou número..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select value={categoryItemId} onChange={(e) => setCategoryItemId(e.target.value)}>
          <option value="">Todas categorias</option>
          {categories.map((parent) => (
            <option key={parent.id} value={parent.id}>
              {parent.name}
            </option>
          ))}
          {categories.flatMap((parent) =>
            parent.children.map((child) => (
              <option key={child.id} value={child.id}>
                {parent.name} / {child.name}
              </option>
            )),
          )}
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value as TicketStatus | '')}>
          <option value="">Todos status</option>
          <option value="Open">Aberto</option>
          <option value="InProgress">Em andamento</option>
          <option value="Closed">Fechado</option>
          <option value="Cancelled">Cancelado</option>
        </select>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Título</th>
              <th>Categoria</th>
              <th>Prioridade</th>
              <th>Status</th>
              <th>Solicitante</th>
              <th>Aberto em</th>
              {flags.slaOverdueBadges && <th>SLA</th>}
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={flags.slaOverdueBadges ? 8 : 7} className="empty-cell">
                  Nenhum chamado encontrado
                </td>
              </tr>
            ) : (
              filtered.map((ticket) => (
                <tr key={ticket.id}>
                  <td>
                    <Link to={`/tickets/${ticket.id}`} className="link">
                      #{ticket.number}
                    </Link>
                  </td>
                  <td>{ticket.title}</td>
                  <td>
                    <span className="badge badge-neutral">
                      {ticket.subCategoryName
                        ? `${ticket.categoryName} / ${ticket.subCategoryName}`
                        : ticket.categoryName ?? ticket.category}
                    </span>
                  </td>
                  <td>
                    <span className={`badge priority-${ticket.priority.toLowerCase()}`}>
                      {ticketPriorityLabels[ticket.priority]}
                    </span>
                  </td>
                  <td>
                    <span className="badge badge-neutral">
                      {ticketStatusLabels[ticket.status]}
                    </span>
                  </td>
                  <td>{ticket.requesterName}</td>
                  <td>{formatDate(ticket.openedAt)}</td>
                  {flags.slaOverdueBadges && (
                    <td>
                      {ticket.isOverdue ? (
                        <span className="badge badge-danger">Fora do SLA</span>
                      ) : (
                        <span className="badge badge-success">No prazo</span>
                      )}
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
