import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { TollgateApiClient } from './client'

function mockFetchResponse(body: unknown, status = 200) {
  return vi.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    statusText: status === 200 ? 'OK' : 'Error',
    json: async () => body
  })
}

describe('TollgateApiClient', () => {
  const originalFetch = globalThis.fetch

  beforeEach(() => {
    vi.restoreAllMocks()
  })

  afterEach(() => {
    globalThis.fetch = originalFetch
  })

  it('fetchKeys passes filters/pagination query and sends Bearer + X-Admin-Secret', async () => {
    const fetchMock = mockFetchResponse({
      keys: [{ key_id: 'k1', name: 'Key 1', status: 'active' }],
      next_cursor: 'next-1'
    })
    globalThis.fetch = fetchMock as any

    const client = new TollgateApiClient({ baseUrl: 'http://localhost:8080', adminToken: 'adm-tok' })
    const res = await client.fetchKeys({ tenantId: 't1', serviceId: 'svc1', limit: 25, cursor: 'cur-0' })

    expect(res.keys).toHaveLength(1)
    expect(res.nextCursor).toBe('next-1')
    expect(fetchMock).toHaveBeenCalledWith(
      'http://localhost:8080/v1/admin/keys?tenant_id=t1&service_id=svc1&limit=25&cursor=cur-0',
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: 'Bearer adm-tok',
          'X-Admin-Secret': 'adm-tok',
          'X-Tenant-ID': 't1'
        })
      })
    )
  })

  it('createKey defaults service_id to tenant_id and posts to /v1/admin/keys', async () => {
    const fetchMock = mockFetchResponse({
      raw_key: 'tlge-live-abc',
      key: { key_id: 'k2', tenant_id: 't1', service_id: 't1' }
    })
    globalThis.fetch = fetchMock as any

    const client = new TollgateApiClient({ baseUrl: 'http://localhost:8080', adminToken: 'adm-tok' })
    const out = await client.createKey({ name: 'Test', tenant_id: 't1', scopes: ['*'] } as any)

    expect(out.raw_key).toBe('tlge-live-abc')
    expect(fetchMock).toHaveBeenCalledWith(
      'http://localhost:8080/v1/admin/keys',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ name: 'Test', tenant_id: 't1', scopes: ['*'], service_id: 't1' })
      })
    )
  })

  it('self-service endpoints use raw key Bearer token on /v1/keys/self*', async () => {
    const fetchMock = mockFetchResponse({ key_id: 'k-self', status: 'active' })
    globalThis.fetch = fetchMock as any

    const client = new TollgateApiClient({ baseUrl: 'http://localhost:8080', adminToken: 'adm-tok' })
    await client.getSelfKey('tlge-live-raw123')

    expect(fetchMock).toHaveBeenCalledWith(
      'http://localhost:8080/v1/keys/self',
      expect.objectContaining({
        method: 'GET',
        headers: expect.objectContaining({ Authorization: 'Bearer tlge-live-raw123' })
      })
    )
  })
})
