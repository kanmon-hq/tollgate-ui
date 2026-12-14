# `@kanmon-hq/tollgate-ui` コントリビューションガイド

[English](CONTRIBUTING.md) | **日本語**

**`@kanmon-hq/tollgate-ui`** への貢献をご検討いただきありがとうございます。  
バグ報告、機能提案、ドキュメント改善、プルリクエストを歓迎します。

---

## 開発ワークフロー

1. **Issue の作成**: バグ修正や新機能開発に着手する前に、既存の [GitHub Issues](https://github.com/kanmon-hq/tollgate-ui/issues) を確認し、必要に応じて Issue を作成してください。
2. **ブランチ作成**: `main` ブランチからプレフィックス付きブランチ（`feature/<名前>`, `fix/<内容>`, `docs/<対象>`, `refactor/<内容>`）を作成してください。
3. **コミットメッセージ**: [Conventional Commits](https://www.conventionalcommits.org/) に準拠してください（例: `feat(console): ...`, `fix(client): ...`, `docs(readme): ...`, `chore(deps): ...`）。

---

## ローカル開発環境のセットアップ

### 前提ツール

- **Node.js**: `22+`
- **npm**（または互換パッケージマネージャー）
- `http://localhost:8080` で稼働する **Tollgate** バックエンド（レイアウト確認のみなら任意、実 API 動作確認時に必要）

### 手順

```bash
# 1. リポジトリのクローンと依存関係インストール
git clone https://github.com/kanmon-hq/tollgate-ui.git
cd tollgate-ui
npm install

# 2. ローカル環境変数の準備（任意）
cp .env.example .env

# 3. Vite 開発サーバー起動 (http://localhost:5173)
# /v1, /livez, /healthz を http://localhost:8080 へ自動プロキシ
npm run dev

# 4. TypeScript 型チェックおよび ESM/UMD/.d.ts バンドルビルド
npm run build
```

---

## 設計・セキュリティガイドライン

1. **Shadow DOM スタイル隔離**: コンポーネントのスタイルはすべて `src/styles/main.css` 経由で Shadow DOM 内に閉じ込め、ホストアプリの CSS と干渉しないように維持してください。
2. **シークレットのハードコード禁止**: 管理者トークンや認証情報をコード内にハードコードしないでください。ローカル開発では `.env` を使用し、本番ではランタイム Props または BFF サーバー側でのヘッダー注入を前提としてください。
3. **パッケージ配信設定の維持**: `package.json` の `@kanmon-hq/tollgate-ui` スコープ、`repository.url`、`publishConfig.registry`（`https://npm.pkg.github.com`）を維持してください。
4. **多言語ドキュメントの同期**: `README.md` を英語正本とし、公開 API・Props・環境変数を変更した場合は `README.ja.md`（および `AGENTS.md` / `llms.txt`）も同期更新してください。

---

## プルリクエスト (PR) チェックリスト

- [ ] 最新の `main` ブランチを取り込んでいるか
- [ ] `npm run build`（`vue-tsc --noEmit && vite build`）がエラーなく通過するか
- [ ] Props・エクスポート・API クライアントの変更を `README.md` / `README.ja.md` / `AGENTS.md` に反映しているか
- [ ] コミットメッセージが Conventional Commits 規約に準拠しているか
