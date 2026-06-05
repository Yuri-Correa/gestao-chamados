import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { api } from '../api/client'
import { useAuth } from '../context/AuthContext'

export function ReportsPage() {
  const { canReports } = useAuth()
  const [downloading, setDownloading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  if (!canReports) {
    return <Navigate to="/" replace />
  }

  const handleDownload = async () => {
    setError('')
    setSuccess('')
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
      setSuccess('Relatório PDF baixado com sucesso.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao baixar relatório')
    } finally {
      setDownloading(false)
    }
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h2>Relatórios</h2>
          <p className="page-subtitle">Exportação de dados em PDF</p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="card report-card">
        <div className="report-icon">📄</div>
        <div>
          <h3>Relatório de Chamados</h3>
          <p>
            Gera um PDF com a listagem de chamados, status, prioridades e métricas do período
            atual.
          </p>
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
    </div>
  )
}
