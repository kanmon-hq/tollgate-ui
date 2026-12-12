<script setup lang="ts">
import { ref, onMounted, computed, watch } from 'vue'
import {
  KeyRound,
  ShieldCheck,
  Plus,
  RefreshCw,
  RotateCw,
  Sliders,
  AlertCircle,
  Settings,
  Server
} from '@lucide/vue'
import ApiKeysTab from './ApiKeysTab.vue'
import SystemOverviewTab from './SystemOverviewTab.vue'
import CreateKeyModal from './CreateKeyModal.vue'
import RawKeyModal from './RawKeyModal.vue'
import EditKeyModal from './EditKeyModal.vue'
import ConnectionSettingsModal from './ConnectionSettingsModal.vue'
import { TollgateApiClient } from '../api/client'
import {
  getDefaultApiBaseUrl,
  getDefaultAdminToken,
  getDefaultTenantsJson
} from '../config'
import type {
  TollgateKey,
  CreateKeyInput,
  UpdateKeyInput,
  TenantOption,
  VerifyKeyResult,
  KeyStats,
  ScopeItem,
  SelfRevokeKeyOutput
} from '../types'

// Props 定義 (Web Component の attribute / property としてマッピングされる)
const props = withDefaults(
  defineProps<{
    apiBaseUrl?: string
    adminToken?: string
    tenantId?: string
    tenantsJson?: string | TenantOption[]
    embedded?: boolean
    title?: string
  }>(),
  {
    apiBaseUrl: '',
    adminToken: '',
    tenantId: '',
    embedded: false,
    title: 'API Key Gateway (Tollgate) 管理コンソール'
  }
)

// デフォルト環境変数値
const defaultEnvBaseUrl = computed(() => getDefaultApiBaseUrl())
const defaultEnvAdminToken = computed(() => getDefaultAdminToken())

// 初期値解決: localStorage > props > 環境変数
const getInitialBaseUrl = () => {
  if (typeof window !== 'undefined') {
    const saved = localStorage.getItem('tollgate_ui_api_base_url')
    if (saved !== null && saved !== '') return saved
  }
  return props.apiBaseUrl || getDefaultApiBaseUrl()
}

const getInitialAdminToken = () => {
  if (typeof window !== 'undefined') {
    const saved = localStorage.getItem('tollgate_ui_admin_token')
    if (saved !== null && saved !== '') return saved
  }
  return props.adminToken || getDefaultAdminToken()
}

// 接続先 URL & 管理者トークン (UI から動的変更可能)
const currentApiBaseUrl = ref<string>(getInitialBaseUrl())
const currentAdminToken = ref<string>(getInitialAdminToken())

const isCustomizedEndpoint = computed(() => {
  if (typeof window === 'undefined') return false
  return localStorage.getItem('tollgate_ui_api_base_url') !== null || localStorage.getItem('tollgate_ui_admin_token') !== null
})

// API クライアント
const client = new TollgateApiClient({
  baseUrl: currentApiBaseUrl.value,
  adminToken: currentAdminToken.value,
  tenantId: props.tenantId
})

watch(() => props.apiBaseUrl, (url) => {
  if (typeof window !== 'undefined' && localStorage.getItem('tollgate_ui_api_base_url') === null) {
    currentApiBaseUrl.value = url || getDefaultApiBaseUrl()
    client.setBaseUrl(currentApiBaseUrl.value)
  }
})

watch(() => props.adminToken, (tok) => {
  if (typeof window !== 'undefined' && localStorage.getItem('tollgate_ui_admin_token') === null) {
    currentAdminToken.value = tok || getDefaultAdminToken()
    client.setAdminToken(currentAdminToken.value)
  }
})

watch(() => props.tenantId, (tid) => client.setTenantId(tid))

// 設定モーダル状態
const showSettingsModal = ref(false)
const settingsForm = ref({
  apiBaseUrl: '',
  adminToken: ''
})
const testingConnection = ref(false)
const testResult = ref<{ ok: boolean; message: string; service?: string } | null>(null)

function openSettingsModal() {
  settingsForm.value = {
    apiBaseUrl: currentApiBaseUrl.value,
    adminToken: currentAdminToken.value
  }
  testResult.value = null
  showSettingsModal.value = true
}

async function runConnectionTest() {
  testingConnection.value = true
  testResult.value = null
  const tempClient = new TollgateApiClient({
    baseUrl: settingsForm.value.apiBaseUrl,
    adminToken: settingsForm.value.adminToken,
    tenantId: props.tenantId
  })
  try {
    const health = await tempClient.checkHealth()
    let msg = `接続成功: ${health.service || 'Tollgate'} (${health.status})`
    if (settingsForm.value.adminToken) {
      try {
        await tempClient.fetchKeys(props.tenantId || (parsedTenants.value[0]?.id))
        msg += ' — 管理者認証 OK'
      } catch (authErr: any) {
        msg += ` — 警告: 管理者認証エラー (${authErr.message})`
      }
    }
    testResult.value = { ok: true, message: msg, service: health.service }
  } catch (err: any) {
    testResult.value = { ok: false, message: `接続失敗: ${err.message}` }
  } finally {
    testingConnection.value = false
  }
}

function saveSettings() {
  currentApiBaseUrl.value = settingsForm.value.apiBaseUrl.trim()
  currentAdminToken.value = settingsForm.value.adminToken.trim()
  if (typeof window !== 'undefined') {
    localStorage.setItem('tollgate_ui_api_base_url', currentApiBaseUrl.value)
    localStorage.setItem('tollgate_ui_admin_token', currentAdminToken.value)
  }
  client.setBaseUrl(currentApiBaseUrl.value)
  client.setAdminToken(currentAdminToken.value)
  showSettingsModal.value = false
  refreshAll()
}

function resetSettings() {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('tollgate_ui_api_base_url')
    localStorage.removeItem('tollgate_ui_admin_token')
  }
  currentApiBaseUrl.value = props.apiBaseUrl || getDefaultApiBaseUrl()
  currentAdminToken.value = props.adminToken || getDefaultAdminToken()
  client.setBaseUrl(currentApiBaseUrl.value)
  client.setAdminToken(currentAdminToken.value)
  showSettingsModal.value = false
  refreshAll()
}

// 明示的設定テナント (Props / グローバル設定)
const explicitTenants = computed<TenantOption[]>(() => {
  if (Array.isArray(props.tenantsJson) && props.tenantsJson.length > 0) {
    return props.tenantsJson
  }
  const jsonStr = (typeof props.tenantsJson === 'string' && props.tenantsJson.trim())
    ? props.tenantsJson
    : getDefaultTenantsJson()

  if (jsonStr && jsonStr.trim()) {
    try {
      const parsed = JSON.parse(jsonStr)
      if (Array.isArray(parsed)) return parsed
    } catch {
      return []
    }
  }
  return []
})

// 表示用テナントリスト (明示的設定 + キーから自動検出)
const parsedTenants = computed<TenantOption[]>(() => {
  const map = new Map<string, string>()
  for (const t of explicitTenants.value) {
    map.set(t.id, t.name)
  }
  for (const k of keys.value) {
    if (k.tenant_id && !map.has(k.tenant_id)) {
      map.set(k.tenant_id, k.tenant_id)
    }
  }
  return Array.from(map.entries()).map(([id, name]) => ({ id, name }))
})

// 状態管理
const keys = ref<TollgateKey[]>([])
const loading = ref(false)
const errorMessage = ref<string | null>(null)
const activeTab = ref<'keys' | 'system'>('keys')

// フィルター状態 (空文字または 'all' で全件)
const selectedTenantFilter = ref<string>('')
const selectedServiceFilter = ref<string>('')

const dynamicServices = ref<string[]>([])
const dynamicTenants = ref<string[]>([])

// モーダル制御
const showCreateModal = ref(false)
const showRawKeyModal = ref(false)
const showEditModal = ref(false)
const editingKey = ref<TollgateKey | null>(null)

type ExpiresInMode = 'keep' | '0' | '604800' | '2592000' | '7776000' | '31536000'

const editKeyForm = ref({
  name: '',
  scopes: [] as string[],
  rate_limit_rpm: 600,
  monthly_quota: 0,
  allow_self_rotate: false,
  expires_in_mode: 'keep' as ExpiresInMode
})

const newlyCreatedRawKey = ref('')
const newlyCreatedKeyName = ref('')
const copySuccess = ref(false)

const availableScopes = ref<ScopeItem[]>([])
const newScopeInput = ref('')
const editScopeInput = ref('')

const newKeyForm = ref<CreateKeyInput>({
  name: '',
  tenant_id: '',
  service_id: '',
  scopes: [],
  rate_limit_rpm: 600,
  monthly_quota: 100000,
  expires_in: 2592000, // 30 days
  allow_self_rotate: false
})
const createError = ref<string | null>(null)

// 検証・セルフサービス テスター
const verifyInputKey = ref('')
const verifyInputScope = ref('ai:*')
const verifyResult = ref<VerifyKeyResult | null>(null)
const isVerifying = ref(false)
const selfKeyInfo = ref<TollgateKey | null>(null)
const selfRevokeResult = ref<SelfRevokeKeyOutput | null>(null)
const selfServiceError = ref<string | null>(null)
const isSelfActionRunning = ref(false)

// 利用可能なテナント一覧 (Props 設定値 + サーバー全体の確定実績値)
const availableTenants = computed(() => {
  const map = new Map<string, string>()
  for (const t of parsedTenants.value) {
    map.set(t.id, t.name)
  }
  for (const tid of dynamicTenants.value) {
    if (!map.has(tid)) {
      map.set(tid, tid)
    }
  }
  return Array.from(map.entries()).map(([id, name]) => ({ id, name }))
})

// 利用可能なサービス一覧 (サーバー全体の確定実績値)
const availableServices = computed(() => {
  const set = new Set<string>(dynamicServices.value)
  for (const k of keys.value) {
    if (k.service_id) set.add(k.service_id)
  }
  return Array.from(set).sort()
})

// フィルタ済みキー一覧 (サーバーサイドでインデックス絞り込み済み)
const filteredKeys = computed(() => keys.value)

// システム全体の確定統計メトリクス (フィルター変更に影響されず常に不変の全社総数)
const globalStats = ref<KeyStats>({
  total_keys: 0,
  active_keys: 0,
  total_monthly_usage: 0,
  rotating_keys: 0,
  services: [],
  tenants: []
})

// 全社確定統計およびマスター一覧の取得 (引数なしで実行)
async function loadGlobalStats() {
  try {
    const res = await client.fetchStats()
    globalStats.value = res

    if (res.services && res.services.length > 0) {
      dynamicServices.value = res.services
    }
    if (res.tenants && res.tenants.length > 0) {
      dynamicTenants.value = res.tenants
    }
  } catch (err: any) {
    console.warn('Failed to load global stats:', err)
  }
}

// 利用可能スコープ一覧の取得
async function loadAvailableScopes() {
  try {
    const res = await client.fetchAvailableScopes()
    availableScopes.value = res || []
  } catch (err: any) {
    console.warn('Failed to load available scopes:', err)
  }
}

// 新規キーのスコープ操作
function addScopeToNewKey(scope: string) {
  const s = scope.trim()
  if (s && !newKeyForm.value.scopes.includes(s)) {
    newKeyForm.value.scopes.push(s)
  }
}

function removeScopeFromNewKey(scope: string) {
  newKeyForm.value.scopes = newKeyForm.value.scopes.filter((s) => s !== scope)
}

function toggleScopeInNewKey(scope: string) {
  if (newKeyForm.value.scopes.includes(scope)) {
    removeScopeFromNewKey(scope)
  } else {
    addScopeToNewKey(scope)
  }
}

function handleAddNewScope() {
  if (newScopeInput.value.trim()) {
    addScopeToNewKey(newScopeInput.value.trim())
    newScopeInput.value = ''
  }
}

// 編集キーのスコープ操作
function addScopeToEditKey(scope: string) {
  const s = scope.trim()
  if (s && !editKeyForm.value.scopes.includes(s)) {
    editKeyForm.value.scopes.push(s)
  }
}

function removeScopeFromEditKey(scope: string) {
  editKeyForm.value.scopes = editKeyForm.value.scopes.filter((s) => s !== scope)
}

function toggleScopeInEditKey(scope: string) {
  if (editKeyForm.value.scopes.includes(scope)) {
    removeScopeFromEditKey(scope)
  } else {
    addScopeToEditKey(scope)
  }
}

function handleAddEditScope() {
  if (editScopeInput.value.trim()) {
    addScopeToEditKey(editScopeInput.value.trim())
    editScopeInput.value = ''
  }
}

watch([selectedTenantFilter, selectedServiceFilter], () => {
  refreshKeys()
})

const isCreateKeyValid = computed(() => {
  const hasName = !!newKeyForm.value.name.trim()
  const hasService = !!newKeyForm.value.service_id?.trim()
  return hasName && hasService
})

function getTenantName(tenantId?: string): string {
  if (!tenantId) return 'サービス専用 (テナントなし)'
  const found = availableTenants.value.find((t) => t.id === tenantId)
  return found ? found.name : tenantId
}

// ページネーション状態
const pageSize = ref(50)
const currentCursor = ref<string | undefined>(undefined)
const nextCursor = ref<string | undefined>(undefined)
const cursorHistory = ref<string[]>([]) // ページ戻り履歴スタック

// データ読み込み (サーバーサイド フィルタ & カーソルページネーション)
async function loadAllKeys(cursor?: string) {
  loading.value = true
  errorMessage.value = null
  try {
    const tenantVal = selectedTenantFilter.value.trim()
    const targetTenant =
      tenantVal && tenantVal !== 'all'
        ? tenantVal
        : (props.tenantId || undefined)

    const serviceVal = selectedServiceFilter.value.trim()
    const targetService =
      serviceVal && serviceVal !== 'all' ? serviceVal : undefined

    const res = await client.fetchKeys({
      tenantId: targetTenant,
      serviceId: targetService,
      limit: pageSize.value,
      cursor
    })
    keys.value = res.keys
    nextCursor.value = res.nextCursor
    currentCursor.value = cursor
  } catch (err: any) {
    console.error('Failed to load Tollgate keys:', err)
    errorMessage.value = err.message || 'APIキー一覧の取得に失敗しました'
  } finally {
    loading.value = false
  }
}

function handleNextPage() {
  if (!nextCursor.value) return
  cursorHistory.value.push(currentCursor.value || '')
  loadAllKeys(nextCursor.value)
}

function handlePrevPage() {
  if (cursorHistory.value.length === 0) return
  const prev = cursorHistory.value.pop()
  loadAllKeys(prev || undefined)
}

function handlePageSizeChange() {
  refreshKeys()
}

// キー一覧の再読み込み (カーソルリセット)
function refreshKeys() {
  cursorHistory.value = []
  currentCursor.value = undefined
  nextCursor.value = undefined
  loadAllKeys()
}

// 全体更新 (統計 + キー一覧 + スコープ)
async function refreshAll() {
  cursorHistory.value = []
  currentCursor.value = undefined
  nextCursor.value = undefined
  await Promise.all([loadGlobalStats(), loadAllKeys(), loadAvailableScopes()])
}

onMounted(() => {
  if (props.tenantId) {
    newKeyForm.value.tenant_id = props.tenantId
  }
  loadGlobalStats()
  loadAllKeys()
  loadAvailableScopes()
})

// キー発行
function openCreateModal() {
  createError.value = null
  newScopeInput.value = ''
  if (props.tenantId) {
    newKeyForm.value.tenant_id = props.tenantId
  }
  showCreateModal.value = true
}

async function submitCreateKey() {
  createError.value = null
  if (!isCreateKeyValid.value) {
    createError.value = 'キー名称とサービス識別子 (service_id) を入力してください。'
    return
  }
  try {
    const res = await client.createKey(newKeyForm.value)
    newlyCreatedRawKey.value = res.raw_key
    newlyCreatedKeyName.value = res.key?.name || res.name || newKeyForm.value.name
    showCreateModal.value = false
    showRawKeyModal.value = true

    if (res.key) {
      keys.value.unshift(res.key)
    } else {
      await loadAllKeys()
    }
    loadGlobalStats()
    loadAvailableScopes()

    newKeyForm.value = {
      name: '',
      tenant_id: parsedTenants.value[0]?.id || '',
      service_id: '',
      scopes: [],
      rate_limit_rpm: 600,
      monthly_quota: 100000,
      expires_in: 2592000,
      allow_self_rotate: false
    }
  } catch (err: any) {
    console.error('Create key failed:', err)
    createError.value = err.message || 'APIキーの発行に失敗しました。'
  }
}

// 編集
function openEditModal(key: TollgateKey) {
  editingKey.value = key
  editKeyForm.value = {
    name: key.name,
    scopes: [...(key.scopes || [])],
    rate_limit_rpm: key.rate_limit_rpm || 600,
    monthly_quota: key.monthly_quota || 0,
    allow_self_rotate: !!key.allow_self_rotate,
    expires_in_mode: 'keep'
  }
  editScopeInput.value = ''
  showEditModal.value = true
}

async function submitUpdateKey() {
  if (!editingKey.value) return
  try {
    const payload: UpdateKeyInput = {
      name: editKeyForm.value.name.trim(),
      scopes: editKeyForm.value.scopes,
      rate_limit_rpm: Number(editKeyForm.value.rate_limit_rpm),
      monthly_quota: Number(editKeyForm.value.monthly_quota),
      allow_self_rotate: editKeyForm.value.allow_self_rotate
    }
    if (editKeyForm.value.expires_in_mode !== 'keep') {
      payload.expires_in = Number(editKeyForm.value.expires_in_mode)
    }

    const updated = await client.updateKey(
      editingKey.value.key_id,
      payload,
      editingKey.value.tenant_id
    )
    const idx = keys.value.findIndex((k) => k.key_id === editingKey.value?.key_id)
    if (idx !== -1 && updated) {
      keys.value[idx] = updated
    }
    showEditModal.value = false
    editingKey.value = null
    loadGlobalStats()
    loadAvailableScopes()
  } catch (err: any) {
    alert(err.message || 'APIキーの更新に失敗しました')
  }
}

// 操作
async function handleSuspend(key: TollgateKey) {
  if (!confirm(`APIキー「${key.name}」を一時停止しますか？`)) return
  try {
    await client.suspendKey(key.key_id, key.tenant_id)
    key.status = 'suspended'
    key.is_active = false
    loadGlobalStats()
  } catch (err: any) {
    alert(err.message || '一時停止に失敗しました')
  }
}

async function handleResume(key: TollgateKey) {
  try {
    await client.resumeKey(key.key_id, key.tenant_id)
    key.status = 'active'
    key.is_active = true
    loadGlobalStats()
  } catch (err: any) {
    alert(err.message || '再開に失敗しました')
  }
}

async function handleRotate(key: TollgateKey) {
  if (
    !confirm(
      `APIキー「${key.name}」をローテーションしますか？\n（旧キーは24時間の猶予期間後に無効化されます）`
    )
  )
    return
  try {
    const res = await client.rotateKey(key.key_id, 24, key.tenant_id)
    newlyCreatedRawKey.value = res.new_raw_key
    newlyCreatedKeyName.value = `${key.name} (新ローテーションキー)`
    showRawKeyModal.value = true
    await refreshAll()
  } catch (err: any) {
    alert(err.message || 'ローテーションに失敗しました')
  }
}

async function handleDelete(key: TollgateKey) {
  if (!confirm(`APIキー「${key.name}」を完全に削除しますか？\nこの操作は取り消せません。`)) return
  try {
    await client.deleteKey(key.key_id, key.tenant_id)
    await refreshAll()
  } catch (err: any) {
    alert(err.message || '削除に失敗しました')
  }
}

// 単体検証
async function runVerify() {
  if (!verifyInputKey.value.trim()) return
  isVerifying.value = true
  verifyResult.value = null
  try {
    verifyResult.value = await client.verifyKey(
      verifyInputKey.value.trim(),
      verifyInputScope.value
    )
  } catch (err: any) {
    verifyResult.value = { valid: false, reason: err.message }
  } finally {
    isVerifying.value = false
  }
}

async function runSelfLookup() {
  const raw = verifyInputKey.value.trim()
  if (!raw) return
  isSelfActionRunning.value = true
  selfKeyInfo.value = null
  selfRevokeResult.value = null
  selfServiceError.value = null
  try {
    selfKeyInfo.value = await client.getSelfKey(raw)
  } catch (err: any) {
    selfServiceError.value = err.message || '自己キー情報の取得に失敗しました'
  } finally {
    isSelfActionRunning.value = false
  }
}

async function runSelfRotate() {
  const raw = verifyInputKey.value.trim()
  if (!raw) return
  if (!confirm('入力された API キー自身でセルフ・ローテーションを実行しますか？\n（allow_self_rotate が有効な active キーのみ実行できます）')) return
  isSelfActionRunning.value = true
  selfKeyInfo.value = null
  selfRevokeResult.value = null
  selfServiceError.value = null
  try {
    const res = await client.selfRotateKey(raw, 24)
    newlyCreatedRawKey.value = res.new_raw_key
    newlyCreatedKeyName.value = `Self-Rotated Key (${res.key_prefix}...)`
    showRawKeyModal.value = true
    await refreshAll()
  } catch (err: any) {
    selfServiceError.value = err.message || 'セルフ・ローテーションに失敗しました'
  } finally {
    isSelfActionRunning.value = false
  }
}

async function runSelfRevoke() {
  const raw = verifyInputKey.value.trim()
  if (!raw) return
  if (!confirm('入力されたローテーション中の旧 API キー（rotating）を即時失効（revoked）させますか？\nこの操作は取り消せません。')) return
  isSelfActionRunning.value = true
  selfKeyInfo.value = null
  selfRevokeResult.value = null
  selfServiceError.value = null
  try {
    selfRevokeResult.value = await client.selfRevokeKey(raw)
    await refreshAll()
  } catch (err: any) {
    selfServiceError.value = err.message || '自己失効に失敗しました'
  } finally {
    isSelfActionRunning.value = false
  }
}

function formatExpiresAt(expiresAt?: number): string {
  if (!expiresAt) return '無期限'
  return new Date(expiresAt * 1000).toLocaleString('ja-JP')
}

function formatIsoDate(iso?: string): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleString('ja-JP')
}

function isKeyExpired(expiresAt?: number): boolean {
  if (!expiresAt) return false
  return expiresAt * 1000 < Date.now()
}

function copyRawKey() {
  navigator.clipboard.writeText(newlyCreatedRawKey.value)
  copySuccess.value = true
  setTimeout(() => {
    copySuccess.value = false
  }, 2000)
}
</script>

<template>
  <div class="tollgate-root min-h-[600px] w-full bg-slate-950 text-slate-100 p-4 sm:p-6 lg:p-8 font-sans antialiased space-y-8 rounded-2xl border border-slate-800/80 shadow-2xl">
    
    <!-- ページヘッダー -->
    <div v-if="!embedded" class="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-800">
      <div class="flex items-center gap-3">
        <div class="w-12 h-12 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400 shadow-inner">
          <KeyRound class="w-6 h-6" />
        </div>
        <div>
          <div class="flex items-center gap-2">
            <h1 class="text-xl sm:text-2xl font-black tracking-tight text-white">{{ title }}</h1>
            <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-cyan-950 text-cyan-400 border border-cyan-800/60">
              Active Gateway
            </span>
          </div>
          <p class="text-xs sm:text-sm text-slate-400 mt-1">
            マルチテナント API キー発行・クォータ上限・レートリミット (RPM)・Graceful ローテーション統制
          </p>
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-3">
        <!-- エンドポイント状態バッジ (クリックで設定モーダルを開く) -->
        <button
          @click="openSettingsModal"
          class="group flex items-center gap-2 px-3 py-2 bg-slate-900/90 hover:bg-slate-800 text-slate-300 hover:text-white rounded-xl border border-slate-700/80 text-xs font-medium transition-all cursor-pointer shadow-sm"
          title="接続エンドポイント設定を開く"
        >
          <Server class="w-3.5 h-3.5 text-cyan-400 group-hover:scale-110 transition-transform" />
          <span class="text-slate-400 font-mono text-[11px]">
            {{ currentApiBaseUrl || '(同一ホスト/プロキシ)' }}
          </span>
          <span
            v-if="isCustomizedEndpoint"
            class="px-1.5 py-0.5 text-[9px] font-bold rounded bg-amber-500/20 text-amber-300 border border-amber-500/30"
          >
            カスタム
          </span>
          <Settings class="w-3.5 h-3.5 text-slate-400 group-hover:text-cyan-400 transition-colors ml-0.5" />
        </button>

        <button
          @click="openCreateModal"
          class="px-4 py-2.5 bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 shadow-lg shadow-cyan-600/30 transition-all active:scale-95 cursor-pointer"
        >
          <Plus class="w-4 h-4" />
          <span>新規 API キー発行</span>
        </button>

        <button
          @click="refreshAll"
          :disabled="loading"
          class="p-2.5 bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white rounded-xl border border-slate-700 transition-colors cursor-pointer"
          title="最新の全社統計とキー一覧を再取得"
        >
          <RefreshCw class="w-4 h-4" :class="{ 'animate-spin': loading }" />
        </button>
      </div>
    </div>

    <!-- エラーメッセージ通知 -->
    <div v-if="errorMessage" class="p-4 bg-rose-950/40 border border-rose-800/80 rounded-2xl flex items-center gap-3 text-rose-300 text-xs sm:text-sm">
      <AlertCircle class="w-5 h-5 text-rose-400 shrink-0" />
      <span class="flex-1">{{ errorMessage }}</span>
      <button @click="refreshAll" class="underline font-bold hover:text-rose-100">再試行</button>
    </div>

    <!-- 4大メトリクスカード (システム全体の確定総数を常に表示) -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <div class="bg-slate-900/80 p-5 rounded-2xl border border-slate-800 shadow-lg relative overflow-hidden group hover:border-cyan-500/30 transition-all">
        <div class="flex items-center justify-between">
          <span class="text-xs font-bold uppercase tracking-wider text-slate-400">登録済みキー総数</span>
          <div class="p-2 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
            <KeyRound class="w-4 h-4" />
          </div>
        </div>
        <div class="mt-3 flex items-baseline gap-2">
          <span class="text-2xl sm:text-3xl font-black text-white">{{ globalStats.total_keys }}</span>
          <span class="text-xs text-slate-500 font-medium">Keys</span>
        </div>
        <p class="mt-1 text-[11px] text-slate-400">システム全社確定キー総数</p>
      </div>

      <div class="bg-slate-900/80 p-5 rounded-2xl border border-slate-800 shadow-lg relative overflow-hidden group hover:border-emerald-500/30 transition-all">
        <div class="flex items-center justify-between">
          <span class="text-xs font-bold uppercase tracking-wider text-slate-400">有効稼働中キー</span>
          <div class="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <ShieldCheck class="w-4 h-4" />
          </div>
        </div>
        <div class="mt-3 flex items-baseline gap-2">
          <span class="text-2xl sm:text-3xl font-black text-emerald-400">{{ globalStats.active_keys }}</span>
          <span class="text-xs text-slate-500 font-medium">Keys</span>
        </div>
        <p class="mt-1 text-[11px] text-slate-400">アクティブ認可トラフィック</p>
      </div>

      <div class="bg-slate-900/80 p-5 rounded-2xl border border-slate-800 shadow-lg relative overflow-hidden group hover:border-indigo-500/30 transition-all">
        <div class="flex items-center justify-between">
          <span class="text-xs font-bold uppercase tracking-wider text-slate-400">当月リクエスト総利用</span>
          <div class="p-2 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
            <RefreshCw class="w-4 h-4" />
          </div>
        </div>
        <div class="mt-3 flex items-baseline gap-2">
          <span class="text-2xl sm:text-3xl font-black text-indigo-400">{{ globalStats.total_monthly_usage.toLocaleString() }}</span>
          <span class="text-xs text-slate-500 font-medium">req</span>
        </div>
        <p class="mt-1 text-[11px] text-slate-400">全社累計消費リクエスト数</p>
      </div>

      <div class="bg-slate-900/80 p-5 rounded-2xl border border-slate-800 shadow-lg relative overflow-hidden group hover:border-amber-500/30 transition-all">
        <div class="flex items-center justify-between">
          <span class="text-xs font-bold uppercase tracking-wider text-slate-400">ローテーション移行中</span>
          <div class="p-2 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
            <RotateCw class="w-4 h-4" />
          </div>
        </div>
        <div class="mt-3 flex items-baseline gap-2">
          <span class="text-2xl sm:text-3xl font-black text-amber-400">{{ globalStats.rotating_keys }}</span>
          <span class="text-xs text-slate-500 font-medium">Keys</span>
        </div>
        <p class="mt-1 text-[11px] text-slate-400">Grace Period 猶予中 (24h)</p>
      </div>
    </div>

    <!-- タブ切り替え -->
    <div class="flex items-center gap-2 border-b border-slate-800">
      <button
        @click="activeTab = 'keys'"
        class="pb-3 px-4 text-xs sm:text-sm font-bold border-b-2 flex items-center gap-2 transition-colors cursor-pointer"
        :class="activeTab === 'keys' ? 'border-cyan-500 text-cyan-400' : 'border-transparent text-slate-400 hover:text-slate-200'"
      >
        <KeyRound class="w-4 h-4" />
        <span>API キー管理</span>
        <span class="px-2 py-0.5 rounded-full text-[10px] bg-slate-800 text-slate-300 font-medium">
          表示中 {{ keys.length }}
        </span>
      </button>

      <button
        @click="activeTab = 'system'"
        class="pb-3 px-4 text-xs sm:text-sm font-bold border-b-2 flex items-center gap-2 transition-colors cursor-pointer"
        :class="activeTab === 'system' ? 'border-cyan-500 text-cyan-400' : 'border-transparent text-slate-400 hover:text-slate-200'"
      >
        <Sliders class="w-4 h-4" />
        <span>システム構成 &amp; ルーティング</span>
      </button>
    </div>


    <ApiKeysTab v-if="activeTab === 'keys'" :filtered-keys="filteredKeys" :loading="loading"
      v-model:selected-tenant-filter="selectedTenantFilter" v-model:selected-service-filter="selectedServiceFilter"
      :available-services="availableServices" :available-tenants="availableTenants" :cursor-history="cursorHistory" :next-cursor="nextCursor"
      v-model:page-size="pageSize" v-model:verify-input-key="verifyInputKey" v-model:verify-input-scope="verifyInputScope"
      :verify-result="verifyResult" :is-verifying="isVerifying" :self-key-info="selfKeyInfo" :self-revoke-result="selfRevokeResult"
      :self-service-error="selfServiceError" :is-self-action-running="isSelfActionRunning" @refresh-all="refreshAll"
      @next-page="handleNextPage" @prev-page="handlePrevPage" @page-size-change="handlePageSizeChange" @edit="openEditModal"
      @suspend="handleSuspend" @resume="handleResume" @rotate="handleRotate" @delete="handleDelete" @verify="runVerify"
      @self-lookup="runSelfLookup" @self-rotate="runSelfRotate" @self-revoke="runSelfRevoke" />
    <SystemOverviewTab v-if="activeTab === 'system'" :available-scopes="availableScopes" />
    <CreateKeyModal :open="showCreateModal" v-model:form="newKeyForm" v-model:scope-input="newScopeInput" :available-services="availableServices"
      :available-tenants="availableTenants" :available-scopes="availableScopes" :create-error="createError" @close="showCreateModal = false" @submit="submitCreateKey" />
    <RawKeyModal :open="showRawKeyModal" :raw-key="newlyCreatedRawKey" :key-name="newlyCreatedKeyName" :copy-success="copySuccess" @copy="copyRawKey" @close="showRawKeyModal = false" />
    <EditKeyModal :open="showEditModal" :editing-key="editingKey" v-model:form="editKeyForm" v-model:scope-input="editScopeInput" :available-scopes="availableScopes" @close="showEditModal = false" @submit="submitUpdateKey" />
    <ConnectionSettingsModal :open="showSettingsModal" v-model:settings-form="settingsForm" :testing-connection="testingConnection" :test-result="testResult" :is-customized-endpoint="isCustomizedEndpoint" :default-env-base-url="defaultEnvBaseUrl" :default-env-admin-token="defaultEnvAdminToken" @close="showSettingsModal = false" @test="runConnectionTest" @reset="resetSettings" @save="saveSettings" />
  </div>
</template>

<style>
@import '../styles/main.css';
</style>
