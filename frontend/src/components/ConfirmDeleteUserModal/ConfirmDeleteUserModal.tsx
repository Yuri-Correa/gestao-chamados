import { type FormEvent, useEffect, useId, useRef } from 'react'
import styles from './ConfirmDeleteUserModal.module.css'

type ConfirmDeleteUserModalProps = {
  open: boolean
  userName: string
  password: string
  error: string
  loading: boolean
  onPasswordChange: (value: string) => void
  onConfirm: () => void
  onCancel: () => void
}

export function ConfirmDeleteUserModal({
  open,
  userName,
  password,
  error,
  loading,
  onPasswordChange,
  onConfirm,
  onCancel,
}: ConfirmDeleteUserModalProps) {
  const titleId = useId()
  const descId = useId()
  const passwordRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (open) {
      passwordRef.current?.focus()
    }
  }, [open])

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
        aria-labelledby={titleId}
        aria-describedby={descId}
        onClick={(e) => e.stopPropagation()}
      >
        <h3 id={titleId}>Confirmar exclusão</h3>
        <p id={descId} className={styles.message}>
          Você está prestes a excluir <strong>{userName}</strong>. Digite sua senha para confirmar
          esta ação.
        </p>

        {error && (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <label className={styles.label}>
            Sua senha
            <input
              ref={passwordRef}
              type="password"
              value={password}
              onChange={(e) => onPasswordChange(e.target.value)}
              autoComplete="current-password"
              required
              disabled={loading}
            />
          </label>

          <div className={styles.actions}>
            <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={loading}>
              Cancelar
            </button>
            <button type="submit" className={`btn btn-primary ${styles.dangerBtn}`} disabled={loading}>
              {loading ? 'Excluindo...' : 'Excluir usuário'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
