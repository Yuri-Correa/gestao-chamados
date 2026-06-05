import { useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { demoAccountGroups, demoPassword } from '../config/demoAccounts'
import { ThemeToggle } from '../components/ThemeToggle/ThemeToggle'
import styles from './LoginPage.module.css'

export function LoginPage() {
  const { login, isAuthenticated, isLoading } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (!isLoading && isAuthenticated) {
    return <Navigate to="/" replace />
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await login(email, password)
      navigate('/')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha ao entrar')
    } finally {
      setSubmitting(false)
    }
  }

  const fillDemo = (demoEmail: string) => {
    setEmail(demoEmail)
    setPassword(demoPassword)
    setError('')
  }

  return (
    <div className={styles.page}>
      <div className={styles.themeFab}>
        <ThemeToggle variant="auth" />
      </div>
      <div className={styles.card}>
        <header className={styles.header}>
          <div className={styles.logo}>GC</div>
          <h1>Gestão de Chamados</h1>
          <p>Acesse sua conta corporativa</p>
        </header>

        <form className={styles.form} onSubmit={handleSubmit}>
          {error && <div className={styles.error}>{error}</div>}

          <label>
            E-mail
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="seu.email@empresa.com"
              required
              autoComplete="username"
            />
          </label>

          <label>
            Senha
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              autoComplete="current-password"
            />
          </label>

          <button type="submit" disabled={submitting}>
            {submitting ? 'Entrando...' : 'Entrar'}
          </button>
          <p className={styles.forgot}>
            <a href="/forgot-password">Esqueci minha senha</a>
          </p>
        </form>

        <section className={styles.demoSection}>
          <h2>Contas de demonstração</h2>
          <p className={styles.demoHint}>
            Senha padrão: <code>{demoPassword}</code>
          </p>

          {demoAccountGroups.map((group) => (
            <div key={group.scenario} className={styles.demoGroup}>
              <h3>{group.label}</h3>
              <ul>
                {group.accounts.map((account) => (
                  <li key={account.email}>
                    <button type="button" onClick={() => fillDemo(account.email)}>
                      <span className={styles.accountLabel}>{account.label}</span>
                      <span className={styles.accountEmail}>{account.email}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      </div>
    </div>
  )
}
