import { Fragment, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Navigate } from 'react-router-dom'
import { api } from '../api/client'
import { ChevronDownIcon, ChevronUpIcon, ExternalLinkIcon } from '../components/icons/Icons'
import { useAuth } from '../context/AuthContext'
import type {
  AnalystReportRow,
  ClientReportGroup,
  ClientReportTicket,
  ReportsOverview,
  UserRole,
} from '../types'
import { ticketPriorityLabels, ticketStatusLabels } from '../utils/labels'

type ReportViewType = 'client' | 'analyst'

function documentTypeLabel(value: string): string {
  switch (value) {
    case 'Cnpj':
      return 'CNPJ'
    case 'Cpf':
      return 'CPF'
    default:
      return 'Documento'
  }
}

function clientGroupKey(group: ClientReportGroup): string {
  return `${group.documentType}:${group.documentNumber}`
}

function StatCards({ open, inProgress, resolved }: { open: number; inProgress: number; resolved: number }) {
  return (
    <div className="stat-grid">
      <div className="stat-card">
        <span className="stat-label">Abertos</span>
        <strong className="stat-value">{open}</strong>
      </div>
      <div className="stat-card">
        <span className="stat-label">Em andamento</span>
        <strong className="stat-value">{inProgress}</strong>
      </div>
      <div className="stat-card">
        <span className="stat-label">Resolvidos</span>
        <strong className="stat-value">{resolved}</strong>
      </div>
    </div>
  )
}

function TicketHistoryTable({
  tickets,
  showAssignee,
  showClient,
}: {
  tickets: ClientReportTicket[]
  showAssignee: boolean
  showClient: boolean
}) {
  if (tickets.length === 0) {
    return <p className="page-subtitle">Nenhum chamado neste filtro.</p>
  }

  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            <th>#</th>
            <th>Título</th>
            <th>Status</th>
            <th>Prioridade</th>
            {showClient && <th>Cliente</th>}
            {showClient && <th>CNPJ / documento</th>}
            {showAssignee && <th>Atendente</th>}
            <th>Aberto em</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {tickets.map((ticket) => (
            <tr key={ticket.id}>
              <td>{ticket.number}</td>
              <td>{ticket.title}</td>
              <td>{ticketStatusLabels[ticket.status]}</td>
              <td>{ticketPriorityLabels[ticket.priority]}</td>
              {showClient && <td>{ticket.clientOrganizationName ?? '—'}</td>}
              {showClient && <td>{ticket.clientDocumentNumber ?? '—'}</td>}
              {showAssignee && <td>{ticket.assigneeName ?? '—'}</td>}
              <td>{new Date(ticket.openedAt).toLocaleString('pt-BR')}</td>
              <td>
                <Link
                  to={`/tickets/${ticket.id}`}
                  className="icon-action-btn"
                  aria-label={`Ver chamado #${ticket.number}`}
                  title={`Ver chamado #${ticket.number}`}
                >
                  <ExternalLinkIcon size={16} />
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function ClientSummaryTable({
  groups,
  emptyMessage,
}: {
  groups: ClientReportGroup[]
  emptyMessage: string
}) {
  const [expanded, setExpanded] = useState<string | null>(null)

  if (groups.length === 0) {
    return <p className="page-subtitle">{emptyMessage}</p>
  }

  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            <th>Organização</th>
            <th>CNPJ / documento</th>
            <th>Abertos</th>
            <th>Em andamento</th>
            <th>Resolvidos</th>
            <th>Total</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {groups.map((group) => {
            const key = clientGroupKey(group)
            const isOpen = expanded === key
            return (
              <Fragment key={key}>
                <tr>
                  <td>{group.organizationName}</td>
                  <td>
                    <span className="badge">{documentTypeLabel(group.documentType)}</span>{' '}
                    {group.documentNumber}
                  </td>
                  <td>{group.openCount}</td>
                  <td>{group.inProgressCount}</td>
                  <td>{group.resolvedCount}</td>
                  <td>{group.totalCount}</td>
                  <td>
                    <button
                      type="button"
                      className="icon-action-btn"
                      aria-expanded={isOpen}
                      aria-label={isOpen ? 'Ocultar chamados' : 'Ver chamados'}
                      title={isOpen ? 'Ocultar chamados' : 'Ver chamados'}
                      onClick={() => setExpanded(isOpen ? null : key)}
                    >
                      {isOpen ? <ChevronUpIcon size={16} /> : <ChevronDownIcon size={16} />}
                    </button>
                  </td>
                </tr>
                {isOpen && (
                  <tr>
                    <td colSpan={7} className="report-detail-cell">
                      <TicketHistoryTable tickets={group.tickets} showAssignee showClient={false} />
                    </td>
                  </tr>
                )}
              </Fragment>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function AnalystSummaryTable({
  rows,
  emptyMessage,
}: {
  rows: AnalystReportRow[]
  emptyMessage: string
}) {
  const [expanded, setExpanded] = useState<string | null>(null)

  if (rows.length === 0) {
    return <p className="page-subtitle">{emptyMessage}</p>
  }

  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            <th>Analista</th>
            <th>Abertos</th>
            <th>Em andamento</th>
            <th>Resolvidos</th>
            <th>Total</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const isOpen = expanded === row.analystId
            return (
              <Fragment key={row.analystId}>
                <tr>
                  <td>{row.analystName}</td>
                  <td>{row.openCount}</td>
                  <td>{row.inProgressCount}</td>
                  <td>{row.resolvedCount}</td>
                  <td>{row.totalCount}</td>
                  <td>
                    <button
                      type="button"
                      className="icon-action-btn"
                      aria-expanded={isOpen}
                      aria-label={isOpen ? 'Ocultar chamados' : 'Ver chamados'}
                      title={isOpen ? 'Ocultar chamados' : 'Ver chamados'}
                      onClick={() => setExpanded(isOpen ? null : row.analystId)}
                    >
                      {isOpen ? <ChevronUpIcon size={16} /> : <ChevronDownIcon size={16} />}
                    </button>
                  </td>
                </tr>
                {isOpen && (
                  <tr>
                    <td colSpan={6} className="report-detail-cell">
                      <TicketHistoryTable tickets={row.tickets} showAssignee={false} showClient />
                    </td>
                  </tr>
                )}
              </Fragment>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function subtitleForRole(role: UserRole | undefined): string {
  switch (role) {
    case 'Admin':
      return 'Filtre por tipo (cliente ou analista) e refine por CNPJ ou nome. Visualização apenas na tela.'
    case 'Attendant':
      return 'Seus chamados como analista ou dos clientes que você atendeu. Filtre por CNPJ (cliente) ou seu nome (analista).'
    case 'Requester':
      return 'Seus chamados agrupados por CNPJ ou documento da organização.'
    default:
      return ''
  }
}

export function ReportsPage() {
  const { canReports, user } = useAuth()
  const [data, setData] = useState<ReportsOverview | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [viewType, setViewType] = useState<ReportViewType>('client')
  const [entityFilter, setEntityFilter] = useState('all')

  const role = user?.role
  const canPickAnalyst = role === 'Admin' || role === 'Attendant'

  useEffect(() => {
    const load = async () => {
      try {
        setData(await api.reports.overview())
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erro ao carregar relatórios')
      } finally {
        setLoading(false)
      }
    }
    void load()
  }, [])

  useEffect(() => {
    setEntityFilter('all')
  }, [viewType])

  const filteredClients = useMemo(() => {
    if (!data) return []
    if (entityFilter === 'all') return data.clients
    return data.clients.filter((g) => clientGroupKey(g) === entityFilter)
  }, [data, entityFilter])

  const filteredAnalysts = useMemo(() => {
    if (!data) return []
    if (entityFilter === 'all') return data.analysts
    return data.analysts.filter((a) => a.analystId === entityFilter)
  }, [data, entityFilter])

  const summaryStats = useMemo(() => {
    if (viewType === 'client') {
      return filteredClients.reduce(
        (acc, g) => ({
          open: acc.open + g.openCount,
          inProgress: acc.inProgress + g.inProgressCount,
          resolved: acc.resolved + g.resolvedCount,
        }),
        { open: 0, inProgress: 0, resolved: 0 },
      )
    }
    return filteredAnalysts.reduce(
      (acc, a) => ({
        open: acc.open + a.openCount,
        inProgress: acc.inProgress + a.inProgressCount,
        resolved: acc.resolved + a.resolvedCount,
      }),
      { open: 0, inProgress: 0, resolved: 0 },
    )
  }, [viewType, filteredClients, filteredAnalysts])

  if (!canReports) {
    return <Navigate to="/" replace />
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h2>Relatórios</h2>
          <p className="page-subtitle">{subtitleForRole(role)}</p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <div className="page-loading">
          <div className="spinner" />
          <p>Carregando relatórios...</p>
        </div>
      ) : (
        data && (
          <>
            <section className="card">
              <h3>Filtros</h3>
              <div className="filters-row">
                {canPickAnalyst && (
                  <label>
                    Tipo
                    <select
                      value={viewType}
                      onChange={(e) => setViewType(e.target.value as ReportViewType)}
                    >
                      <option value="client">Cliente</option>
                      <option value="analyst">Analista</option>
                    </select>
                  </label>
                )}

                {viewType === 'client' && (
                  <label>
                    CNPJ / documento
                    <select
                      value={entityFilter}
                      onChange={(e) => setEntityFilter(e.target.value)}
                    >
                      <option value="all">Todos</option>
                      {data.clients.map((g) => (
                        <option key={clientGroupKey(g)} value={clientGroupKey(g)}>
                          {g.documentNumber} — {g.organizationName}
                        </option>
                      ))}
                    </select>
                  </label>
                )}

                {viewType === 'analyst' && canPickAnalyst && (
                  <label>
                    Nome do analista
                    <select
                      value={entityFilter}
                      onChange={(e) => setEntityFilter(e.target.value)}
                    >
                      <option value="all">Todos</option>
                      {data.analysts.map((a) => (
                        <option key={a.analystId} value={a.analystId}>
                          {a.analystName}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
              </div>
            </section>

            <section className="card">
              <h3>Resumo</h3>
              <StatCards
                open={summaryStats.open}
                inProgress={summaryStats.inProgress}
                resolved={summaryStats.resolved}
              />
            </section>

            <section className="card">
              {viewType === 'client' ? (
                <>
                  <h3>Chamados por cliente</h3>
                  <p className="page-subtitle">
                    Agrupados por CNPJ ou documento de identificação do solicitante.
                  </p>
                  <ClientSummaryTable
                    groups={filteredClients}
                    emptyMessage="Nenhum chamado encontrado para este filtro."
                  />
                </>
              ) : (
                <>
                  <h3>Chamados por analista</h3>
                  <p className="page-subtitle">
                    Indicadores e histórico dos chamados atribuídos a cada atendente.
                  </p>
                  <AnalystSummaryTable
                    rows={filteredAnalysts}
                    emptyMessage="Nenhum chamado atribuído para este filtro."
                  />
                </>
              )}
            </section>
          </>
        )
      )}
    </div>
  )
}
