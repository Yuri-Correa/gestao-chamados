import { type ChangeEvent, type FormEvent, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api/client'
import { FeatureGate } from '../components/FeatureGate'
import { PaperclipIcon, PlusCircleIcon, XIcon } from '../components/icons/Icons'
import type { TicketCategoryTreeItem, TicketPriority } from '../types'
import { getCategorySelection, getLeafCategoryId } from '../utils/ticketCategories'
import { formatFileSize, ticketPriorityLabels } from '../utils/labels'

const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024
const ACCEPTED_EXTENSIONS = ['.pdf', '.png', '.jpg', '.jpeg']

function isAcceptedFile(file: File): boolean {
  const lowerName = file.name.toLowerCase()
  return ACCEPTED_EXTENSIONS.some((ext) => lowerName.endsWith(ext))
}

export function NewTicketPage() {
  const navigate = useNavigate()
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [categories, setCategories] = useState<TicketCategoryTreeItem[]>([])
  const [parentId, setParentId] = useState('')
  const [childId, setChildId] = useState('')
  const [priority, setPriority] = useState<TicketPriority>('Medium')
  const [pendingFiles, setPendingFiles] = useState<File[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [uploadingAttachments, setUploadingAttachments] = useState(false)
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

  const handleFileSelect = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    if (!isAcceptedFile(file)) {
      setError('Tipo de arquivo inválido. Use PDF, PNG ou JPG.')
      return
    }
    if (file.size > MAX_ATTACHMENT_BYTES) {
      setError('Arquivo excede 10 MB.')
      return
    }

    setError('')
    setPendingFiles((prev) => [...prev, file])
  }

  const removePendingFile = (index: number) => {
    setPendingFiles((prev) => prev.filter((_, i) => i !== index))
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!parentId) {
      setError('Selecione uma categoria.')
      return
    }
    setLoading(true)
    setUploadingAttachments(false)
    setError('')
    try {
      const ticket = await api.tickets.create({
        title,
        description,
        categoryItemId: getLeafCategoryId(parentId, childId),
        priority,
      })

      if (pendingFiles.length > 0) {
        setUploadingAttachments(true)
        for (const file of pendingFiles) {
          try {
            await api.tickets.uploadAttachment(ticket.id, file)
          } catch (err) {
            setError(err instanceof Error ? err.message : 'Erro ao enviar anexo')
          }
        }
      }

      navigate(`/tickets/${ticket.id}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao criar chamado')
    } finally {
      setLoading(false)
      setUploadingAttachments(false)
    }
  }

  const submitLabel = loading
    ? uploadingAttachments
      ? 'Enviando anexos...'
      : 'Salvando...'
    : 'Abrir chamado'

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
          Prioridade
          <select value={priority} onChange={(e) => setPriority(e.target.value as TicketPriority)}>
            {Object.entries(ticketPriorityLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <FeatureGate feature="attachments">
          <div>
            <h3>Anexos (opcional)</h3>
            <label className="file-upload">
              <span className="btn btn-secondary btn-sm" title="PDF, PNG ou JPG — máx. 10 MB">
                <PaperclipIcon size={16} />
                Anexar arquivo
              </span>
              <input
                type="file"
                accept=".pdf,.png,.jpg,.jpeg"
                hidden
                disabled={loading}
                onChange={handleFileSelect}
              />
            </label>
            {pendingFiles.length > 0 && (
              <ul className="attachment-list">
                {pendingFiles.map((file, index) => (
                  <li key={`${file.name}-${index}`}>
                    <span className="file-icon" aria-hidden>
                      📎
                    </span>
                    <div>
                      <strong>{file.name}</strong>
                      <small>{formatFileSize(file.size)}</small>
                    </div>
                    <button
                      type="button"
                      className="icon-action-btn"
                      aria-label={`Remover ${file.name}`}
                      disabled={loading}
                      onClick={() => removePendingFile(index)}
                    >
                      <XIcon size={16} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </FeatureGate>
        <button type="submit" className="btn btn-primary" disabled={loading || loadingCategories}>
          <PlusCircleIcon size={16} />
          {submitLabel}
        </button>
      </form>
    </div>
  )
}
