# AGENTS.md — `@kanmon-hq/tollgate-ui` Technical Reference

Concise architectural reference for coding agents working with or integrating **`@kanmon-hq/tollgate-ui`** (`github.com/kanmon-hq/tollgate-ui`).

## 1. System Overview

- **Purpose**: Embeddable, framework-agnostic Web Components admin console (`<tollgate-console>`) and TypeScript HTTP client (`TollgateApiClient`) for the **Tollgate** API Key Management & Rate Limiting Gateway.
- **Stack**: Vue 3 (`^3.5.47`), TypeScript (`^6.0.3`), Vite (`^8.4.2`), Tailwind CSS v4 (`@tailwindcss/vite`), `@lucide/vue`, `@kanmon-hq/kanmon-ui` (shared Kanmon Web Component shell & API client helpers).
- **Distribution**: ESM (`./dist/tollgate-ui.js`), UMD (`./dist/tollgate-ui.umd.cjs`), TypeScript declarations (`./dist/index.d.ts`). Published to both npmjs.com and GitHub Packages (`https://npm.pkg.github.com`) under **MPL-2.0**.
- **Style Isolation**: Shadow DOM via `createKanmonElement` (`defaultTagName: 'tollgate-console'`, `styleAttr: 'data-tollgate-ui-properties'`).

## 2. Repository Layout

```text
src/
  index.ts                          # Library entrypoint: exports custom element, registerTollgateUI, SFC, client, types
  config.ts                         # window.__TOLLGATE_CONFIG__ & VITE_TOLLGATE_* resolver
  types/index.ts                    # Domain & API TypeScript interfaces (TollgateKey, CreateKeyInput, ScopeItem, etc.)
  api/client.ts                     # TollgateApiClient wrapping Tollgate admin & self-service HTTP endpoints
  styles/main.css                   # Tailwind CSS v4 stylesheet bundled into Shadow DOM
  components/
    TollgateConsole.ce.vue          # Root custom element SFC (connection state, stats, modals, tab orchestration)
    ApiKeysTab.vue                  # Paginated key table, tenant/service filters, verify & self-service tester
    SystemOverviewTab.vue           # Architecture cards & /v1/admin/scopes path-rule table
    RawKeyModal.vue                 # One-time plaintext raw_key reveal & copy modal
index.html                          # Local dev host page mounting <tollgate-console>
vite.config.ts                      # Library build & dev proxy config (port 5173 -> http://localhost:8080)
```

## 3. Public Exports (`src/index.ts`)

- `registerTollgateUI` *(default export)*: Registers `<tollgate-console>` custom element.
- `TollgateConsoleElement`: Custom element class.
- `TollgateConsoleSFC`: Vue 3 SFC for direct Vue usage.
- `TollgateApiClient`: Standalone HTTP client class.
- Types: `TollgateKey`, `KeyStatus`, `CreateKeyInput`, `CreateKeyOutput`, `UpdateKeyInput`, `RotateKeyOutput`, `VerifyKeyResult`, `TenantOption`, `TollgateConfig`, `ScopeItem`, `PathRule`.

## 4. Custom Element Props & Config Resolution

### `<tollgate-console>` Attributes / Properties

| Attribute | Prop | Type | Default |
| :--- | :--- | :--- | :--- |
| `api-base-url` | `apiBaseUrl` | `string` | `""` |
| `admin-token` | `adminToken` | `string` | `""` |
| `tenant-id` | `tenantId` | `string` | `""` |
| `tenants-json` | `tenantsJson` | `string \| TenantOption[]` | `[]` |
| `embedded` | `embedded` | `boolean` | `false` |
| `title` | `title` | `string` | `"API Key Gateway (Tollgate) 管理コンソール"` |

### Resolution Precedence (Highest → Lowest)

1. `localStorage` overrides saved via connection modal (`tollgate_ui_api_base_url`, `tollgate_ui_admin_token`).
2. Component attributes / props (`api-base-url`, `admin-token`, `tenants-json`).
3. `window.__TOLLGATE_CONFIG__` (`apiBaseUrl`, `adminToken`, `tenantId`, `tenantsJson`) or Vite build env (`VITE_TOLLGATE_API_BASE_URL`, `VITE_TOLLGATE_ADMIN_TOKEN`).
4. Empty string (same-origin relative requests).

## 5. `TollgateApiClient` Endpoints (`src/api/client.ts`)

- `checkHealth()` → `GET /livez`
- `fetchKeys({ tenantId, serviceId, limit, cursor })` → `GET /v1/admin/keys`
- `fetchStats(tenantId?, serviceId?)` → `GET /v1/admin/stats`
- `fetchAvailableScopes()` → `GET /v1/admin/scopes`
- `createKey(input)` → `POST /v1/admin/keys` (defaults `service_id` to `tenant_id || 'default'` if omitted)
- `updateKey(keyId, payload, tenantId?)` → `PATCH /v1/admin/keys/{key_id}`
- `suspendKey(keyId, tenantId?)` → `POST /v1/admin/keys/{key_id}/suspend`
- `resumeKey(keyId, tenantId?)` → `POST /v1/admin/keys/{key_id}/resume`
- `rotateKey(keyId, gracePeriodHours = 24, tenantId?)` → `POST /v1/admin/keys/{key_id}/rotate`
- `deleteKey(keyId, tenantId?)` → `DELETE /v1/admin/keys/{key_id}`
- `verifyKey(rawKey, requiredScope?)` → `POST /v1/admin/verify`
- `getSelfKey(rawKey)` → `GET /v1/keys/self` (`Authorization: Bearer <rawKey>`)
- `selfRotateKey(rawKey, gracePeriodHours = 24)` → `POST /v1/keys/self/rotate` (`Authorization: Bearer <rawKey>`)
- `selfRevokeKey(rawKey)` → `POST /v1/keys/self/revoke` (`Authorization: Bearer <rawKey>`)

## 6. Build, Dev Proxy & Invariants

- **Dev server**: `npm run dev` runs Vite on `:5173` and proxies `/v1`, `/livez`, `/readyz`, `/healthz` to `http://localhost:8080`.
- **Unit tests**: `npm test` runs `vitest run` (`src/api/client.test.ts`).
- **Build & type-check**: `npm run build` executes `vue-tsc --noEmit && vite build`.
- **Publishing invariant**: Keep package scope `@kanmon-hq/tollgate-ui`, `repository.url`, and `publishConfig.registry` (`https://npm.pkg.github.com`) intact in `package.json`.
- **Secret handling invariant**: Never hardcode production admin tokens in source files; use `.env` for local development or server-side BFF header injection in production.
