import { type FormEvent } from 'react'
import styles from './ConfirmDeactivateCategoryModal.module.css'

type ConfirmDeactivateCategoryModalProps = {
  open: boolean
  categoryName: string
  hasChildren: boolean
  loading: boolean
  error?: string
  onConfirm: () => void
  onCancel: () => void
}

export function ConfirmDeactivateCategoryModal({
  open,
  categoryName,
  hasChildren,
  loading,
  error,
  onConfirm,
  onCancel,
}: ConfirmDeactivateCategoryModalProps) {
  if (!open) return null

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    onConfirm()
  }

  return (
    <div className={styles.backdrop} onClick={onCancel} role="presentation">
      <div
        className={styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-deactivate-title"
        aria-describedby="confirm-deactivate-desc"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 id="confirm-deactivate-title">Confirmar desativação</h3>
        <p id="confirm-deactivate-desc" className={styles.message}>
          Você está prestes a desativar <strong>{categoryName}</strong>.
          {hasChildren && (
            <>
              {' '}
              As subcategorias ativas vinculadas a esta categoria também serão desativadas.
            </>
          )}
        </p>

        {error && (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className={styles.actions}>
            <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={loading}>
              Cancelar
            </button>
            <button type="submit" className={`btn btn-primary ${styles.dangerBtn}`} disabled={loading}>
              {loading ? 'Desativando...' : 'Desativar categoria'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
