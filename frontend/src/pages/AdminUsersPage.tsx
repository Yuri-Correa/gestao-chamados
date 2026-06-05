import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { api } from '../api/client'
import { useAuth } from '../context/AuthContext'
import type { AdminUser } from '../types'
import { formatDate, roleLabels, scenarioLabels } from '../utils/labels'

export function AdminUsersPage() {
  const { canAdminUsers } = useAuth()
  const [users, setUsers] = useState<AdminUser[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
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
    void load()
  }, [])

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
            {users.length === 0 ? (
              <tr>
                <td colSpan={7} className="empty-cell">
                  Nenhum usuário encontrado
                </td>
              </tr>
            ) : (
              users.map((user) => (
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
                    {!user.isDeleted && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={async () => {
                          if (!confirm(`Excluir ${user.name}? (soft delete demo)`)) return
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
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
