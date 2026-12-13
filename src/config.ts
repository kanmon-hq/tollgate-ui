import { resolveKanmonWindowConfig } from '@kanmon-hq/kanmon-ui'

declare global {
  interface Window {
    __TOLLGATE_CONFIG__?: {
      apiBaseUrl?: string
      adminToken?: string
      tenantId?: string
      tenantsJson?: string
    }
  }
}

function getConfig() {
  return resolveKanmonWindowConfig('__TOLLGATE_CONFIG__', {
    apiBaseUrl: typeof import.meta !== 'undefined' ? import.meta.env?.VITE_TOLLGATE_API_BASE_URL : undefined,
    adminToken: typeof import.meta !== 'undefined' ? import.meta.env?.VITE_TOLLGATE_ADMIN_TOKEN : undefined,
    tenantsJson: undefined
  })
}

export const getDefaultApiBaseUrl = () => getConfig().apiBaseUrl
export const getDefaultAdminToken = () => getConfig().adminToken
export const getDefaultTenantsJson = () => getConfig().tenantsJson
