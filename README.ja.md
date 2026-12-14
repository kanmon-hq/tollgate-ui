# @kanmon-hq/tollgate-ui — Tollgate 向け組み込み Web Components 管理コンソール

[English](README.md) | **日本語**

[![npm version](https://img.shields.io/npm/v/@kanmon-hq/tollgate-ui.svg)](https://www.npmjs.com/package/@kanmon-hq/tollgate-ui)
[![CI](https://github.com/kanmon-hq/tollgate-ui/actions/workflows/ci.yml/badge.svg)](https://github.com/kanmon-hq/tollgate-ui/actions/workflows/ci.yml)
[![License: MPL-2.0](https://img.shields.io/badge/License-MPL--2.0-blue.svg)](LICENSE)
[![Web Components](https://img.shields.io/badge/Web%20Components-Shadow%20DOM-06B6D4.svg)](https://developer.mozilla.org/en-US/docs/Web/API/Web_components)
[![TypeScript](https://img.shields.io/badge/TypeScript-ESM%20%2B%20UMD-3178C6.svg)](package.json)

**`@kanmon-hq/tollgate-ui`** は、**[Tollgate](https://github.com/kanmon-hq/tollgate)**（API キー管理 ＆ レート制限ゲートウェイ）向けの **フレームワーク非依存・組み込み型 Web Components 管理コンソール**（`<tollgate-console>`）および TypeScript API クライアントです。  
**Kong Manager** や **APISIX Dashboard**、自前構築の API キー管理画面に代わる軽量セルフホスト UI として、Shadow DOM による完全なスタイル隔離により **React / Next.js / Vue 3 / Angular / Vanilla HTML** のいずれにも単一タグで組み込めます。  
API キー発行、ワイルドカードスコープ候補選択、RPM・月間クォータ設定、24 時間猶予付き無停止ローテーション、検証・セルフサービステスターまでを ESM / UMD 単一パッケージで提供します。

---

## クイックスタート（2 分以内に組み込み）

### 1. インストール

```bash
# npm からインストール（推奨）
npm install @kanmon-hq/tollgate-ui
# または: pnpm add @kanmon-hq/tollgate-ui / yarn add @kanmon-hq/tollgate-ui
```

**GitHub Packages** からインストールする場合は `.npmrc` に `@kanmon-hq:registry=https://npm.pkg.github.com` を追加します：

```bash
npm install @kanmon-hq/tollgate-ui
```

### 2. `<tollgate-console>` を任意のアプリへ組み込む

#### Vanilla HTML / CDN

```html
<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8" />
  <script type="module" src="https://unpkg.com/@kanmon-hq/tollgate-ui/dist/tollgate-ui.js"></script>
</head>
<body class="bg-slate-950 p-8">
  <tollgate-console
    api-base-url="http://localhost:8080"
    admin-token="your-admin-secret"
    tenants-json='[{"id":"tenant-corp-a","name":"企業 A"},{"id":"tenant-corp-b","name":"企業 B"}]'
  ></tollgate-console>
</body>
</html>
```

#### Vue 3

```vue
<script setup lang="ts">
import '@kanmon-hq/tollgate-ui'

const tenants = [
  { id: 'tenant-corp-a', name: '企業 A' },
  { id: 'tenant-corp-b', name: '企業 B' }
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

> **Vue 3 / Vite 補足**: `@vitejs/plugin-vue` で `compilerOptions.isCustomElement: (tag) => tag.startsWith('tollgate-')` を設定するとカスタム要素のコンパイル警告を抑制できます。

#### React / Next.js

```tsx
import { useEffect } from 'react'

export function TollgateAdminPage() {
  useEffect(() => {
    import('@kanmon-hq/tollgate-ui')
  }, [])

  const tenants = [
    { id: 'tenant-corp-a', name: '企業 A' },
    { id: 'tenant-corp-b', name: '企業 B' }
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

## Why `@kanmon-hq/tollgate-ui`? 比較

| 比較項目 | **`@kanmon-hq/tollgate-ui`** | **Kong Manager (OSS)** | **APISIX Dashboard** | **自前構築の管理画面** |
| :--- | :--- | :--- | :--- | :--- |
| **組み込み形態** | **単一 Web Component** (`<tollgate-console>`) | 独立 Web アプリ | 独立 Web アプリ | ホストフレームワーク依存 |
| **対応フレームワーク** | **不問**（React, Next.js, Vue, Angular, Vanilla HTML） | 独立 SPA | 独立 SPA | 単一フレームワーク |
| **CSS 隔離** | **Shadow DOM**（スタイル干渉ゼロ） | 別オリジン / iframe | 別オリジン / iframe | グローバル CSS 干渉リスクあり |
| **デプロイ負荷** | **npm パッケージ / CDN**（追加サーバー不要） | Kong CP に同梱 | 別途 Go + フロントサーバーが必要 | 独自の構築・保守が必要 |
| **TypeScript クライアント同梱** | **あり**（`TollgateApiClient` + 型定義） | なし | なし | 手動実装 |
| **ライセンス** | **MPL-2.0** | Apache 2.0（Enterprise 分割あり） | Apache 2.0 | 社内専用 |

---

## こんなユースケースに最適

- **既存の管理画面や BFF に API キー管理を即組み込みたい**: 別サーバーや iframe を立てずに、認証済みバックオフィス画面（React / Vue / サーバーレンダリング HTML）へ `<tollgate-console embedded>` を直接配置できます。
- **CSS 干渉ゼロのマイクロフロントエンド構成**: Tailwind CSS v4 のスタイルが Shadow DOM 内に完全隔離されるため、ホスト側の Bootstrap・MUI・Tailwind v3 等と衝突しません。
- **マルチテナント SaaS 運用**: テナント／サービス単位の絞り込み・カーソルページネーション、`/v1/admin/scopes` からのスコープ候補取得、24 時間猶予付きローテーション、`/v1/admin/verify`・`/v1/keys/self*` のライブテストを 1 画面で完結できます。
- **TypeScript からの直接連携**: `TollgateApiClient` を直接インポートし、型安全なカスタム運用ツールを構築できます。

> [!WARNING]
> 本番環境の `ADMIN_API_KEY` を信頼できないブラウザへ直接配布しないでください。本番では同一オリジンの認証済み BFF / リバースプロキシ（`api-base-url="/api/tollgate"`）配下に配置し、サーバー側で `Authorization: Bearer <ADMIN_API_KEY>` を注入する構成を推奨します。

---

## 主な機能 & エクスポート API

### 内蔵コンソール機能

- **API キーライフサイクル管理**: キー発行（ワンタイム平文キー表示モーダル付き）、設定更新（`name`, `scopes`, `rate_limit_rpm`, `monthly_quota`, `expires_in`, `allow_self_rotate`）、一時停止・再開、24 時間猶予付き無停止ローテーション、物理削除。
- **マルチテナント・サービス絞り込み**: `tenant_id` / `service_id` フィルター付きカーソルページネーション一覧、および `/v1/admin/stats` による全体統計カード。
- **動的スコープ検出**: `/v1/admin/scopes` からルート・`path_rules` のスコープ定義を取得し、フォームのタグ候補表示および「システム構成 & ルーティング」タブで一覧表示。
- **検証 & セルフサービステスター**: `/v1/admin/verify`（キー + 要求スコープ）および `/v1/keys/self`, `/v1/keys/self/rotate`, `/v1/keys/self/revoke` を UI 上から直接検証。
- **動的接続先設定モーダル**: 実行時に `apiBaseUrl` / `adminToken` を変更し、`/livez` + 管理者認証テストを実施。`localStorage`（`tollgate_ui_*`）に永続化でき、ワンクリックで初期値リセット可能。

### パッケージエクスポート (`@kanmon-hq/tollgate-ui`)

- `registerTollgateUI(tagName?: string)` *（default export）* — `<tollgate-console>` を登録（モジュール import 時に自動登録）。
- `TollgateConsoleElement` — Web Component (`HTMLElement`) クラス本体。
- `TollgateConsoleSFC` — 生の Vue 3 SFC。
- `TollgateApiClient` — `/livez`, `/v1/admin/keys*`, `/v1/admin/stats`, `/v1/admin/scopes`, `/v1/admin/verify`, `/v1/keys/self*` をラップするスタンドアロン TypeScript クライアント。
- **TypeScript 型定義**: `TollgateKey`, `KeyStatus`, `CreateKeyInput`, `CreateKeyOutput`, `UpdateKeyInput`, `RotateKeyOutput`, `VerifyKeyResult`, `TenantOption`, `TollgateConfig`, `ScopeItem`, `PathRule`。

---

## 設定：Props・環境変数・解決優先順位

### コンポーネント属性 / Props (`<tollgate-console>`)

| 属性名 | プロパティ名 | 型 | デフォルト値 / フォールバック | 説明 |
| :--- | :--- | :--- | :--- | :--- |
| `api-base-url` | `apiBaseUrl` | `string` | `""` / `VITE_TOLLGATE_API_BASE_URL` | Tollgate サーバーの Base URL（空文字は同一オリジン） |
| `admin-token` | `adminToken` | `string` | `""` / `VITE_TOLLGATE_ADMIN_TOKEN` | 管理者 Bearer トークン |
| `tenant-id` | `tenantId` | `string` | `""` | 特定テナントに限定する場合のテナント ID |
| `tenants-json` | `tenantsJson` | `string` \| `TenantOption[]` | `[]` | 選択可能テナント一覧（`[{ id, name }]`） |
| `embedded` | `embedded` | `boolean` | `false` | ヘッダーバナーを非表示にする埋め込みモード |
| `title` | `title` | `string` | `"API Key Gateway (Tollgate) 管理コンソール"` | ヘッダータイトル |

### ビルド時環境変数（`.env`）

| 変数名 | デフォルト値 | 必須 | 説明 |
| :--- | :--- | :---: | :--- |
| `VITE_TOLLGATE_API_BASE_URL` | *(空)* | 任意 | Tollgate API のデフォルト Base URL。ローカル開発時は空にすると Vite プロキシ（`/v1`, `/livez`, `/healthz` → `http://localhost:8080`）経由で接続。 |
| `VITE_TOLLGATE_ADMIN_TOKEN` | *(空)* | 任意 | ローカル開発用のデフォルト管理者トークン。 |

### 設定の解決優先順位

上から順に優先されます：

1. **UI 手動設定**（`localStorage`: `tollgate_ui_api_base_url`, `tollgate_ui_admin_token`）
2. **コンポーネント属性 / Props**（`api-base-url`, `admin-token`, `tenants-json`）
3. **グローバル設定**（`window.__TOLLGATE_CONFIG__`）または **ビルド時環境変数**（`VITE_TOLLGATE_*`）
4. **デフォルト値**（同一オリジン `""` / 空文字）

---

## 開発

```bash
# 依存関係インストール
npm install

# Vite 開発サーバー起動 (http://localhost:5173, /v1, /livez, /healthz を http://localhost:8080 へプロキシ)
npm run dev

# 型チェックおよび ESM + UMD + .d.ts バンドルビルド (dist/)
npm run build

# ビルド結果のプレビュー
npm run preview
```

---

## 詳細ドキュメント & AI エージェント向けリファレンス

- [AGENTS.md](AGENTS.md) — コーディングエージェント向け技術リファレンス（エクスポート、Props、API クライアント、設定解決順）
- [llms.txt](llms.txt) — `llmstxt.org` 準拠の LLM 向けプロジェクトインデックス
- [Tollgate 本体リポジトリ](https://github.com/kanmon-hq/tollgate) — Go 製 API キー管理 & レート制限ゲートウェイ
- [コントリビューションガイド](CONTRIBUTING.ja.md) ([English](CONTRIBUTING.md)) · [セキュリティポリシー](SECURITY.md)

---

## ライセンス

本プロジェクトは [Mozilla Public License 2.0 (MPL-2.0)](LICENSE) の下で公開されています。
