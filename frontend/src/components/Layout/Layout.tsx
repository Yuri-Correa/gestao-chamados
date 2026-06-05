import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { scenarioLabels } from '../../utils/labels'
import styles from './Layout.module.css'

export function Layout() {
  const { user, logout, canAdminUsers, canNotifications, canReports, canSlaSettings, canLgpd } =
    useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <div className={styles.shell}>
      <aside className={styles.sidebar}>
        <div className={styles.brand}>
          <span className={styles.brandIcon}>GC</span>
          <div>
            <strong>Gestão Chamados</strong>
            <small>Sistema corporativo</small>
          </div>
        </div>

        <nav className={styles.nav}>
          <NavLink to="/" end className={({ isActive }) => (isActive ? styles.active : undefined)}>
            Painel
          </NavLink>
          <NavLink
            to="/tickets"
            className={({ isActive }) => (isActive ? styles.active : undefined)}
          >
            Chamados
          </NavLink>
          {canNotifications && (
            <NavLink
              to="/notifications"
              className={({ isActive }) => (isActive ? styles.active : undefined)}
            >
              Notificações
            </NavLink>
          )}
          {canReports && (
            <NavLink
              to="/reports"
              className={({ isActive }) => (isActive ? styles.active : undefined)}
            >
              Relatórios
            </NavLink>
          )}
          {canAdminUsers && (
            <NavLink
              to="/admin/users"
              className={({ isActive }) => (isActive ? styles.active : undefined)}
            >
              Usuários
            </NavLink>
          )}
          {canSlaSettings && (
            <NavLink
              to="/settings/sla"
              className={({ isActive }) => (isActive ? styles.active : undefined)}
            >
              Configuração SLA
            </NavLink>
          )}
          {canLgpd && (
            <NavLink
              to="/lgpd"
              className={({ isActive }) => (isActive ? styles.active : undefined)}
            >
              LGPD
            </NavLink>
          )}
        </nav>

        <div className={styles.userCard}>
          <div className={styles.avatar}>{user?.name.charAt(0).toUpperCase()}</div>
          <div className={styles.userInfo}>
            <strong>{user?.name}</strong>
            <span>{user?.email}</span>
            <span className={styles.scenarioBadge}>
              {user ? scenarioLabels[user.demoScenario] : ''}
            </span>
          </div>
        </div>
      </aside>

      <div className={styles.main}>
        <header className={styles.topbar}>
          <h1 className={styles.pageTitle}>Gestão de Chamados</h1>
          <div className={styles.topbarActions}>
            {canNotifications && (
              <NavLink to="/notifications" className={styles.iconBtn} title="Notificações">
                🔔
              </NavLink>
            )}
            <button type="button" className={styles.logoutBtn} onClick={handleLogout}>
              Sair
            </button>
          </div>
        </header>
        <main className={styles.content}>
          <Outlet />
        </main>
      </div>
    </div>
  )
}
