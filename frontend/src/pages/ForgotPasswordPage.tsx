import { type FormEvent, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api/client'
import { EnvelopeIcon } from '../components/icons/Icons'
import { ThemeToggle } from '../components/ThemeToggle/ThemeToggle'
import styles from './LoginPage.module.css'

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setMessage('')
    try {
      await api.auth.forgotPassword(email)
      setMessage('Se o e-mail existir, enviamos instruções. No demo, confira o log da API.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao solicitar reset')
    }
  }

  return (
    <div className={styles.page}>
      <div className={styles.themeFab}>
        <ThemeToggle variant="auth" />
      </div>
      <form className={styles.card} onSubmit={handleSubmit}>
        <h1>Recuperar senha</h1>
        <p className={styles.subtitle}>Informe seu e-mail cadastrado</p>
        {message && <div className="alert alert-success">{message}</div>}
        {error && <div className="alert alert-error">{error}</div>}
        <label>
          E-mail
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <button type="submit" className="btn btn-primary">
          <EnvelopeIcon size={16} />
          Enviar instruções
        </button>
        <Link to="/login" className={styles.back}>
          Voltar ao login
        </Link>
      </form>
    </div>
  )
}
