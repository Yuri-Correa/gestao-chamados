import type { ReactNode } from 'react'
import { useAuth } from '../context/AuthContext'
import type { FeatureFlags } from '../features/featureGates'

type FeatureKey = keyof FeatureFlags

interface FeatureGateProps {
  feature: FeatureKey
  children: ReactNode
  fallback?: ReactNode
}

export function FeatureGate({ feature, children, fallback = null }: FeatureGateProps) {
  const { flags } = useAuth()
  if (!flags[feature]) return <>{fallback}</>
  return <>{children}</>
}
