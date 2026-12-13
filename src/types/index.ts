import type { KanmonTenantOption } from '@kanmon-hq/kanmon-ui'

export type KeyStatus = 'active' | 'suspended' | 'rotating' | 'revoked'

export interface RotationMeta {
  old_key_hash?: string
  grace_period_expires_at?: string
}

export interface TollgateKey {
  key_id: string
  key_prefix: string
  name: string
  tenant_id?: string
  service_id?: string
  scopes: string[]
  rate_limit_rpm: number
  monthly_quota: number
  current_month_usage: number
  current_month: string
  status: KeyStatus
  is_active: boolean
  allow_self_rotate?: boolean
  last_used_at?: string
  rotation?: RotationMeta
  rotation_meta?: RotationMeta
  expires_at?: number
  ttl_seconds?: number
  created_at: string
  updated_at: string
}

export interface CreateKeyInput {
  name: string
  tenant_id?: string
  service_id?: string
  scopes: string[]
  rate_limit_rpm?: number
  monthly_quota?: number
  expires_in?: number
  allow_self_rotate?: boolean
}

export interface UpdateKeyInput {
  name?: string
  scopes?: string[]
  rate_limit_rpm?: number
  monthly_quota?: number
  allow_self_rotate?: boolean
  expires_in?: number
  expires_at?: number
}

export interface CreateKeyOutput extends TollgateKey {
  raw_key: string
  key?: TollgateKey
}

export interface RotateKeyOutput {
  key_id: string
  key_prefix: string
  new_raw_key: string
  grace_period_expires_at: string
  expires_at?: number
  key?: TollgateKey
}

export interface SelfRevokeKeyOutput {
  key_id: string
  key_prefix: string
  status: string
  message: string
}

export interface VerifyKeyResult {
  valid: boolean
  key_id?: string
  key_prefix?: string
  tenant_id?: string
  service_id?: string
  scopes?: string[]
  remaining_rpm?: number
  limit_rpm?: number
  remaining_quota?: number
  monthly_quota?: number
  reason?: string
}

export type TenantOption = KanmonTenantOption

export interface TollgateConfig {
  apiBaseUrl?: string
  adminToken?: string
  tenantId?: string
  tenants?: TenantOption[]
}

export interface KeyStats {
  total_keys: number
  active_keys: number
  total_monthly_usage: number
  rotating_keys: number
  services?: string[]
  tenants?: string[]
}

export interface PathRule {
  path: string
  method?: string
  scope: string
  description?: string
}

export interface ScopeItem {
  scope: string
  prefix?: string
  path?: string
  method?: string
  description?: string
  source?: 'route' | 'path_rule'
}

