import { type FormEvent, useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { api } from '../api/client'
import { useAuth } from '../context/AuthContext'
import type { AdminUser, DemoScenario, UserRole } from '../types'
import { formatDate, roleLabels, scenarioLabels } from '../utils/labels'

const emptyForm = {
  name: '',
  email: '',
  password: '',
  role: 'Requester' as UserRole,
  demoScenario: 'Complete' as DemoScenario,
  reactivate: false,
}

export function AdminUsersPage() {
  const { canAdminUsers } = useAuth()
  const [users, setUsers] = useState<AdminUser[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)

  const load = async () => {
    try {
      const data = await api.users.list()
      setUsers(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar usuários')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  const resetForm = () => {
    setEditingId(null)
    setForm(emptyForm)
  }

  const startEdit = (user: AdminUser) => {
    setEditingId(user.id)
    setForm({
      name: user.name,
      email: user.email,
      password: '',
      role: user.role,
      demoScenario: user.demoScenario,
      reactivate: false,
    })
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError('')
    try {
      if (editingId) {
        const updated = await api.users.update(editingId, {
          name: form.name,
          email: form.email,
          role: form.role,
          demoScenario: form.demoScenario,
          reactivate: form.reactivate,
        })
        setUsers((prev) => prev.map((u) => (u.id === editingId ? updated : u)))
      } else {
        const created = await api.users.create({
          name: form.name,
          email: form.email,
          password: form.password,
          role: form.role,
          demoScenario: form.demoScenario,
        })
        setUsers((prev) => [...prev, created].sort((a, b) => a.name.localeCompare(b.name)))
      }
      resetForm()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar usuário')
    } finally {
      setSaving(false)
    }
  }

  if (!canAdminUsers) {
    return <Navigate to="/" replace />
  }

  if (loading) {
    return (
      <div className="page-loading">
        <div className="spinner" />
        <p>Carregando usuários...</p>
      </div>
    )
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h2>Usuários</h2>
          <p className="page-subtitle">Gerenciamento de contas (somente administrador)</p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <form className="form-card" onSubmit={handleSubmit}>
        <h3>{editingId ? 'Editar usuário' : 'Novo usuário'}</h3>
        <div className="form-grid">
          <label>
            Nome
            <input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
          </label>
          <label>
            E-mail
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
            />
          </label>
          {!editingId && (
            <label>
              Senha
              <input
                type="password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                required
                minLength={6}
              />
            </label>
          )}
          <label>
            Perfil
            <select
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value as UserRole })}
            >
              <option value="Admin">Administrador</option>
              <option value="Attendant">Atendente</option>
              <option value="Requester">Solicitante</option>
            </select>
          </label>
          <label>
            Cenário demo
            <select
              value={form.demoScenario}
              onChange={(e) => setForm({ ...form, demoScenario: e.target.value as DemoScenario })}
            >
              <option value="Essential">Essencial</option>
              <option value="Recommended">Recomendado</option>
              <option value="Complete">Completo</option>
            </select>
          </label>
          {editingId && users.find((u) => u.id === editingId)?.isDeleted && (
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={form.reactivate}
                onChange={(e) => setForm({ ...form, reactivate: e.target.checked })}
              />
              Reativar conta
            </label>
          )}
        </div>
        <div className="action-row">
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Salvando...' : editingId ? 'Atualizar' : 'Criar usuário'}
          </button>
          {editingId && (
            <button type="button" className="btn btn-secondary" onClick={resetForm}>
              Cancelar
            </button>
          )}
        </div>
      </form>

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Nome</th>
              <th>E-mail</th>
              <th>Perfil</th>
              <th>Cenário demo</th>
              <th>Status</th>
              <th>Criado em</th>
              <th>Ações</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id} className={user.isDeleted ? 'row-muted' : undefined}>
                <td>{user.name}</td>
                <td>{user.email}</td>
                <td>
                  <span className="badge badge-neutral">{roleLabels[user.role]}</span>
                </td>
                <td>
                  <span className="badge badge-info">{scenarioLabels[user.demoScenario]}</span>
                </td>
                <td>
                  {user.isDeleted ? (
                    <span className="badge badge-danger">Excluído</span>
                  ) : (
                    <span className="badge badge-success">Ativo</span>
                  )}
                </td>
                <td>{formatDate(user.createdAt)}</td>
                <td>
                  <div className="action-row">
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => startEdit(user)}>
                      Editar
                    </button>
                    {!user.isDeleted && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={async () => {
                          if (!confirm(`Excluir ${user.name}?`)) return
                          try {
                            await api.users.softDelete(user.id)
                            setUsers((prev) =>
                              prev.map((u) => (u.id === user.id ? { ...u, isDeleted: true } : u)),
                            )
                          } catch (err) {
                            setError(err instanceof Error ? err.message : 'Erro ao excluir')
                          }
                        }}
                      >
                        Excluir
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
