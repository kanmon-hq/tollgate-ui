# @kanmon-hq/tollgate-ui — Embeddable Web Components Console for Tollgate

**English** | [日本語](README.ja.md)

[![npm version](https://img.shields.io/npm/v/@kanmon-hq/tollgate-ui.svg)](https://www.npmjs.com/package/@kanmon-hq/tollgate-ui)
[![CI](https://github.com/kanmon-hq/tollgate-ui/actions/workflows/ci.yml/badge.svg)](https://github.com/kanmon-hq/tollgate-ui/actions/workflows/ci.yml)
[![License: MPL-2.0](https://img.shields.io/badge/License-MPL--2.0-blue.svg)](LICENSE)
[![Web Components](https://img.shields.io/badge/Web%20Components-Shadow%20DOM-06B6D4.svg)](https://developer.mozilla.org/en-US/docs/Web/API/Web_components)
[![TypeScript](https://img.shields.io/badge/TypeScript-ESM%20%2B%20UMD-3178C6.svg)](package.json)

**`@kanmon-hq/tollgate-ui`** is an **embeddable, framework-agnostic Web Components admin console** (`<tollgate-console>`) and TypeScript API client for the **[Tollgate](https://github.com/kanmon-hq/tollgate)** API Key Management & Rate Limiting Gateway.  
It is a drop-in, self-hosted alternative to **Kong Manager**, **APISIX Dashboard**, and custom-built SaaS API-key admin panels—working identically in **React, Next.js, Vue 3, Angular, or Vanilla HTML** via Shadow DOM style isolation.  
Ship a complete multi-tenant API key lifecycle UI (issuance, wildcard scope suggestions, RPM/quota limits, zero-downtime 24h rotation, live verification & self-service testing) in a single ESM/UMD package with zero host CSS conflicts.

---

## Quick Start (Under 2 Minutes)

### 1. Install

```bash
# From npm (Recommended)
npm install @kanmon-hq/tollgate-ui
# or: pnpm add @kanmon-hq/tollgate-ui / yarn add @kanmon-hq/tollgate-ui
```

Or from **GitHub Packages** (add `@kanmon-hq:registry=https://npm.pkg.github.com` to `.npmrc`):

```bash
npm install @kanmon-hq/tollgate-ui
```

### 2. Drop `<tollgate-console>` Into Any App

#### Vanilla HTML / CDN

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <script type="module" src="https://unpkg.com/@kanmon-hq/tollgate-ui/dist/tollgate-ui.js"></script>
</head>
<body class="bg-slate-950 p-8">
  <tollgate-console
    api-base-url="http://localhost:8080"
    admin-token="your-admin-secret"
    tenants-json='[{"id":"tenant-corp-a","name":"Corp A"},{"id":"tenant-corp-b","name":"Corp B"}]'
  ></tollgate-console>
</body>
</html>
```

#### Vue 3

```vue
<script setup lang="ts">
import '@kanmon-hq/tollgate-ui'

const tenants = [
  { id: 'tenant-corp-a', name: 'Corp A' },
  { id: 'tenant-corp-b', name: 'Corp B' }
]
</script>

<template>
  <tollgate-console
    api-base-url="/api"
    admin-token="your-admin-secret"
    :tenants-json="tenants"
  />
</template>
```

> **Vue 3 / Vite Tip**: Configure `compilerOptions.isCustomElement: (tag) => tag.startsWith('tollgate-')` in `@vitejs/plugin-vue` to silence custom element compiler warnings.

#### React / Next.js

```tsx
import { useEffect } from 'react'

export function TollgateAdminPage() {
  useEffect(() => {
    import('@kanmon-hq/tollgate-ui')
  }, [])

  const tenants = [
    { id: 'tenant-corp-a', name: 'Corp A' },
    { id: 'tenant-corp-b', name: 'Corp B' }
  ]

  return (
    // @ts-ignore custom element
    <tollgate-console
      api-base-url={process.env.NEXT_PUBLIC_TOLLGATE_API_URL}
      admin-token="your-admin-secret"
      tenants-json={JSON.stringify(tenants)}
    />
  )
}
```

---

## Why `@kanmon-hq/tollgate-ui`? Comparison

| Dimension | **`@kanmon-hq/tollgate-ui`** | **Kong Manager (OSS)** | **APISIX Dashboard** | **Custom-Built Admin UI** |
| :--- | :--- | :--- | :--- | :--- |
| **Embedding Model** | **Single Web Component** (`<tollgate-console>`) | Standalone web app | Standalone web app | Tied to host framework |
| **Framework Support** | **Any** (React, Next.js, Vue, Angular, Vanilla HTML) | Standalone SPA | Standalone SPA | Single framework |
| **CSS Isolation** | **Shadow DOM** (zero CSS leakage) | Separate origin / iframe | Separate origin / iframe | Shared global CSS risk |
| **Deployment Overhead** | **npm package / CDN** (no extra server required) | Bundled with Kong CP | Separate Go + frontend server | Custom build & maintenance |
| **TypeScript Client Included** | **Yes** (`TollgateApiClient` + full types) | No | No | Manual |
| **License** | **MPL-2.0** | Apache 2.0 (Enterprise split) | Apache 2.0 | Internal |

---

## When to Use `@kanmon-hq/tollgate-ui`

- **Embedding API key management into an existing admin portal or BFF**: Drop `<tollgate-console embedded>` directly inside your authenticated back-office app (React, Vue, or server-rendered HTML) without running a separate dashboard server or iframe.
- **Zero-CSS-conflict micro-frontends**: Shadow DOM encapsulates all Tailwind CSS v4 styles so host stylesheets (Bootstrap, MUI, Tailwind v3, etc.) never clash.
- **Multi-tenant SaaS operations**: Filter keys by tenant and service with cursor pagination, inspect route/path scopes from `/v1/admin/scopes`, rotate keys with a 24-hour grace period, and test live verification (`/v1/admin/verify`) and self-service endpoints (`/v1/keys/self*`) from one console.
- **Programmatic TypeScript integration**: Import `TollgateApiClient` directly to build custom workflows while reusing strongly typed Tollgate API models.

> [!WARNING]
> Do **not** ship a production `ADMIN_API_KEY` directly to untrusted browsers. In production, place `<tollgate-console>` behind an authenticated BFF / reverse proxy on the same origin (`api-base-url="/api/tollgate"`) that injects `Authorization: Bearer <ADMIN_API_KEY>` server-side.

---

## Features & Exported APIs

### Built-In Console Capabilities

- **Key Lifecycle Management**: Create keys (with one-time plaintext reveal modal), edit (`name`, `scopes`, `rate_limit_rpm`, `monthly_quota`, `expires_in`, `allow_self_rotate`), suspend, resume, 24h zero-downtime rotate, and delete.
- **Multi-Tenant & Service Filtering**: Cursor-paginated key table filterable by `tenant_id` and `service_id`, plus live global statistics from `/v1/admin/stats`.
- **Dynamic Scope Discovery**: Fetches configured route and `path_rules` scopes from `/v1/admin/scopes` for clickable tag suggestions and displays them in the **System & Routing** tab.
- **Live Verification & Self-Service Tester**: Test `/v1/admin/verify` (key + required scope) and exercise `/v1/keys/self`, `/v1/keys/self/rotate`, and `/v1/keys/self/revoke` directly in the UI.
- **Interactive Connection Modal**: Update `apiBaseUrl` and `adminToken` at runtime with `/livez` + admin auth connectivity checks, persisted in `localStorage` (`tollgate_ui_*`) with one-click reset.

### Package Exports (`@kanmon-hq/tollgate-ui`)

- `registerTollgateUI(tagName?: string)` *(default export)* — Registers `<tollgate-console>` (auto-registered on module import).
- `TollgateConsoleElement` — Underlying `HTMLElement` Web Component class.
- `TollgateConsoleSFC` — Raw Vue 3 Single File Component.
- `TollgateApiClient` — Standalone TypeScript client wrapping `/livez`, `/v1/admin/keys*`, `/v1/admin/stats`, `/v1/admin/scopes`, `/v1/admin/verify`, and `/v1/keys/self*`.
- **TypeScript Types**: `TollgateKey`, `KeyStatus`, `CreateKeyInput`, `CreateKeyOutput`, `UpdateKeyInput`, `RotateKeyOutput`, `VerifyKeyResult`, `TenantOption`, `TollgateConfig`, `ScopeItem`, `PathRule`.

---

## Configuration: Props, Environment Variables & Resolution Order

### Component Attributes / Props (`<tollgate-console>`)

| Attribute | Property | Type | Default / Fallback | Description |
| :--- | :--- | :--- | :--- | :--- |
| `api-base-url` | `apiBaseUrl` | `string` | `""` / `VITE_TOLLGATE_API_BASE_URL` | Tollgate server base URL (empty = same origin) |
| `admin-token` | `adminToken` | `string` | `""` / `VITE_TOLLGATE_ADMIN_TOKEN` | Admin Bearer token |
| `tenant-id` | `tenantId` | `string` | `""` | Scope console operations to a fixed tenant ID |
| `tenants-json` | `tenantsJson` | `string` \| `TenantOption[]` | `[]` | Selectable tenants (`[{ id, name }]`) |
| `embedded` | `embedded` | `boolean` | `false` | Hide outer header banner for embedded layouts |
| `title` | `title` | `string` | `"API Key Gateway (Tollgate) 管理コンソール"` | Header banner title |

### Build-Time Environment Variables (`.env`)

| Variable | Default | Required | Description |
| :--- | :--- | :---: | :--- |
| `VITE_TOLLGATE_API_BASE_URL` | *(empty)* | No | Default Tollgate API base URL. Leave empty in local dev to use Vite's `/v1`, `/livez`, `/healthz` proxy (`http://localhost:8080`). |
| `VITE_TOLLGATE_ADMIN_TOKEN` | *(empty)* | No | Default admin token for local development. |

### Configuration Resolution Order

Values resolve from highest to lowest precedence:

1. **Interactive UI Overrides** (`localStorage`: `tollgate_ui_api_base_url`, `tollgate_ui_admin_token`)
2. **Component Attributes / Props** (`api-base-url`, `admin-token`, `tenants-json`)
3. **Global Window Object** (`window.__TOLLGATE_CONFIG__`) or **Build Environment Variables** (`VITE_TOLLGATE_*`)
4. **Defaults** (same-origin relative path `""` / empty token)

---

## Development

```bash
# Install dependencies
npm install

# Start Vite dev server on http://localhost:5173 (proxies /v1, /livez, /healthz -> http://localhost:8080)
npm run dev

# Type-check and build ESM + UMD + .d.ts library bundle into dist/
npm run build

# Preview production build
npm run preview
```

---

## Documentation & AI Agent References

- [AGENTS.md](AGENTS.md) — Concise technical reference for coding agents (exports, component props, API client methods, config resolution)
- [llms.txt](llms.txt) — `llmstxt.org`-compliant project index for LLMs
- [Tollgate Backend Repository](https://github.com/kanmon-hq/tollgate) — Go API Key Management & Rate Limiting Gateway
- [Contributing](CONTRIBUTING.md) ([日本語](CONTRIBUTING.ja.md)) · [Security Policy](SECURITY.md)

---

## License

Licensed under the [Mozilla Public License 2.0 (MPL-2.0)](LICENSE).
