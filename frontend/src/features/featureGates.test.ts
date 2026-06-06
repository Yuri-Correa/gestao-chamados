import { describe, expect, it } from 'vitest'
import {
  canAccessAdminUsers,
  canAccessReports,
  canAccessSlaSettings,
  getFeatureFlags,
} from './featureGates'

describe('getFeatureFlags', () => {
  it('desabilita relatórios no cenário Essencial', () => {
    const flags = getFeatureFlags('Essential')
    expect(flags.reports).toBe(false)
    expect(canAccessReports(flags)).toBe(false)
  })

  it('habilita relatórios no cenário Recomendado', () => {
    const flags = getFeatureFlags('Recommended')
    expect(flags.reports).toBe(true)
    expect(canAccessReports(flags)).toBe(true)
  })

  it('habilita SLA config apenas no Completo para admin', () => {
    const complete = getFeatureFlags('Complete')
    expect(canAccessSlaSettings('Admin', complete)).toBe(true)
    expect(canAccessSlaSettings('Attendant', complete)).toBe(false)
  })

  it('habilita anexos em todos os cenários demo', () => {
    expect(getFeatureFlags('Essential').attachments).toBe(true)
    expect(getFeatureFlags('Recommended').attachments).toBe(true)
    expect(getFeatureFlags('Complete').attachments).toBe(true)
  })

  it('restringe gestão de usuários ao papel Admin', () => {
    expect(canAccessAdminUsers('Admin')).toBe(true)
    expect(canAccessAdminUsers('Requester')).toBe(false)
  })
})
