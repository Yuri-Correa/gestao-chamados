import { useEffect, useRef, useState } from 'react'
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
import {
  BellIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  ChevronUpIcon,
  LogOutIcon,
  MenuIcon,
  XIcon,
} from '../icons/Icons'
import { ThemeToggle } from '../ThemeToggle/ThemeToggle'
import styles from './Layout.module.css'

const featureLabels: { key: keyof FeatureFlags; label: string }[] = [
  { key: 'roleDashboards', label: 'Painéis por perfil' },
  { key: 'notifications', label: 'Notificações' },
  { key: 'reports', label: 'Relatórios' },
  { key: 'attachments', label: 'Anexos' },
  { key: 'slaConfig', label: 'Configuração SLA' },
  { key: 'slaOverdueBadges', label: 'Badges SLA' },
  { key: 'lgpdPages', label: 'LGPD' },
  { key: 'emailFeatures', label: 'E-mail' },
]

function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia(query).matches : false,
  )

  useEffect(() => {
    const media = window.matchMedia(query)
    const onChange = () => setMatches(media.matches)
    onChange()
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [query])

  return matches
}

export function Layout() {
  const {
    user,
    flags,
    login,
    logout,
    canAdminUsers,
    canCategorySettings,
    canNotifications,
    canReports,
    canSlaSettings,
    canLgpd,
  } = useAuth()
  const navigate = useNavigate()
  const isMobile = useMediaQuery('(max-width: 1023px)')

  const [profileOpen, setProfileOpen] = useState(false)
  const [featuresOpen, setFeaturesOpen] = useState(false)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [switchingScenario, setSwitchingScenario] = useState<DemoScenario | null>(null)
  const [switchError, setSwitchError] = useState('')
  const profileCloseRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (isMobile && profileOpen) {
      profileCloseRef.current?.focus()
    }
  }, [isMobile, profileOpen])

  useEffect(() => {
    if (!isMobile) {
      setMobileNavOpen(false)
    }
  }, [isMobile])

  useEffect(() => {
    document.body.style.overflow =
      isMobile && (profileOpen || mobileNavOpen) ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [isMobile, profileOpen, mobileNavOpen])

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

  const closeTopOverlay = () => {
    if (profileOpen) {
      setProfileOpen(false)
      return
    }
    setMobileNavOpen(false)
  }

  const initial = user?.name.charAt(0).toUpperCase() ?? '?'
  const showScenarioSwitcher = user ? isDemoEmail(user.email) : false

  const profileBody = user && (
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
            <span className={styles.scenarioBadge}>{scenarioLabels[user.demoScenario]}</span>
          </dd>
        </div>
      </dl>

      {showScenarioSwitcher && (
        <div className={styles.profileVersions}>
          <span className={styles.profileSectionLabel}>Versão demo</span>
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
                {switchingScenario === scenario ? '...' : scenarioLabels[scenario]}
              </button>
            ))}
          </div>
          {switchError && <p className={styles.profileSwitchError}>{switchError}</p>}
        </div>
      )}

      <div className={styles.profileAccordion}>
        <button
          type="button"
          className={styles.profileAccordionToggle}
          aria-expanded={featuresOpen}
          onClick={() => setFeaturesOpen((open) => !open)}
        >
          Recursos desta versão
          <span className={styles.profileAccordionIcon} aria-hidden>
            {featuresOpen ? <ChevronDownIcon size={14} /> : <ChevronRightIcon size={14} />}
          </span>
        </button>
        {featuresOpen && (
          <ul className={styles.profileFeaturesList}>
            {featureLabels.map(({ key, label }) => (
              <li key={key} className={flags[key] ? styles.featureOn : styles.featureOff}>
                <span className={styles.featureDot} aria-hidden />
                {label}
              </li>
            ))}
          </ul>
        )}
      </div>

      <button type="button" className={styles.profileLogout} onClick={handleLogout}>
        <LogOutIcon size={16} />
        Sair da conta
      </button>
    </div>
  )

  return (
    <div className={styles.shell}>
      {(mobileNavOpen || (isMobile && profileOpen)) && (
        <button
          type="button"
          className={styles.backdrop}
          aria-label={profileOpen ? 'Fechar perfil' : 'Fechar menu'}
          onClick={closeTopOverlay}
        />
      )}

      <aside
        className={`${styles.sidebar} ${mobileNavOpen ? styles.sidebarOpen : ''}`}
        aria-hidden={isMobile && !mobileNavOpen ? true : undefined}
      >
        <NavLink to="/" className={styles.brandLink} onClick={() => setMobileNavOpen(false)}>
          <div className={styles.brand}>
            <span className={styles.brandIcon}>GC</span>
            <div>
              <strong>Gestão Chamados</strong>
              <small>Sistema corporativo</small>
            </div>
          </div>
        </NavLink>

        <nav className={styles.nav} aria-label="Principal">
          <NavLink
            to="/"
            end
            className={({ isActive }) => (isActive ? styles.active : undefined)}
            onClick={() => setMobileNavOpen(false)}
          >
            Painel
          </NavLink>
          <NavLink
            to="/tickets"
            className={({ isActive }) => (isActive ? styles.active : undefined)}
            onClick={() => setMobileNavOpen(false)}
          >
            Chamados
          </NavLink>
          {canNotifications && (
            <NavLink
              to="/notifications"
              className={({ isActive }) => (isActive ? styles.active : undefined)}
              onClick={() => setMobileNavOpen(false)}
            >
              Notificações
            </NavLink>
          )}
          {canReports && (
            <NavLink
              to="/reports"
              className={({ isActive }) => (isActive ? styles.active : undefined)}
              onClick={() => setMobileNavOpen(false)}
            >
              Relatórios
            </NavLink>
          )}
          {canAdminUsers && (
            <NavLink
              to="/admin/users"
              className={({ isActive }) => (isActive ? styles.active : undefined)}
              onClick={() => setMobileNavOpen(false)}
            >
              Usuários
            </NavLink>
          )}
          {canSlaSettings && (
            <NavLink
              to="/settings/sla"
              className={({ isActive }) => (isActive ? styles.active : undefined)}
              onClick={() => setMobileNavOpen(false)}
            >
              Configuração SLA
            </NavLink>
          )}
          {canCategorySettings && (
            <NavLink
              to="/settings/categories"
              className={({ isActive }) => (isActive ? styles.active : undefined)}
              onClick={() => setMobileNavOpen(false)}
            >
              Categorias
            </NavLink>
          )}
          {canLgpd && (
            <NavLink
              to="/lgpd"
              className={({ isActive }) => (isActive ? styles.active : undefined)}
              onClick={() => setMobileNavOpen(false)}
            >
              LGPD
            </NavLink>
          )}
        </nav>

        {!isMobile && (
          <div className={`${styles.profilePanel} ${profileOpen ? styles.profilePanelOpen : ''}`}>
            <button
              type="button"
              className={styles.profileToggle}
              onClick={() => setProfileOpen((open) => !open)}
              aria-expanded={profileOpen}
              aria-controls="sidebar-profile-body"
              aria-label={`Perfil de ${user?.name ?? 'usuário'}`}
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
                {profileOpen ? <ChevronDownIcon size={14} /> : <ChevronUpIcon size={14} />}
              </span>
            </button>
            {profileOpen && profileBody}
          </div>
        )}
      </aside>

      <div className={styles.main}>
        <header className={styles.topbar}>
          <div className={styles.topbarStart}>
            {isMobile && (
              <button
                type="button"
                className={styles.menuBtn}
                aria-label="Abrir menu"
                aria-expanded={mobileNavOpen}
                onClick={() => setMobileNavOpen((open) => !open)}
              >
                <MenuIcon size={20} />
              </button>
            )}
            <h1 className={styles.pageTitle}>Gestão de Chamados</h1>
          </div>
          <div className={styles.topbarActions}>
            <ThemeToggle />
            {canNotifications && (
              <NavLink
                to="/notifications"
                className={styles.iconBtn}
                title="Notificações"
                aria-label="Notificações"
              >
                <BellIcon size={18} />
              </NavLink>
            )}
            {isMobile && (
              <button
                type="button"
                className={styles.profileMobileBtn}
                aria-label="Abrir perfil"
                aria-expanded={profileOpen}
                onClick={() => setProfileOpen((open) => !open)}
              >
                <span className={styles.avatar}>{initial}</span>
              </button>
            )}
          </div>
        </header>

        <main className={styles.content}>
          <Outlet />
        </main>
      </div>

      {isMobile && profileOpen && (
        <div
          className={styles.profileSheet}
          role="dialog"
          aria-modal="true"
          aria-label="Perfil do usuário"
        >
          <div className={styles.profileSheetHandle} aria-hidden />
          <button
            ref={profileCloseRef}
            type="button"
            className={styles.profileSheetClose}
            aria-label="Fechar perfil"
            onClick={() => setProfileOpen(false)}
          >
            <XIcon size={18} />
          </button>
          <div className={styles.profileSheetHeader}>
            <span className={styles.avatar}>{initial}</span>
            <div>
              <strong>{user?.name}</strong>
              <small>
                {user ? `${roleLabels[user.role]} · ${scenarioLabels[user.demoScenario]}` : ''}
              </small>
            </div>
          </div>
          {profileBody}
        </div>
      )}
    </div>
  )
}
