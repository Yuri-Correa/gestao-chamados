import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { demoAccountGroups, demoPassword } from '../config/demoAccounts'
import { ThemeToggle } from '../components/ThemeToggle/ThemeToggle'
import { ChevronDownIcon, PlusCircleIcon } from '../components/icons/Icons'
import styles from './LoginPage.module.css'

export function LoginPage() {
  const { login, isAuthenticated, isLoading } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [demoOpen, setDemoOpen] = useState(false)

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
    setDemoOpen(false)
  }

  return (
    <div className={styles.page}>
      <div className={styles.authActions}>
        <Link
          to="/abrir-chamado"
          className={styles.authPortalBtn}
          title="Abrir chamado pelo portal público"
        >
          <PlusCircleIcon size={18} />
          <span className={styles.authPortalLabel}>Abrir chamado</span>
        </Link>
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
          <button
            type="button"
            className={styles.demoToggle}
            aria-expanded={demoOpen}
            aria-controls="demo-accounts-panel"
            onClick={() => setDemoOpen((open) => !open)}
          >
            <span>Contas de demonstração</span>
            <ChevronDownIcon
              size={16}
              className={demoOpen ? styles.demoChevronOpen : styles.demoChevron}
            />
          </button>
          <p className={styles.demoHint}>
            Senha padrão: <code>{demoPassword}</code>
          </p>

          {demoOpen && (
            <div id="demo-accounts-panel" className={styles.demoPanel}>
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
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
