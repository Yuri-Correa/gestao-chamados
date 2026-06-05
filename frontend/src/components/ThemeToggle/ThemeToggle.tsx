import { useTheme } from '../../context/ThemeContext'
import { MoonIcon, SunIcon } from '../icons/Icons'
import styles from './ThemeToggle.module.css'

type ThemeToggleProps = {
  variant?: 'toolbar' | 'auth'
}

export function ThemeToggle({ variant = 'toolbar' }: ThemeToggleProps) {
  const { theme, toggleTheme } = useTheme()
  const isDark = theme === 'dark'

  return (
    <button
      type="button"
      className={`${styles.toggle} ${variant === 'auth' ? styles.auth : styles.toolbar}`}
      onClick={toggleTheme}
      aria-label={isDark ? 'Ativar tema claro' : 'Ativar tema escuro'}
      aria-pressed={isDark}
      title={isDark ? 'Tema claro' : 'Tema escuro'}
    >
      <span className={styles.icon}>
        {isDark ? <SunIcon size={18} /> : <MoonIcon size={18} />}
      </span>
    </button>
  )
}
