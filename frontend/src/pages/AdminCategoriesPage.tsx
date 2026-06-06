import { type FormEvent, useEffect, useMemo, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { api } from '../api/client'
import { ConfirmDeactivateCategoryModal } from '../components/ConfirmDeactivateCategoryModal/ConfirmDeactivateCategoryModal'
import { PencilIcon, TrashIcon, XIcon } from '../components/icons/Icons'
import type {
  CreateTicketCategoryPayload,
  TicketCategoryAdminItem,
  TicketPriority,
  UpdateTicketCategoryPayload,
} from '../types'
import { useAuth } from '../context/AuthContext'
import { ticketPriorityLabels } from '../utils/labels'

const emptyForm: CreateTicketCategoryPayload = {
  name: '',
  defaultPriority: 'Medium',
  parentId: null,
  sortOrder: 1,
}

export function AdminCategoriesPage() {
  const { canCategorySettings } = useAuth()
  const [items, setItems] = useState<TicketCategoryAdminItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [deactivateTarget, setDeactivateTarget] = useState<TicketCategoryAdminItem | null>(null)
  const [deactivateError, setDeactivateError] = useState('')
  const [deleting, setDeleting] = useState(false)

  const roots = useMemo(() => items.filter((x) => !x.parentId && x.isActive), [items])
  const sorted = useMemo(
    () =>
      [...items].sort((a, b) => {
        if (!!a.parentId !== !!b.parentId) return a.parentId ? 1 : -1
        if ((a.parentName ?? '') !== (b.parentName ?? '')) {
          return (a.parentName ?? '').localeCompare(b.parentName ?? '')
        }
        if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder
        return a.name.localeCompare(b.name)
      }),
    [items],
  )

  const load = async () => {
    try {
      setError('')
      const data = await api.ticketCategories.listAllSettings()
      setItems(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar categorias')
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

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError('')
    try {
      if (editingId) {
        const body: UpdateTicketCategoryPayload = {
          ...form,
          parentId: form.parentId || null,
          isActive: true,
        }
        const updated = await api.ticketCategories.update(editingId, body)
        setItems((prev) => prev.map((item) => (item.id === editingId ? updated : item)))
      } else {
        const created = await api.ticketCategories.create({
          ...form,
          parentId: form.parentId || null,
        })
        setItems((prev) => [...prev, created])
      }
      resetForm()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar categoria')
    } finally {
      setSaving(false)
    }
  }

  const startEdit = (item: TicketCategoryAdminItem) => {
    setEditingId(item.id)
    setForm({
      name: item.name,
      defaultPriority: item.defaultPriority,
      parentId: item.parentId ?? null,
      sortOrder: item.sortOrder,
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const openDeactivateModal = (item: TicketCategoryAdminItem) => {
    setDeactivateTarget(item)
    setDeactivateError('')
  }

  const closeDeactivateModal = () => {
    setDeactivateTarget(null)
    setDeactivateError('')
  }

  const confirmDeactivate = async () => {
    if (!deactivateTarget) return
    setDeleting(true)
    setDeactivateError('')
    try {
      await api.ticketCategories.remove(deactivateTarget.id)
      setItems((prev) =>
        prev.map((row) =>
          row.id === deactivateTarget.id || row.parentId === deactivateTarget.id
            ? { ...row, isActive: false }
            : row,
        ),
      )
      closeDeactivateModal()
    } catch (err) {
      setDeactivateError(err instanceof Error ? err.message : 'Erro ao desativar categoria')
    } finally {
      setDeleting(false)
    }
  }

  const hasActiveChildren = (item: TicketCategoryAdminItem) =>
    items.some((row) => row.parentId === item.id && row.isActive)

  if (!canCategorySettings) {
    return <Navigate to="/" replace />
  }

  if (loading) {
    return (
      <div className="page-loading">
        <div className="spinner" />
        <p>Carregando categorias...</p>
      </div>
    )
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h2>Categorias</h2>
          <p className="page-subtitle">Configuração de categorias e subcategorias</p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <form className="form-card" onSubmit={onSubmit}>
        <h3>{editingId ? 'Editar categoria' : 'Nova categoria'}</h3>
        <div className="form-grid">
          <label>
            Nome
            <input
              value={form.name}
              onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
              required
            />
          </label>
          <label>
            Categoria pai
            <select
              value={form.parentId ?? ''}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, parentId: e.target.value || null }))
              }
            >
              <option value="">Nenhuma (categoria raiz)</option>
              {roots.map((root) => (
                <option key={root.id} value={root.id}>
                  {root.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Prioridade padrão
            <select
              value={form.defaultPriority}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, defaultPriority: e.target.value as TicketPriority }))
              }
            >
              {Object.entries(ticketPriorityLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label>
            Ordem
            <input
              type="number"
              min={1}
              value={form.sortOrder}
              onChange={(e) => setForm((prev) => ({ ...prev, sortOrder: Number(e.target.value) }))}
            />
          </label>
        </div>
        <div className="action-row">
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Salvando...' : editingId ? 'Salvar categoria' : 'Criar categoria'}
          </button>
          {editingId && (
            <button type="button" className="btn btn-secondary" onClick={resetForm}>
              <XIcon size={16} />
              Cancelar edição
            </button>
          )}
        </div>
      </form>

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Nome</th>
              <th>Tipo</th>
              <th>Categoria pai</th>
              <th>Prioridade padrão</th>
              <th>Ordem</th>
              <th>Status</th>
              <th>Ações</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((item) => (
              <tr key={item.id} className={!item.isActive ? 'row-muted' : undefined}>
                <td>{item.name}</td>
                <td>{item.parentId ? 'Subcategoria' : 'Raiz'}</td>
                <td>{item.parentName ?? '-'}</td>
                <td>{ticketPriorityLabels[item.defaultPriority]}</td>
                <td>{item.sortOrder}</td>
                <td>
                  {item.isActive ? (
                    <span className="badge badge-success">Ativa</span>
                  ) : (
                    <span className="badge badge-danger">Inativa</span>
                  )}
                </td>
                <td>
                  <div className="icon-action-group">
                    <button
                      type="button"
                      className="icon-action-btn"
                      onClick={() => startEdit(item)}
                      disabled={!item.isActive}
                      aria-label={`Editar ${item.name}`}
                      title="Editar"
                    >
                      <PencilIcon size={16} />
                    </button>
                    {item.isActive && (
                      <button
                        type="button"
                        className="icon-action-btn icon-action-btn--danger"
                        onClick={() => openDeactivateModal(item)}
                        aria-label={`Desativar ${item.name}`}
                        title="Desativar"
                      >
                        <TrashIcon size={16} />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ConfirmDeactivateCategoryModal
        open={deactivateTarget !== null}
        categoryName={deactivateTarget?.name ?? ''}
        hasChildren={deactivateTarget ? hasActiveChildren(deactivateTarget) : false}
        loading={deleting}
        error={deactivateError}
        onConfirm={() => void confirmDeactivate()}
        onCancel={closeDeactivateModal}
      />
    </div>
  )
}
