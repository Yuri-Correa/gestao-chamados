import { Fragment, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Navigate } from 'react-router-dom'
import { api } from '../api/client'
import { useAuth } from '../context/AuthContext'
import type { AnalystReportRow, ClientReportGroup, ReportsOverview } from '../types'
import { ticketPriorityLabels, ticketStatusLabels } from '../utils/labels'

type AdminTab = 'clients' | 'analysts' | 'pdf'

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

function ClientGroupsTable({
  groups,
  emptyMessage,
  showAssignee,
}: {
  groups: ClientReportGroup[]
  emptyMessage: string
  showAssignee: boolean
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
            <th>Documento</th>
            <th>Abertos</th>
            <th>Em andamento</th>
            <th>Resolvidos</th>
            <th>Total</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {groups.map((group) => {
            const key = `${group.documentType}:${group.documentNumber}`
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
                      className="btn btn-secondary btn-sm"
                      onClick={() => setExpanded(isOpen ? null : key)}
                    >
                      {isOpen ? 'Ocultar' : 'Histórico'}
                    </button>
                  </td>
                </tr>
                {isOpen && (
                  <tr>
                    <td colSpan={7} className="report-detail-cell">
                      <table className="data-table nested-table">
                        <thead>
                          <tr>
                            <th>#</th>
                            <th>Título</th>
                            <th>Status</th>
                            <th>Prioridade</th>
                            {showAssignee && <th>Atendente</th>}
                            <th>Aberto em</th>
                            <th />
                          </tr>
                        </thead>
                        <tbody>
                          {group.tickets.map((ticket) => (
                            <tr key={ticket.id}>
                              <td>{ticket.number}</td>
                              <td>{ticket.title}</td>
                              <td>{ticketStatusLabels[ticket.status]}</td>
                              <td>{ticketPriorityLabels[ticket.priority]}</td>
                              {showAssignee && <td>{ticket.assigneeName ?? '—'}</td>}
                              <td>{new Date(ticket.openedAt).toLocaleString('pt-BR')}</td>
                              <td>
                                <Link to={`/tickets/${ticket.id}`} className="btn btn-secondary btn-sm">
                                  Ver
                                </Link>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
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

function AnalystsTable({ rows, emptyMessage }: { rows: AnalystReportRow[]; emptyMessage: string }) {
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
            <th>Total atribuídos</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.analystId}>
              <td>{row.analystName}</td>
              <td>{row.openCount}</td>
              <td>{row.inProgressCount}</td>
              <td>{row.resolvedCount}</td>
              <td>{row.totalCount}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function ReportsPage() {
  const { canReports, user } = useAuth()
  const [data, setData] = useState<ReportsOverview | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [adminTab, setAdminTab] = useState<AdminTab>('clients')
  const [downloading, setDownloading] = useState(false)
  const [pdfSuccess, setPdfSuccess] = useState('')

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

  if (!canReports) {
    return <Navigate to="/" replace />
  }

  const handleDownload = async () => {
    setError('')
    setPdfSuccess('')
    setDownloading(true)
    try {
      const blob = await api.reports.downloadPdf()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `relatorio-chamados-${new Date().toISOString().slice(0, 10)}.pdf`
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
      setPdfSuccess('Relatório PDF baixado com sucesso.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao baixar relatório')
    } finally {
      setDownloading(false)
    }
  }

  const myAnalystRow = data?.analysts[0]
  const role = user?.role

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h2>Relatórios</h2>
          <p className="page-subtitle">
            {role === 'Admin' &&
              'Visão de gestão: todos os clientes (por CNPJ/documento) e todos os analistas.'}
            {role === 'Attendant' &&
              'Seus indicadores e histórico dos clientes que você atendeu (somente chamados atribuídos a você).'}
            {role === 'Requester' &&
              'Seus chamados agrupados pela organização (CNPJ ou documento de identificação).'}
          </p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {pdfSuccess && <div className="alert alert-success">{pdfSuccess}</div>}

      {loading ? (
        <div className="page-loading">
          <div className="spinner" />
          <p>Carregando relatórios...</p>
        </div>
      ) : (
        data && (
          <>
            {role === 'Admin' && (
              <>
                <div className="tab-bar">
                  <button
                    type="button"
                    className={`tab ${adminTab === 'clients' ? 'active' : ''}`}
                    onClick={() => setAdminTab('clients')}
                  >
                    Por cliente
                  </button>
                  <button
                    type="button"
                    className={`tab ${adminTab === 'analysts' ? 'active' : ''}`}
                    onClick={() => setAdminTab('analysts')}
                  >
                    Por analista
                  </button>
                  <button
                    type="button"
                    className={`tab ${adminTab === 'pdf' ? 'active' : ''}`}
                    onClick={() => setAdminTab('pdf')}
                  >
                    Exportar PDF
                  </button>
                </div>

                {adminTab === 'clients' && (
                  <section className="card">
                    <h3>Clientes por CNPJ / documento</h3>
                    <p className="page-subtitle">
                      Chamados agrupados por documento do solicitante. Histórico completo de cada
                      cliente.
                    </p>
                    <ClientGroupsTable
                      groups={data.clients}
                      emptyMessage="Nenhum chamado encontrado."
                      showAssignee
                    />
                  </section>
                )}

                {adminTab === 'analysts' && (
                  <section className="card">
                    <h3>Desempenho por analista</h3>
                    <p className="page-subtitle">
                      Quantidade de chamados abertos, em andamento e resolvidos por atendente.
                    </p>
                    <AnalystsTable
                      rows={data.analysts}
                      emptyMessage="Nenhum chamado atribuído a analistas."
                    />
                  </section>
                )}

                {adminTab === 'pdf' && (
                  <div className="card report-card">
                    <div className="report-icon">📄</div>
                    <div>
                      <h3>Relatório consolidado (PDF)</h3>
                      <p>Exporta todos os chamados visíveis para gestão.</p>
                    </div>
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => void handleDownload()}
                      disabled={downloading}
                    >
                      {downloading ? 'Gerando PDF...' : 'Baixar PDF'}
                    </button>
                  </div>
                )}
              </>
            )}

            {role === 'Attendant' && (
              <>
                {myAnalystRow && (
                  <section className="card">
                    <h3>Meus indicadores</h3>
                    <StatCards
                      open={myAnalystRow.openCount}
                      inProgress={myAnalystRow.inProgressCount}
                      resolved={myAnalystRow.resolvedCount}
                    />
                  </section>
                )}
                <section className="card">
                  <h3>Clientes atendidos</h3>
                  <p className="page-subtitle">
                    Histórico por CNPJ/documento — apenas chamados atribuídos a você.
                  </p>
                  <ClientGroupsTable
                    groups={data.clients}
                    emptyMessage="Você ainda não possui chamados atribuídos."
                    showAssignee={false}
                  />
                </section>
                <div className="card report-card">
                  <div className="report-icon">📄</div>
                  <div>
                    <h3>Exportar meus chamados (PDF)</h3>
                    <p>PDF contendo somente os chamados atribuídos a você.</p>
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => void handleDownload()}
                    disabled={downloading}
                  >
                    {downloading ? 'Gerando PDF...' : 'Baixar PDF'}
                  </button>
                </div>
              </>
            )}

            {role === 'Requester' && (
              <>
                {data.clients[0] && (
                  <section className="card">
                    <h3>Resumo</h3>
                    <StatCards
                      open={data.clients.reduce((s, g) => s + g.openCount, 0)}
                      inProgress={data.clients.reduce((s, g) => s + g.inProgressCount, 0)}
                      resolved={data.clients.reduce((s, g) => s + g.resolvedCount, 0)}
                    />
                  </section>
                )}
                <section className="card">
                  <h3>Meus chamados por organização</h3>
                  <p className="page-subtitle">
                    Agrupados pelo CNPJ ou documento vinculado ao seu cadastro.
                  </p>
                  <ClientGroupsTable
                    groups={data.clients}
                    emptyMessage="Você ainda não abriu chamados."
                    showAssignee
                  />
                </section>
              </>
            )}
          </>
        )
      )}
    </div>
  )
}
