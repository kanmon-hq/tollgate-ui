import { createApiClient, fetchAcrossTenants } from '@kanmon-hq/kanmon-ui'
import type {
  TollgateKey,
  CreateKeyInput,
  CreateKeyOutput,
  UpdateKeyInput,
  RotateKeyOutput,
  SelfRevokeKeyOutput,
  VerifyKeyResult,
  KeyStats,
  ScopeItem
} from '../types'

export class TollgateApiClient {
  private api: ReturnType<typeof createApiClient>
  private adminToken?: string
  private tenantId?: string

  constructor(options?: { baseUrl?: string; adminToken?: string; tenantId?: string }) {
    this.adminToken = options?.adminToken
    this.tenantId = options?.tenantId
    this.api = createApiClient({
      baseUrl: options?.baseUrl,
      adminToken: options?.adminToken,
      adminHeaderName: 'X-Admin-Secret',
      defaultHeaders: options?.tenantId ? { 'X-Tenant-ID': options.tenantId } : undefined
    })
  }

  public getBaseUrl(): string {
    return this.api.getBaseUrl()
  }

  public setBaseUrl(url: string) {
    this.api.setBaseUrl(url)
  }

  public getAdminToken(): string | undefined {
    return this.adminToken
  }

  public setAdminToken(token?: string) {
    this.adminToken = token
    this.api.setAdminToken(token)
  }

  public getTenantId(): string | undefined {
    return this.tenantId
  }

  public setTenantId(id?: string) {
    this.tenantId = id
    this.api.setDefaultHeader('X-Tenant-ID', id || undefined)
  }

  async checkHealth(): Promise<{ status: string; service?: string }> {
    return this.api.checkHealth<{ status: string; service?: string }>(['/livez'])
  }

  async checkAdminAuth(tenantId?: string): Promise<boolean> {
    try {
      await this.fetchKeys(tenantId)
      return true
    } catch {
      return false
    }
  }

  async fetchKeys(
    options?: string | { tenantId?: string; serviceId?: string; limit?: number; cursor?: string }
  ): Promise<{ keys: TollgateKey[]; nextCursor?: string }> {
    const opts = typeof options === 'string' ? { tenantId: options } : (options ?? {})
    const params = new URLSearchParams()
    if (opts.tenantId) params.set('tenant_id', opts.tenantId)
    if (opts.serviceId) params.set('service_id', opts.serviceId)
    if (opts.limit) params.set('limit', String(opts.limit))
    if (opts.cursor) params.set('cursor', opts.cursor)

    const query = params.toString() ? `?${params.toString()}` : ''
    const data = await this.api.request<{ keys?: TollgateKey[]; next_cursor?: string } | TollgateKey[]>(
      `/v1/admin/keys${query}`,
      { tenantId: opts.tenantId }
    )
    return Array.isArray(data)
      ? { keys: data }
      : { keys: data.keys || [], nextCursor: data.next_cursor }
  }

  async fetchStats(tenantId?: string, serviceId?: string): Promise<KeyStats> {
    const params = new URLSearchParams()
    if (tenantId) params.set('tenant_id', tenantId)
    if (serviceId) params.set('service_id', serviceId)
    const query = params.toString() ? `?${params.toString()}` : ''
    return this.api.request<KeyStats>(`/v1/admin/stats${query}`, { tenantId })
  }

  async fetchAvailableScopes(): Promise<ScopeItem[]> {
    try {
      const data = await this.api.request<{ scopes?: ScopeItem[] } | ScopeItem[]>('/v1/admin/scopes')
      return Array.isArray(data) ? data : (data.scopes || [])
    } catch {
      return []
    }
  }

  async fetchAllKeys(tenantIds: string[]): Promise<TollgateKey[]> {
    if (!tenantIds || tenantIds.length === 0) {
      return (await this.fetchKeys()).keys
    }
    return fetchAcrossTenants(tenantIds, async (id) => (await this.fetchKeys(id)).keys, (k) => k.key_id)
  }

  async createKey(input: CreateKeyInput): Promise<CreateKeyOutput> {
    const payload: Record<string, any> = { ...input }
    if (!payload.tenant_id?.trim()) delete payload.tenant_id
    if (!payload.service_id?.trim()) payload.service_id = payload.tenant_id || 'default'

    const res = await this.api.request<any>('/v1/admin/keys', {
      method: 'POST',
      body: JSON.stringify(payload),
      tenantId: input.tenant_id
    })
    return { ...res, raw_key: res.raw_key, key: res.key || res }
  }

  async updateKey(keyId: string, payload: UpdateKeyInput, tenantId?: string): Promise<TollgateKey> {
    return this.api.request<TollgateKey>(`/v1/admin/keys/${keyId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
      tenantId
    })
  }

  async suspendKey(keyId: string, tenantId?: string): Promise<void> {
    await this.api.request(`/v1/admin/keys/${keyId}/suspend`, { method: 'POST', tenantId })
  }

  async resumeKey(keyId: string, tenantId?: string): Promise<void> {
    await this.api.request(`/v1/admin/keys/${keyId}/resume`, { method: 'POST', tenantId })
  }

  async rotateKey(keyId: string, gracePeriodHours = 24, tenantId?: string): Promise<RotateKeyOutput> {
    return this.api.request<RotateKeyOutput>(`/v1/admin/keys/${keyId}/rotate`, {
      method: 'POST',
      body: JSON.stringify({ grace_period_hours: gracePeriodHours }),
      tenantId
    })
  }

  async deleteKey(keyId: string, tenantId?: string): Promise<void> {
    await this.api.request(`/v1/admin/keys/${keyId}`, { method: 'DELETE', tenantId })
  }

  async verifyKey(rawKey: string, requiredScope?: string): Promise<VerifyKeyResult> {
    return this.api.request<VerifyKeyResult>('/v1/admin/verify', {
      method: 'POST',
      body: JSON.stringify({ raw_key: rawKey, required_scope: requiredScope })
    })
  }

  async getSelfKey(rawKey: string): Promise<TollgateKey> {
    return this.api.request<TollgateKey>('/v1/keys/self', { method: 'GET', bearerToken: rawKey })
  }

  async selfRotateKey(rawKey: string, gracePeriodHours = 24): Promise<RotateKeyOutput> {
    return this.api.request<RotateKeyOutput>('/v1/keys/self/rotate', {
      method: 'POST',
      bearerToken: rawKey,
      body: JSON.stringify({ grace_period_hours: gracePeriodHours })
    })
  }

  async selfRevokeKey(rawKey: string): Promise<SelfRevokeKeyOutput> {
    return this.api.request<SelfRevokeKeyOutput>('/v1/keys/self/revoke', { method: 'POST', bearerToken: rawKey })
  }
}
