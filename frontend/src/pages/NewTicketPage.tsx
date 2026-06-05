import { type FormEvent, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api/client'
import type { TicketCategory, TicketPriority } from '../types'

export function NewTicketPage() {
  const navigate = useNavigate()
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState<TicketCategory>('General')
  const [priority, setPriority] = useState<TicketPriority>('Medium')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const ticket = await api.tickets.create({ title, description, category, priority })
      navigate(`/tickets/${ticket.id}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao criar chamado')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="page">
      <div className="page-header">
        <h2>Novo chamado</h2>
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      <form className="form-card" onSubmit={handleSubmit}>
        <label>
          Título
          <input value={title} onChange={(e) => setTitle(e.target.value)} required />
        </label>
        <label>
          Descrição
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={4} required />
        </label>
        <label>
          Categoria
          <select value={category} onChange={(e) => setCategory(e.target.value as TicketCategory)}>
            <option value="Access">Acesso</option>
            <option value="System">Sistema</option>
            <option value="Infrastructure">Infraestrutura</option>
            <option value="General">Geral</option>
          </select>
        </label>
        <label>
          Prioridade
          <select value={priority} onChange={(e) => setPriority(e.target.value as TicketPriority)}>
            <option value="Low">Baixa</option>
            <option value="Medium">Média</option>
            <option value="High">Alta</option>
            <option value="Critical">Crítica</option>
          </select>
        </label>
        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading ? 'Salvando...' : 'Abrir chamado'}
        </button>
      </form>
    </div>
  )
}
