import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  demoPassword,
  demoScenarios,
  getDemoEmail,
  isDemoEmail,
} from '../../config/demoAccounts'
import { useAuth } from '../../context/AuthContext'
import type { DemoScenario } from '../../types'
import type { FeatureFlags } from '../../features/featureGates'
import { roleLabels, scenarioLabels } from '../../utils/labels'
import styles from './Layout.module.css'

const featureLabels: { key: keyof FeatureFlags; label: string }[] = [
  { key: 'roleDashboards', label: 'Painéis por perfil' },
  { key: 'notifications', label: 'Notificações' },
  { key: 'pdfExport', label: 'Relatórios' },
  { key: 'attachments', label: 'Anexos' },
  { key: 'slaConfig', label: 'Configuração SLA' },
  { key: 'slaOverdueBadges', label: 'Badges SLA' },
  { key: 'lgpdPages', label: 'LGPD' },
  { key: 'emailFeatures', label: 'E-mail' },
]

export function Layout() {
  const {
    user,
    flags,
    login,
    logout,
    canAdminUsers,
    canNotifications,
    canReports,
    canSlaSettings,
    canLgpd,
  } = useAuth()
  const navigate = useNavigate()
  const [profileOpen, setProfileOpen] = useState(false)
  const [switchingScenario, setSwitchingScenario] = useState<DemoScenario | null>(null)
  const [switchError, setSwitchError] = useState('')

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const handleSwitchScenario = async (scenario: DemoScenario) => {
    if (!user || user.demoScenario === scenario) return
    setSwitchError('')
    setSwitchingScenario(scenario)
    try {
      await login(getDemoEmail(user.role, scenario), demoPassword)
    } catch {
      setSwitchError('Não foi possível trocar de versão. Tente novamente.')
    } finally {
      setSwitchingScenario(null)
    }
  }

  const initial = user?.name.charAt(0).toUpperCase() ?? '?'
  const showScenarioSwitcher = user ? isDemoEmail(user.email) : false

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

        <div
          className={`${styles.profilePanel} ${profileOpen ? styles.profilePanelOpen : ''}`}
        >
          <button
            type="button"
            className={styles.profileToggle}
            onClick={() => setProfileOpen((open) => !open)}
            aria-expanded={profileOpen}
            aria-controls="sidebar-profile-body"
            title={profileOpen ? 'Recolher perfil' : 'Expandir perfil'}
          >
            <span className={styles.avatar}>{initial}</span>
            <span className={styles.profileToggleText}>
              <strong>{user?.name ?? 'Perfil'}</strong>
              {!profileOpen && user && (
                <small>
                  {roleLabels[user.role]} · {scenarioLabels[user.demoScenario]}
                </small>
              )}
            </span>
            <span className={styles.profileChevron} aria-hidden>
              {profileOpen ? '▾' : '▴'}
            </span>
          </button>

          {profileOpen && user && (
            <div id="sidebar-profile-body" className={styles.profileBody}>
              <dl className={styles.profileMeta}>
                <div>
                  <dt>E-mail</dt>
                  <dd>{user.email}</dd>
                </div>
                <div>
                  <dt>Papel</dt>
                  <dd>{roleLabels[user.role]}</dd>
                </div>
                <div>
                  <dt>Cenário demo</dt>
                  <dd>
                    <span className={styles.scenarioBadge}>
                      {scenarioLabels[user.demoScenario]}
                    </span>
                  </dd>
                </div>
              </dl>

              <div className={styles.profileFeatures}>
                <span className={styles.profileFeaturesTitle}>Recursos desta versão</span>
                <ul>
                  {featureLabels.map(({ key, label }) => (
                    <li key={key} className={flags[key] ? styles.featureOn : styles.featureOff}>
                      <span className={styles.featureDot} aria-hidden />
                      {label}
                    </li>
                  ))}
                </ul>
              </div>

              {showScenarioSwitcher && user && (
                <div className={styles.profileVersions}>
                  <span className={styles.profileFeaturesTitle}>Versão demo</span>
                  <p className={styles.profileVersionsHint}>
                    Troque entre Essencial, Recomendado e Completo mantendo o papel{' '}
                    <strong>{roleLabels[user.role]}</strong>.
                  </p>
                  <div className={styles.versionButtons}>
                    {demoScenarios.map((scenario) => (
                      <button
                        key={scenario}
                        type="button"
                        className={`${styles.versionBtn} ${
                          user.demoScenario === scenario ? styles.versionBtnActive : ''
                        }`}
                        disabled={switchingScenario !== null}
                        onClick={() => void handleSwitchScenario(scenario)}
                      >
                        {switchingScenario === scenario
                          ? '...'
                          : scenarioLabels[scenario]}
                      </button>
                    ))}
                  </div>
                  {switchError && <p className={styles.profileSwitchError}>{switchError}</p>}
                </div>
              )}

              <button type="button" className={styles.profileLogout} onClick={handleLogout}>
                Sair da conta
              </button>
            </div>
          )}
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
          </div>
        </header>
        <main className={styles.content}>
          <Outlet />
        </main>
      </div>
    </div>
  )
}
