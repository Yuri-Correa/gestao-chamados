import type { DemoScenario, UserRole } from '../types'

export interface DemoAccount {
  email: string
  password: string
  role: UserRole
  scenario: DemoScenario
  label: string
}

const PASSWORD = 'Demo@123'

const roleLabels: Record<UserRole, string> = {
  Admin: 'Administrador',
  Attendant: 'Atendente',
  Requester: 'Solicitante',
}

const scenarioSlug: Record<DemoScenario, string> = {
  Essential: 'essencial',
  Recommended: 'recomendado',
  Complete: 'completo',
}

const scenarioLabels: Record<DemoScenario, string> = {
  Essential: 'Essencial',
  Recommended: 'Recomendado',
  Complete: 'Completo',
}

const roles: UserRole[] = ['Admin', 'Attendant', 'Requester']
const scenarios: DemoScenario[] = ['Essential', 'Recommended', 'Complete']

export const demoAccountGroups = scenarios.map((scenario) => ({
  scenario,
  label: scenarioLabels[scenario],
  accounts: roles.map((role) => {
    const slug = scenarioSlug[scenario]
    const roleSlug = role === 'Admin' ? 'admin' : role === 'Attendant' ? 'atendente' : 'solicitante'
    return {
      email: `${roleSlug}.${slug}@demo.local`,
      password: PASSWORD,
      role,
      scenario,
      label: `${roleLabels[role]} — ${scenarioLabels[scenario]}`,
    } satisfies DemoAccount
  }),
}))

export const demoPassword = PASSWORD

const roleSlug: Record<UserRole, string> = {
  Admin: 'admin',
  Attendant: 'atendente',
  Requester: 'solicitante',
}

export const demoScenarios: DemoScenario[] = ['Essential', 'Recommended', 'Complete']

export function getDemoEmail(role: UserRole, scenario: DemoScenario): string {
  return `${roleSlug[role]}.${scenarioSlug[scenario]}@demo.local`
}

export function isDemoEmail(email: string): boolean {
  return email.endsWith('@demo.local')
}
