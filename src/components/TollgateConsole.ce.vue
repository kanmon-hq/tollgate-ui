<script setup lang="ts">
import { ref, onMounted, computed, watch } from 'vue'
import { KeyRound, ShieldCheck, Plus, RefreshCw, RotateCw, Sliders } from '@lucide/vue'
import {
  KanmonButton,
  KanmonConsoleShell,
  KanmonFormModal,
  formatUnixTimestamp,
  isUnixExpired,
  parseTenantsJson,
  useKanmonAction,
  useKanmonAlert,
  useKanmonConnection
} from '@kanmon-hq/kanmon-ui'
import type {
  KanmonConnectionField,
  KanmonFormFieldSchema,
  KanmonStatItem,
  KanmonTagSuggestion
} from '@kanmon-hq/kanmon-ui'
import ApiKeysTab from './ApiKeysTab.vue'
import SystemOverviewTab from './SystemOverviewTab.vue'
import RawKeyModal from './RawKeyModal.vue'
import { TollgateApiClient } from '../api/client'
import { getDefaultApiBaseUrl, getDefaultAdminToken, getDefaultTenantsJson } from '../config'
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

const alert = useKanmonAlert()
const action = useKanmonAction(alert)
const client = new TollgateApiClient({ tenantId: props.tenantId })

const connection = useKanmonConnection({
  storagePrefix: 'tollgate_ui_',
  fields: {
    apiBaseUrl: { storageKey: 'api_base_url', prop: () => props.apiBaseUrl, defaultValue: getDefaultApiBaseUrl() },
    adminToken: { storageKey: 'admin_token', prop: () => props.adminToken, defaultValue: getDefaultAdminToken() }
  },
  async onApply(vals) {
    client.setBaseUrl(vals.apiBaseUrl)
    client.setAdminToken(vals.adminToken)
    await refreshAll()
  },
  async onTest(vals) {
    const temp = new TollgateApiClient({
      baseUrl: vals.apiBaseUrl,
      adminToken: vals.adminToken,
      tenantId: props.tenantId
    })
    const health = await temp.checkHealth()
    let message = `接続成功: ${health.service || 'Tollgate'} (${health.status})`
    if (vals.adminToken) {
      try {
        await temp.fetchKeys(props.tenantId || parsedTenants.value[0]?.id)
        message += ' — 管理者認証 OK'
      } catch (authErr: unknown) {
        message += ` — 警告: 管理者認証エラー (${authErr instanceof Error ? authErr.message : String(authErr)})`
      }
    }
    return { ok: true, message, service: health.service }
  }
})

client.setBaseUrl(connection.values.apiBaseUrl)
client.setAdminToken(connection.values.adminToken)

watch(() => props.tenantId, (tid) => client.setTenantId(tid))

const connectionFields = computed<KanmonConnectionField[]>(() => [
  {
    key: 'apiBaseUrl',
    label: 'API Base URL',
    placeholder: getDefaultApiBaseUrl() || '例: http://localhost:8080 (空で同一オリジン)',
    description: '空文字の場合は同一オリジン / リバースプロキシ経由で接続します。'
  },
  {
    key: 'adminToken',
    label: '管理者シークレット / トークン',
    type: 'password',
    placeholder: 'X-Admin-Secret / Bearer トークン',
    hint: connection.values.adminToken ? '設定済' : '未設定'
  }
])

const explicitTenants = computed<TenantOption[]>(() =>
  parseTenantsJson(props.tenantsJson, getDefaultTenantsJson())
)

const keys = ref<TollgateKey[]>([])
const activeTab = ref('keys')
const tabs = computed(() => [
  { id: 'keys', label: 'API キー管理', icon: KeyRound, badge: keys.value.length },
  { id: 'system', label: 'システム構成 & ルーティング', icon: Sliders }
])

const selectedTenantFilter = ref('')
const selectedServiceFilter = ref('')
const dynamicServices = ref<string[]>([])
const dynamicTenants = ref<string[]>([])

const parsedTenants = computed<TenantOption[]>(() => {
  const map = new Map<string, string>()
  for (const t of explicitTenants.value) map.set(t.id, t.name)
  for (const k of keys.value) {
    if (k.tenant_id && !map.has(k.tenant_id)) map.set(k.tenant_id, k.tenant_id)
  }
  return Array.from(map.entries()).map(([id, name]) => ({ id, name }))
})

const availableTenants = computed<TenantOption[]>(() => {
  const map = new Map<string, string>()
  for (const t of parsedTenants.value) map.set(t.id, t.name)
  for (const tid of dynamicTenants.value) {
    if (!map.has(tid)) map.set(tid, tid)
  }
  return Array.from(map.entries()).map(([id, name]) => ({ id, name }))
})

const availableServices = computed(() => {
  const set = new Set<string>(dynamicServices.value)
  for (const k of keys.value) {
    if (k.service_id) set.add(k.service_id)
  }
  return Array.from(set).sort()
})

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
const availableScopes = ref<ScopeItem[]>([])

function createEmptyKeyForm(): CreateKeyInput {
  return {
    name: '',
    tenant_id: props.tenantId || parsedTenants.value[0]?.id || '',
    service_id: '',
    scopes: [],
    rate_limit_rpm: 600,
    monthly_quota: 100000,
    expires_in: 2592000,
    allow_self_rotate: false
  }
}

const newKeyForm = ref<CreateKeyInput>(createEmptyKeyForm())
const createError = ref<string | null>(null)

const scopeSuggestions = computed<KanmonTagSuggestion[]>(() =>
  availableScopes.value.map((item) => ({
    value: item.scope,
    meta: item.path ? `${item.method || '*'} ${item.path}` : undefined,
    description: item.description ? `${item.scope} - ${item.description}` : item.scope
  }))
)

const createKeyFields = computed<KanmonFormFieldSchema[]>(() => [
  { key: 'name', label: 'キー名称', required: true, placeholder: '例: AI Engine Production Key' },
  {
    key: 'service_id',
    label: 'サービス ID',
    required: true,
    half: true,
    placeholder: '例: billing-svc (必須)',
    datalist: availableServices.value.map((s) => ({ value: s }))
  },
  {
    key: 'tenant_id',
    label: 'テナント ID',
    hint: '任意',
    half: true,
    placeholder: '未指定時はサービス専用キー',
    datalist: availableTenants.value.map((t) => ({ value: t.id, label: t.name !== t.id ? `${t.name} (${t.id})` : t.name }))
  },
  {
    key: 'scopes',
    label: '許可スコープ (Scopes)',
    type: 'tags',
    accent: 'cyan',
    hint: '例: billing:*, billing:admin, billing:read',
    placeholder: 'カスタムスコープを入力して Enter または追加',
    emptyText: 'スコープが設定されていません (未指定時は制限なし)',
    suggestionsLabel: '利用可能スコープ (クリックでトグル追加/解除)',
    suggestions: scopeSuggestions.value
  },
  { key: 'rate_limit_rpm', label: 'レートリミット (RPM)', type: 'number', min: 0, half: true },
  { key: 'monthly_quota', label: '月間クォータ (0 = 無制限)', type: 'number', min: 0, half: true },
  {
    key: 'expires_in',
    label: '有効期限 (Expires In)',
    type: 'select',
    half: true,
    options: [
      { value: 0, label: '無期限' },
      { value: 604800, label: '7日間' },
      { value: 2592000, label: '30日間' },
      { value: 7776000, label: '90日間' },
      { value: 31536000, label: '365日間' }
    ]
  },
  {
    key: 'allow_self_rotate',
    label: 'セルフ・ローテーション許可',
    type: 'checkbox',
    checkboxCard: true,
    half: true,
    checkboxDescription: '現行キー自身での /v1/keys/self/rotate 実行を許可'
  }
])

const editKeyFields = computed<KanmonFormFieldSchema[]>(() => [
  { key: 'name', label: 'キー名称' },
  {
    key: 'scopes',
    label: '許可スコープ (Scopes)',
    type: 'tags',
    accent: 'cyan',
    hint: '例: billing:*, billing:admin, billing:read',
    placeholder: 'カスタムスコープを入力して Enter または追加',
    emptyText: 'スコープが設定されていません (制限なし)',
    suggestionsLabel: '利用可能スコープ (クリックでトグル追加/解除)',
    suggestions: scopeSuggestions.value
  },
  { key: 'rate_limit_rpm', label: 'レートリミット (RPM)', type: 'number', min: 0, half: true },
  { key: 'monthly_quota', label: '月間クォータ (0 = 無制限)', type: 'number', min: 0, half: true },
  {
    key: 'expires_in_mode',
    label: '有効期限の変更',
    type: 'select',
    hint: editingKey.value ? `現在: ${formatUnixTimestamp(editingKey.value.expires_at)}` : undefined,
    hintTone: editingKey.value && isUnixExpired(editingKey.value.expires_at) ? 'rose' : 'neutral',
    options: [
      { value: 'keep', label: '変更しない' },
      { value: '0', label: '無期限に変更' },
      { value: '604800', label: '今から 7日間に設定' },
      { value: '2592000', label: '今から 30日間に設定' },
      { value: '7776000', label: '今から 90日間に設定' },
      { value: '31536000', label: '今から 365日間に設定' }
    ]
  },
  {
    key: 'allow_self_rotate',
    label: 'セルフ・ローテーション許可 (allow_self_rotate)',
    type: 'checkbox',
    checkboxCard: true,
    checkboxDescription: '有効にすると、このキー自身の Bearer トークンで /v1/keys/self/rotate を実行可能になります'
  }
])

const consoleStats = computed<KanmonStatItem[]>(() => [
  { label: '登録済みキー総数', value: globalStats.value.total_keys, unit: 'Keys', description: 'システム全社確定キー総数', accent: 'cyan', icon: KeyRound },
  { label: '有効稼働中キー', value: globalStats.value.active_keys, unit: 'Keys', description: 'アクティブ認可トラフィック', accent: 'emerald', icon: ShieldCheck },
  { label: '当月リクエスト総利用', value: globalStats.value.total_monthly_usage.toLocaleString(), unit: 'req', description: '全社累計消費リクエスト数', accent: 'indigo', icon: RefreshCw },
  { label: 'ローテーション移行中', value: globalStats.value.rotating_keys, unit: 'Keys', description: 'Grace Period 猶予中 (24h)', accent: 'amber', icon: RotateCw }
])

const verifyInputKey = ref('')
const verifyInputScope = ref('ai:*')
const verifyResult = ref<VerifyKeyResult | null>(null)
const isVerifying = ref(false)
const selfKeyInfo = ref<TollgateKey | null>(null)
const selfRevokeResult = ref<SelfRevokeKeyOutput | null>(null)
const selfServiceError = ref<string | null>(null)
const isSelfActionRunning = ref(false)

const globalStats = ref<KeyStats>({
  total_keys: 0,
  active_keys: 0,
  total_monthly_usage: 0,
  rotating_keys: 0,
  services: [],
  tenants: []
})

async function loadGlobalStats() {
  try {
    const res = await client.fetchStats()
    globalStats.value = res
    if (res.services?.length) dynamicServices.value = res.services
    if (res.tenants?.length) dynamicTenants.value = res.tenants
  } catch (err) {
    console.warn('Failed to load global stats:', err)
  }
}

async function loadAvailableScopes() {
  try {
    availableScopes.value = (await client.fetchAvailableScopes()) || []
  } catch (err) {
    console.warn('Failed to load available scopes:', err)
  }
}

const pageSize = ref(50)
const currentCursor = ref<string | undefined>(undefined)
const nextCursor = ref<string | undefined>(undefined)
const cursorHistory = ref<string[]>([])

async function loadAllKeys(cursor?: string) {
  alert.clear()
  await action.run(
    async () => {
      const tenantVal = selectedTenantFilter.value.trim()
      const serviceVal = selectedServiceFilter.value.trim()
      const res = await client.fetchKeys({
        tenantId: tenantVal && tenantVal !== 'all' ? tenantVal : (props.tenantId || undefined),
        serviceId: serviceVal && serviceVal !== 'all' ? serviceVal : undefined,
        limit: pageSize.value,
        cursor
      })
      keys.value = res.keys
      nextCursor.value = res.nextCursor
      currentCursor.value = cursor
    },
    { errorPrefix: 'APIキー一覧の取得に失敗しました', retryable: true }
  )
}

function handleNextPage() {
  if (!nextCursor.value) return
  cursorHistory.value.push(currentCursor.value || '')
  loadAllKeys(nextCursor.value)
}

function handlePrevPage() {
  if (cursorHistory.value.length === 0) return
  loadAllKeys(cursorHistory.value.pop() || undefined)
}

function refreshKeys() {
  cursorHistory.value = []
  currentCursor.value = undefined
  nextCursor.value = undefined
  loadAllKeys()
}

async function refreshAll() {
  cursorHistory.value = []
  currentCursor.value = undefined
  nextCursor.value = undefined
  await Promise.all([loadGlobalStats(), loadAllKeys(), loadAvailableScopes()])
}

watch([selectedTenantFilter, selectedServiceFilter], refreshKeys)

onMounted(() => {
  if (props.tenantId) newKeyForm.value.tenant_id = props.tenantId
  refreshAll()
})

function openCreateModal() {
  createError.value = null
  if (props.tenantId) newKeyForm.value.tenant_id = props.tenantId
  showCreateModal.value = true
}

async function submitCreateKey() {
  createError.value = null
  if (!newKeyForm.value.name.trim() || !newKeyForm.value.service_id?.trim()) {
    createError.value = 'キー名称とサービス識別子 (service_id) を入力してください。'
    return
  }
  try {
    const res = await client.createKey(newKeyForm.value)
    newlyCreatedRawKey.value = res.raw_key
    newlyCreatedKeyName.value = res.key?.name || res.name || newKeyForm.value.name
    showCreateModal.value = false
    showRawKeyModal.value = true
    if (res.key) keys.value.unshift(res.key)
    else await loadAllKeys()
    loadGlobalStats()
    loadAvailableScopes()
    newKeyForm.value = createEmptyKeyForm()
  } catch (err: unknown) {
    createError.value = err instanceof Error ? err.message : 'APIキーの発行に失敗しました。'
  }
}

function openEditModal(key: TollgateKey) {
  editingKey.value = key
  editKeyForm.value = {
    name: key.name,
    scopes: [...(key.scopes || [])],
    rate_limit_rpm: key.rate_limit_rpm || 600,
    monthly_quota: key.monthly_quota || 0,
    allow_self_rotate: Boolean(key.allow_self_rotate),
    expires_in_mode: 'keep'
  }
  showEditModal.value = true
}

async function submitUpdateKey() {
  if (!editingKey.value) return
  const target = editingKey.value
  const payload: UpdateKeyInput = {
    name: editKeyForm.value.name.trim(),
    scopes: editKeyForm.value.scopes,
    rate_limit_rpm: Number(editKeyForm.value.rate_limit_rpm),
    monthly_quota: Number(editKeyForm.value.monthly_quota),
    allow_self_rotate: editKeyForm.value.allow_self_rotate,
    ...(editKeyForm.value.expires_in_mode !== 'keep'
      ? { expires_in: Number(editKeyForm.value.expires_in_mode) }
      : {})
  }
  await action.run(() => client.updateKey(target.key_id, payload, target.tenant_id), {
    successMessage: `API キー「${payload.name}」を更新しました。`,
    errorPrefix: 'APIキーの更新に失敗しました',
    onSuccess(updated) {
      const idx = keys.value.findIndex((k) => k.key_id === target.key_id)
      if (idx !== -1 && updated) keys.value[idx] = updated
      showEditModal.value = false
      editingKey.value = null
      loadGlobalStats()
      loadAvailableScopes()
    }
  })
}

async function handleSuspend(key: TollgateKey) {
  await action.run(() => client.suspendKey(key.key_id, key.tenant_id), {
    confirmMessage: `APIキー「${key.name}」を一時停止しますか？`,
    successMessage: `APIキー「${key.name}」を一時停止しました。`,
    errorPrefix: '一時停止に失敗しました',
    onSuccess() {
      key.status = 'suspended'
      key.is_active = false
      loadGlobalStats()
    }
  })
}

async function handleResume(key: TollgateKey) {
  await action.run(() => client.resumeKey(key.key_id, key.tenant_id), {
    successMessage: `APIキー「${key.name}」を再開しました。`,
    errorPrefix: '再開に失敗しました',
    onSuccess() {
      key.status = 'active'
      key.is_active = true
      loadGlobalStats()
    }
  })
}

async function handleRotate(key: TollgateKey) {
  await action.run(() => client.rotateKey(key.key_id, 24, key.tenant_id), {
    confirmMessage: `APIキー「${key.name}」をローテーションしますか？\n（旧キーは24時間の猶予期間後に無効化されます）`,
    errorPrefix: 'ローテーションに失敗しました',
    async onSuccess(res) {
      newlyCreatedRawKey.value = res.new_raw_key
      newlyCreatedKeyName.value = `${key.name} (新ローテーションキー)`
      showRawKeyModal.value = true
      await refreshAll()
    }
  })
}

async function handleDelete(key: TollgateKey) {
  await action.run(() => client.deleteKey(key.key_id, key.tenant_id), {
    confirmMessage: `APIキー「${key.name}」を完全に削除しますか？\nこの操作は取り消せません。`,
    successMessage: `APIキー「${key.name}」を削除しました。`,
    errorPrefix: '削除に失敗しました',
    onSuccess: () => refreshAll()
  })
}

async function runVerify() {
  if (!verifyInputKey.value.trim()) return
  isVerifying.value = true
  verifyResult.value = null
  try {
    verifyResult.value = await client.verifyKey(verifyInputKey.value.trim(), verifyInputScope.value)
  } catch (err: unknown) {
    verifyResult.value = { valid: false, reason: err instanceof Error ? err.message : String(err) }
  } finally {
    isVerifying.value = false
  }
}

async function runSelfAction(fn: (raw: string) => Promise<void>, confirmMsg?: string) {
  const raw = verifyInputKey.value.trim()
  if (!raw) return
  if (confirmMsg && !confirm(confirmMsg)) return
  isSelfActionRunning.value = true
  selfKeyInfo.value = null
  selfRevokeResult.value = null
  selfServiceError.value = null
  try {
    await fn(raw)
  } catch (err: unknown) {
    selfServiceError.value = err instanceof Error ? err.message : String(err)
  } finally {
    isSelfActionRunning.value = false
  }
}

const runSelfLookup = () => runSelfAction(async (raw) => {
  selfKeyInfo.value = await client.getSelfKey(raw)
})

const runSelfRotate = () => runSelfAction(async (raw) => {
  const res = await client.selfRotateKey(raw, 24)
  newlyCreatedRawKey.value = res.new_raw_key
  newlyCreatedKeyName.value = `Self-Rotated Key (${res.key_prefix}...)`
  showRawKeyModal.value = true
  await refreshAll()
}, '入力された API キー自身でセルフ・ローテーションを実行しますか？\n（allow_self_rotate が有効な active キーのみ実行できます）')

const runSelfRevoke = () => runSelfAction(async (raw) => {
  selfRevokeResult.value = await client.selfRevokeKey(raw)
  await refreshAll()
}, '入力されたローテーション中の旧 API キー（rotating）を即時失効（revoked）させますか？\nこの操作は取り消せません。')
</script>

<template>
  <KanmonConsoleShell
    v-model:active-tab="activeTab"
    :title="title"
    subtitle="マルチテナント API キー発行・クォータ上限・レートリミット (RPM)・Graceful ローテーション統制"
    badge="Active Gateway"
    accent="cyan"
    :embedded="embedded"
    :loading="action.isLoading.value"
    :tabs="tabs"
    :stats="consoleStats"
    :alert="alert.alert.value"
    :connection="connection"
    :connection-fields="connectionFields"
    connection-title="Tollgate 接続先設定"
    connection-subtitle="API Base URL と管理者トークンを設定します"
    @refresh="refreshAll"
    @dismiss-alert="alert.clear"
    @retry-alert="refreshAll"
    @connection-saved="alert.success('接続先設定を更新しました。')"
    @connection-reset="alert.success('接続先設定を初期値に戻しました。')"
  >
    <template #icon><KeyRound class="w-6 h-6" /></template>

    <template #header-actions>
      <KanmonButton variant="primary" @click="openCreateModal">
        <Plus class="w-4 h-4" />
        <span>新規 API キー発行</span>
      </KanmonButton>
    </template>

    <ApiKeysTab
      v-if="activeTab === 'keys'"
      v-model:selected-tenant-filter="selectedTenantFilter"
      v-model:selected-service-filter="selectedServiceFilter"
      v-model:page-size="pageSize"
      v-model:verify-input-key="verifyInputKey"
      v-model:verify-input-scope="verifyInputScope"
      :filtered-keys="keys"
      :loading="action.isLoading.value"
      :available-services="availableServices"
      :available-tenants="availableTenants"
      :cursor-history="cursorHistory"
      :next-cursor="nextCursor"
      :verify-result="verifyResult"
      :is-verifying="isVerifying"
      :self-key-info="selfKeyInfo"
      :self-revoke-result="selfRevokeResult"
      :self-service-error="selfServiceError"
      :is-self-action-running="isSelfActionRunning"
      @refresh-all="refreshAll"
      @next-page="handleNextPage"
      @prev-page="handlePrevPage"
      @page-size-change="refreshKeys"
      @edit="openEditModal"
      @suspend="handleSuspend"
      @resume="handleResume"
      @rotate="handleRotate"
      @delete="handleDelete"
      @verify="runVerify"
      @self-lookup="runSelfLookup"
      @self-rotate="runSelfRotate"
      @self-revoke="runSelfRevoke"
    />

    <SystemOverviewTab v-if="activeTab === 'system'" :available-scopes="availableScopes" />

    <KanmonFormModal
      v-model:values="newKeyForm"
      :open="showCreateModal"
      title="新規 API キー発行"
      :fields="createKeyFields"
      :error="createError"
      submit-label="発行する"
      @close="showCreateModal = false"
      @submit="submitCreateKey"
    >
      <template #icon><KeyRound class="w-4 h-4 text-cyan-400" /></template>
    </KanmonFormModal>

    <RawKeyModal
      :open="showRawKeyModal"
      :raw-key="newlyCreatedRawKey"
      :key-name="newlyCreatedKeyName"
      @close="showRawKeyModal = false"
    />

    <KanmonFormModal
      v-model:values="editKeyForm"
      :open="showEditModal && !!editingKey"
      title="API キー設定の更新"
      :fields="editKeyFields"
      submit-label="更新を保存"
      @close="showEditModal = false"
      @submit="submitUpdateKey"
    />
  </KanmonConsoleShell>
</template>

<style>
@import '../styles/main.css';
</style>
