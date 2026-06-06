import { type FormEvent, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api } from '../api/client'
import { LockIcon } from '../components/icons/Icons'
import { ThemeToggle } from '../components/ThemeToggle/ThemeToggle'
import styles from './LoginPage.module.css'

export function ResetPasswordPage() {
  const [params] = useSearchParams()
  const token = params.get('token') ?? ''
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    try {
      await api.auth.resetPassword(token, password)
      setMessage('Senha alterada! Faça login.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao redefinir senha')
    }
  }

  return (
    <div className={styles.page}>
      <div className={styles.themeFab}>
        <ThemeToggle variant="auth" />
      </div>
      <form className={styles.card} onSubmit={handleSubmit}>
        <h1>Nova senha</h1>
        {!token && <div className="alert alert-error">Token ausente na URL.</div>}
        {message && <div className="alert alert-success">{message}</div>}
        {error && <div className="alert alert-error">{error}</div>}
        <label>
          Nova senha
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} />
        </label>
        <button type="submit" className="btn btn-primary" disabled={!token}>
          <LockIcon size={16} />
          Definir senha
        </button>
        <Link to="/login" className={styles.back}>
          Ir para login
        </Link>
      </form>
    </div>
  )
}
