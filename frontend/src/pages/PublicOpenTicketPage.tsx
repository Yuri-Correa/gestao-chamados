import { type FormEvent, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api/client'
import { PlusCircleIcon } from '../components/icons/Icons'
import { ThemeToggle } from '../components/ThemeToggle/ThemeToggle'
import type { TicketCategoryTreeItem, TicketPriority } from '../types'
import { ticketPriorityLabels } from '../utils/labels'
import { getCategorySelection, getLeafCategoryId } from '../utils/ticketCategories'
import styles from './LoginPage.module.css'

export function PublicOpenTicketPage() {
  const [contactName, setContactName] = useState('')
  const [contactEmail, setContactEmail] = useState('')
  const [contactPhone, setContactPhone] = useState('')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [categories, setCategories] = useState<TicketCategoryTreeItem[]>([])
  const [parentId, setParentId] = useState('')
  const [childId, setChildId] = useState('')
  const [priority, setPriority] = useState<TicketPriority>('Medium')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [loadingCategories, setLoadingCategories] = useState(true)

  useEffect(() => {
    const loadCategories = async () => {
      try {
        const tree = await api.ticketCategories.listActiveTree()
        setCategories(tree)
        const initial = getCategorySelection(tree)
        if (initial) {
          setParentId(initial.parentId)
          setChildId(initial.childId)
          setPriority(initial.suggestedPriority)
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erro ao carregar categorias')
      } finally {
        setLoadingCategories(false)
      }
    }

    void loadCategories()
  }, [])

  const selectedParent = useMemo(
    () => categories.find((parent) => parent.id === parentId) ?? null,
    [categories, parentId],
  )

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!parentId) {
      setError('Selecione uma categoria.')
      return
    }
    setLoading(true)
    setError('')
    try {
      const result = await api.tickets.createPublic({
        title,
        description,
        categoryItemId: getLeafCategoryId(parentId, childId),
        priority,
        contactName,
        contactEmail,
        contactPhone: contactPhone.trim() || undefined,
      })
      window.alert(
        `Chamado #${result.number} aberto com sucesso!\n\nGuarde este número para acompanhamento. Em produção, um e-mail de confirmação será enviado para ${contactEmail}.`,
      )
      setContactName('')
      setContactEmail('')
      setContactPhone('')
      setTitle('')
      setDescription('')
      if (selectedParent) {
        setChildId('')
        setPriority(selectedParent.defaultPriority)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao abrir chamado')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className={styles.page}>
      <div className={styles.themeFab}>
        <ThemeToggle variant="auth" />
      </div>
      <div className={`${styles.card} ${styles.cardWide}`}>
        <header className={styles.header}>
          <div className={styles.logo}>GC</div>
          <h1>Abrir chamado</h1>
          <p>Portal público — sem necessidade de login</p>
        </header>

        <form className={styles.form} onSubmit={handleSubmit}>
          {error && <div className={styles.error}>{error}</div>}

          <p className="public-form-section">Seus dados de contato</p>
          <label>
            Nome completo
            <input
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              required
              autoComplete="name"
            />
          </label>
          <label>
            E-mail
            <input
              type="email"
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              required
              autoComplete="email"
            />
          </label>
          <label>
            Telefone (opcional)
            <input
              type="tel"
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
              autoComplete="tel"
            />
          </label>

          <p className="public-form-section">Detalhes do chamado</p>
          <label>
            Título
            <input value={title} onChange={(e) => setTitle(e.target.value)} required />
          </label>
          <label>
            Descrição
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
              required
            />
          </label>
          <label>
            Categoria
            <select
              value={parentId}
              onChange={(e) => {
                const nextParent = categories.find((item) => item.id === e.target.value)
                setParentId(e.target.value)
                setChildId('')
                if (nextParent) setPriority(nextParent.defaultPriority)
              }}
              disabled={loadingCategories}
            >
              {categories.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>
          {selectedParent && selectedParent.children.length > 0 && (
            <label>
              Subcategoria
              <select
                value={childId}
                onChange={(e) => {
                  const nextChildId = e.target.value
                  setChildId(nextChildId)
                  const nextChild = selectedParent.children.find((child) => child.id === nextChildId)
                  setPriority(nextChild?.defaultPriority ?? selectedParent.defaultPriority)
                }}
              >
                <option value="">Sem subcategoria</option>
                {selectedParent.children.map((child) => (
                  <option key={child.id} value={child.id}>
                    {child.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label>
            Prioridade sugerida
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as TicketPriority)}
            >
              {Object.entries(ticketPriorityLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>

          <button
            type="submit"
            className="btn btn-primary public-submit"
            disabled={loading || loadingCategories}
          >
            <PlusCircleIcon size={16} />
            {loading ? 'Enviando...' : 'Abrir chamado'}
          </button>
        </form>

        <div className={styles.demoSection}>
          <p className={styles.demoHint}>
            Já possui conta? <Link to="/login">Entrar no sistema</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
