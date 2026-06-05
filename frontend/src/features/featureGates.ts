import type { DemoScenario, UserRole } from '../types'

export interface FeatureFlags {
  notifications: boolean
  attachments: boolean
  slaOverdueBadges: boolean
  pdfExport: boolean
  roleDashboards: boolean
  lgpdPages: boolean
  emailFeatures: boolean
  slaConfig: boolean
}

export function getFeatureFlags(scenario: DemoScenario): FeatureFlags {
  switch (scenario) {
    case 'Essential':
      return {
        notifications: false,
        attachments: false,
        slaOverdueBadges: false,
        pdfExport: false,
        roleDashboards: false,
        lgpdPages: false,
        emailFeatures: false,
        slaConfig: false,
      }
    case 'Recommended':
      return {
        notifications: true,
        attachments: false,
        slaOverdueBadges: false,
        pdfExport: true,
        roleDashboards: true,
        lgpdPages: false,
        emailFeatures: false,
        slaConfig: false,
      }
    case 'Complete':
      return {
        notifications: true,
        attachments: true,
        slaOverdueBadges: true,
        pdfExport: true,
        roleDashboards: true,
        lgpdPages: true,
        emailFeatures: true,
        slaConfig: true,
      }
  }
}

export function canAccessAdminUsers(role: UserRole): boolean {
  return role === 'Admin'
}

export function canAccessSlaSettings(role: UserRole, flags: FeatureFlags): boolean {
  return role === 'Admin' && flags.slaConfig
}

export function canAccessLgpd(flags: FeatureFlags): boolean {
  return flags.lgpdPages
}

export function canAccessReports(flags: FeatureFlags): boolean {
  return flags.pdfExport
}

export function canAccessNotifications(flags: FeatureFlags): boolean {
  return flags.notifications
}
