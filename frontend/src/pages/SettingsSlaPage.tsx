import { useEffect, useState, type FormEvent } from 'react'
import { Navigate } from 'react-router-dom'
import { api } from '../api/client'
import { useAuth } from '../context/AuthContext'
import type { SlaSetting, TicketPriority } from '../types'
import { ticketPriorityLabels } from '../utils/labels'

const priorities: TicketPriority[] = ['Low', 'Medium', 'High', 'Critical']

export function SettingsSlaPage() {
  const { canSlaSettings } = useAuth()
  const [settings, setSettings] = useState<SlaSetting[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    const load = async () => {
      try {
        const data = await api.settings.getSla()
        setSettings(data)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erro ao carregar configurações SLA')
      } finally {
        setLoading(false)
      }
    }
    void load()
  }, [])

  if (!canSlaSettings) {
    return <Navigate to="/" replace />
  }

  const updateSetting = (
    priority: TicketPriority,
    field: 'responseHours' | 'resolutionHours',
    value: number,
  ) => {
    setSettings((prev) =>
      prev.map((s) => (s.priority === priority ? { ...s, [field]: value } : s)),
    )
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError('')
    setSuccess('')
    try {
      const updated = await api.settings.updateSla(settings)
      setSettings(updated)
      setSuccess('Configurações SLA salvas com sucesso.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar configurações')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="page-loading">
        <div className="spinner" />
        <p>Carregando configurações...</p>
      </div>
    )
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h2>Configuração SLA</h2>
          <p className="page-subtitle">
            Defina prazos de resposta e resolução por prioridade (somente admin — Completo)
          </p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <form onSubmit={handleSubmit}>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Prioridade</th>
                <th>Resposta (horas)</th>
                <th>Resolução (horas)</th>
              </tr>
            </thead>
            <tbody>
              {priorities.map((priority) => {
                const setting = settings.find((s) => s.priority === priority) ?? {
                  priority,
                  responseHours: 8,
                  resolutionHours: 24,
                }
                return (
                  <tr key={priority}>
                    <td>
                      <span className={`badge priority-${priority.toLowerCase()}`}>
                        {ticketPriorityLabels[priority]}
                      </span>
                    </td>
                    <td>
                      <input
                        type="number"
                        min={1}
                        className="input-number"
                        value={setting.responseHours}
                        onChange={(e) =>
                          updateSetting(priority, 'responseHours', Number(e.target.value))
                        }
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        min={1}
                        className="input-number"
                        value={setting.resolutionHours}
                        onChange={(e) =>
                          updateSetting(priority, 'resolutionHours', Number(e.target.value))
                        }
                      />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Salvando...' : 'Salvar configurações'}
          </button>
        </div>
      </form>
    </div>
  )
}
