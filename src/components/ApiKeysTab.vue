<script setup lang="ts">
import { Building2, CheckCircle2, ChevronLeft, ChevronRight, Cpu, Edit2, KeyRound, Pause, Play, RefreshCw, RotateCw, ShieldCheck, Trash2, X, XCircle } from '@lucide/vue'
import { computed, toRefs } from 'vue'
import type { SelfRevokeKeyOutput, TenantOption, TollgateKey, VerifyKeyResult } from '../types'

const props = defineProps<{
  filteredKeys: TollgateKey[]
  loading: boolean
  selectedTenantFilter: string
  selectedServiceFilter: string
  availableServices: string[]
  availableTenants: TenantOption[]
  cursorHistory: string[]
  nextCursor?: string
  pageSize: number
  verifyInputKey: string
  verifyInputScope: string
  verifyResult: VerifyKeyResult | null
  isVerifying: boolean
  selfKeyInfo: TollgateKey | null
  selfRevokeResult: SelfRevokeKeyOutput | null
  selfServiceError: string | null
  isSelfActionRunning: boolean
}>()

const emit = defineEmits<{
  'update:selectedTenantFilter': [value: string]
  'update:selectedServiceFilter': [value: string]
  'update:pageSize': [value: number]
  'update:verifyInputKey': [value: string]
  'update:verifyInputScope': [value: string]
  refreshAll: []
  nextPage: []
  prevPage: []
  pageSizeChange: []
  edit: [key: TollgateKey]
  suspend: [key: TollgateKey]
  resume: [key: TollgateKey]
  rotate: [key: TollgateKey]
  delete: [key: TollgateKey]
  verify: []
  selfLookup: []
  selfRotate: []
  selfRevoke: []
}>()

const selectedTenantFilter = computed({
  get: () => props.selectedTenantFilter,
  set: (value: string) => emit('update:selectedTenantFilter', value)
})
const selectedServiceFilter = computed({
  get: () => props.selectedServiceFilter,
  set: (value: string) => emit('update:selectedServiceFilter', value)
})
const pageSize = computed({
  get: () => props.pageSize,
  set: (value: number) => emit('update:pageSize', value)
})
const verifyInputKey = computed({
  get: () => props.verifyInputKey,
  set: (value: string) => emit('update:verifyInputKey', value)
})
const verifyInputScope = computed({
  get: () => props.verifyInputScope,
  set: (value: string) => emit('update:verifyInputScope', value)
})

const {
  filteredKeys,
  loading,
  availableServices,
  availableTenants,
  cursorHistory,
  nextCursor,
  verifyResult,
  isVerifying,
  selfKeyInfo,
  selfRevokeResult,
  selfServiceError,
  isSelfActionRunning
} = toRefs(props)

function getTenantName(tenantId?: string): string {
  if (!tenantId) return 'サービス専用 (テナントなし)'
  const tenant = props.availableTenants.find((item) => item.id === tenantId)
  return tenant ? tenant.name : tenantId
}

function formatExpiresAt(expiresAt?: number): string {
  return expiresAt ? new Date(expiresAt * 1000).toLocaleString('ja-JP') : '無期限'
}

function formatIsoDate(iso?: string): string {
  if (!iso) return ''
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? iso : date.toLocaleString('ja-JP')
}

function isKeyExpired(expiresAt?: number): boolean {
  return !!expiresAt && expiresAt * 1000 < Date.now()
}
</script>

<template>
  <div class="space-y-6">
    
    <!-- フィルタバー (サーバーサイド インデックス連動 & 自由入力/マスター補完) -->
    <div class="flex flex-col sm:flex-row items-center justify-between gap-4">
      <div class="flex flex-wrap items-center gap-3 w-full sm:w-auto flex-1">
        <!-- サービス絞り込みフィルタ (候補サジェスト + 自由直接入力) -->
        <div class="flex items-center gap-2 bg-slate-900 px-3 py-2 rounded-xl border border-slate-700 shrink-0 focus-within:border-indigo-500 transition-colors">
          <Cpu class="w-4 h-4 text-indigo-400 shrink-0" />
          <span class="text-xs text-slate-400 font-medium">サービス:</span>
          <input
            v-model="selectedServiceFilter"
            list="filter-service-options"
            type="text"
            placeholder="全サービス (入力/選択)"
            class="bg-transparent border-0 text-indigo-300 text-xs font-semibold focus:outline-none w-40 placeholder-slate-500"
          />
          <button
            v-if="selectedServiceFilter"
            @click="selectedServiceFilter = ''"
            class="text-slate-500 hover:text-slate-300 p-0.5 rounded transition-colors cursor-pointer"
            title="サービスフィルタをクリア"
          >
            <X class="w-3.5 h-3.5" />
          </button>
          <datalist id="filter-service-options">
            <option
              v-for="svc in availableServices"
              :key="svc"
              :value="svc"
            >
              {{ svc }}
            </option>
          </datalist>
        </div>

        <!-- テナント絞り込みフィルタ (候補サジェスト + 自由直接入力) -->
        <div class="flex items-center gap-2 bg-slate-900 px-3 py-2 rounded-xl border border-slate-700 shrink-0 focus-within:border-cyan-500 transition-colors">
          <Building2 class="w-4 h-4 text-cyan-400 shrink-0" />
          <span class="text-xs text-slate-400 font-medium">テナント:</span>
          <input
            v-model="selectedTenantFilter"
            list="filter-tenant-options"
            type="text"
            placeholder="全テナント (入力/選択)"
            class="bg-transparent border-0 text-cyan-300 text-xs font-semibold focus:outline-none w-44 placeholder-slate-500"
          />
          <button
            v-if="selectedTenantFilter"
            @click="selectedTenantFilter = ''"
            class="text-slate-500 hover:text-slate-300 p-0.5 rounded transition-colors cursor-pointer"
            title="テナントフィルタをクリア"
          >
            <X class="w-3.5 h-3.5" />
          </button>
          <datalist id="filter-tenant-options">
            <option value="service_only">サービス専用 (テナント未指定)</option>
            <option
              v-for="t in availableTenants"
              :key="t.id"
              :value="t.id"
            >
              {{ t.name !== t.id ? `${t.name} (${t.id})` : t.name }}
            </option>
          </datalist>
        </div>

        <!-- フィルター適用中バッジ表示 (ワンクリッククリア用) -->
        <div v-if="selectedTenantFilter || selectedServiceFilter" class="flex items-center gap-2">
          <button
            @click="selectedTenantFilter = ''; selectedServiceFilter = ''"
            class="text-[11px] px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center gap-1 transition-colors border border-slate-700/60 cursor-pointer"
          >
            <X class="w-3 h-3 text-rose-400" />
            <span>条件クリア</span>
          </button>
        </div>
      </div>

      <div class="flex items-center gap-2">
        <button
          @click="emit('refreshAll')"
          class="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
          title="最新データを再取得"
        >
          <RefreshCw class="w-3.5 h-3.5" :class="{ 'animate-spin': loading }" />
          <span>更新</span>
        </button>
      </div>
    </div>

    <!-- テーブル -->
    <div class="bg-slate-900/60 rounded-2xl border border-slate-800 shadow-xl overflow-hidden">
      <div class="p-4 border-b border-slate-800 flex items-center justify-between">
        <div class="flex items-center gap-2">
          <KeyRound class="w-4 h-4 text-cyan-400" />
          <h2 class="text-sm font-bold text-white">発行済み API キー一覧</h2>
        </div>
        <div class="flex items-center gap-2 text-xs text-slate-400">
          <span v-if="selectedTenantFilter || selectedServiceFilter" class="px-2 py-0.5 rounded bg-cyan-950/60 text-cyan-300 border border-cyan-800/50 text-[10px] font-medium">
            サーバー絞り込み中
          </span>
          <span class="font-medium">表示中: {{ filteredKeys.length }} 件</span>
        </div>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse text-xs sm:text-sm">
          <thead>
            <tr class="border-b border-slate-800 bg-slate-950/40 text-slate-400 font-semibold text-[11px] uppercase tracking-wider">
              <th class="py-3 px-4">キー名称 / プレフィックス</th>
              <th class="py-3 px-4">サービス / テナント</th>
              <th class="py-3 px-4">ステータス</th>
              <th class="py-3 px-4">レートリミット (RPM)</th>
              <th class="py-3 px-4">月間クォータ利用</th>
              <th class="py-3 px-4">スコープ</th>
              <th class="py-3 px-4 text-right">操作</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-800/60 text-slate-200">
            <tr
              v-for="k in filteredKeys"
              :key="`${k.key_id}-${k.key_prefix}`"
              class="hover:bg-slate-800/30 transition-colors"
            >
              <!-- キー名称 / プレフィックス -->
              <td class="py-3 px-4">
                <div class="font-bold text-white flex flex-wrap items-center gap-1.5">
                  <span>{{ k.name }}</span>
                  <span v-if="k.allow_self_rotate" class="text-[10px] px-1.5 py-0.5 rounded bg-indigo-950/80 text-indigo-300 border border-indigo-800/80">
                    セルフ更新可
                  </span>
                </div>
                <div class="text-[11px] font-mono text-cyan-400/90 mt-0.5">
                  {{ k.key_prefix }}...
                </div>
              </td>

              <!-- サービス / テナント -->
              <td class="py-3 px-4">
                <div class="font-medium text-indigo-300 font-mono text-xs flex items-center gap-1">
                  <Cpu class="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                  <span>{{ k.service_id || '(未指定)' }}</span>
                </div>
                <div class="text-[11px] text-slate-400 mt-0.5 flex items-center gap-1">
                  <Building2 class="w-3 h-3 text-slate-500 shrink-0" />
                  <span>{{ getTenantName(k.tenant_id) }}</span>
                </div>
              </td>

              <!-- ステータス -->
              <td class="py-3 px-4">
                <span
                  class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold border capitalize"
                  :class="{
                    'bg-emerald-950/60 text-emerald-300 border-emerald-800/80': k.status === 'active',
                    'bg-amber-950/60 text-amber-300 border-amber-800/80': k.status === 'suspended' || k.status === 'rotating',
                    'bg-rose-950/60 text-rose-300 border-rose-800/80': k.status === 'revoked'
                  }"
                >
                  <span class="w-1.5 h-1.5 rounded-full" :class="{
                    'bg-emerald-400 animate-pulse': k.status === 'active',
                    'bg-amber-400': k.status === 'suspended' || k.status === 'rotating',
                    'bg-rose-400': k.status === 'revoked'
                  }"></span>
                  {{ k.status }}
                </span>
                <div v-if="k.expires_at" class="text-[10px] font-mono mt-1" :class="isKeyExpired(k.expires_at) ? 'text-rose-400 font-semibold' : 'text-slate-400'">
                  期限: {{ formatExpiresAt(k.expires_at) }}
                </div>
                <div
                  v-if="k.status === 'rotating' && (k.rotation_meta?.grace_period_expires_at || k.rotation?.grace_period_expires_at)"
                  class="text-[10px] font-mono mt-1 text-amber-300"
                >
                  猶予期限: {{ formatIsoDate(k.rotation_meta?.grace_period_expires_at || k.rotation?.grace_period_expires_at) }}
                </div>
              </td>

              <!-- レートリミット (RPM) -->
              <td class="py-3 px-4 font-mono text-slate-300">
                {{ k.rate_limit_rpm ? `${k.rate_limit_rpm.toLocaleString()} RPM` : '無制限' }}
              </td>

              <!-- 月間クォータ利用 -->
              <td class="py-3 px-4">
                <div class="text-xs font-mono font-bold text-slate-200">
                  {{ (k.current_month_usage || 0).toLocaleString() }}
                  <span class="text-slate-500 font-normal">/ {{ k.monthly_quota > 0 ? k.monthly_quota.toLocaleString() : '無制限' }}</span>
                </div>
                <div v-if="k.monthly_quota > 0" class="w-24 bg-slate-800 rounded-full h-1.5 mt-1.5 overflow-hidden">
                  <div
                    class="h-full rounded-full transition-all"
                    :class="(k.current_month_usage / k.monthly_quota) > 0.9 ? 'bg-rose-500' : 'bg-cyan-500'"
                    :style="{ width: `${Math.min(100, Math.round(((k.current_month_usage || 0) / k.monthly_quota) * 100))}%` }"
                  ></div>
                </div>
              </td>

              <!-- スコープ -->
              <td class="py-3 px-4">
                <div class="flex flex-wrap gap-1 max-w-[180px]">
                  <span
                    v-for="sc in k.scopes"
                    :key="sc"
                    class="px-1.5 py-0.5 rounded text-[10px] font-mono bg-slate-800 text-slate-300 border border-slate-700"
                  >
                    {{ sc }}
                  </span>
                </div>
              </td>

              <!-- アクション -->
              <td class="py-3 px-4 text-right space-x-1">
                <!-- 編集 -->
                <button
                  @click="emit('edit', k)"
                  class="p-1.5 text-slate-400 hover:text-cyan-300 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
                  title="キー設定変更"
                >
                  <Edit2 class="w-3.5 h-3.5" />
                </button>

                <!-- 一時停止 / 再開 -->
                <button
                  v-if="k.status === 'active'"
                  @click="emit('suspend', k)"
                  class="p-1.5 text-slate-400 hover:text-amber-400 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
                  title="一時停止"
                >
                  <Pause class="w-3.5 h-3.5" />
                </button>
                <button
                  v-else-if="k.status === 'suspended'"
                  @click="emit('resume', k)"
                  class="p-1.5 text-slate-400 hover:text-emerald-400 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
                  title="再開"
                >
                  <Play class="w-3.5 h-3.5" />
                </button>

                <!-- ローテーション -->
                <button
                  v-if="k.status === 'active'"
                  @click="emit('rotate', k)"
                  class="p-1.5 text-slate-400 hover:text-cyan-400 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
                  title="ローテーション (Graceful)"
                >
                  <RotateCw class="w-3.5 h-3.5" />
                </button>

                <!-- 削除 -->
                <button
                  @click="emit('delete', k)"
                  class="p-1.5 text-slate-400 hover:text-rose-400 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
                  title="完全削除"
                >
                  <Trash2 class="w-3.5 h-3.5" />
                </button>
              </td>
            </tr>

            <tr v-if="filteredKeys.length === 0 && !loading">
              <td colspan="7" class="py-12 text-center text-slate-500">
                <KeyRound class="w-8 h-8 mx-auto mb-2 opacity-30" />
                <p>該当する API キーは見つかりませんでした。</p>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- ページネーションバー -->
      <div class="px-5 py-3.5 bg-slate-900/90 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
        <div class="flex items-center gap-3">
          <span>表示中: <strong class="text-white font-mono">{{ filteredKeys.length }}</strong> 件</span>
          <span class="text-slate-600">|</span>
          <div class="flex items-center gap-1.5">
            <span>表示件数:</span>
            <select
              v-model.number="pageSize"
              @change="emit('pageSizeChange')"
              class="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-slate-200 text-xs focus:outline-none focus:border-cyan-500 cursor-pointer"
            >
              <option :value="25">25 件</option>
              <option :value="50">50 件</option>
              <option :value="100">100 件</option>
            </select>
          </div>
        </div>

        <div class="flex items-center gap-2">
          <button
            @click="emit('prevPage')"
            :disabled="cursorHistory.length === 0 || loading"
            class="px-3 py-1.5 rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1 transition-colors cursor-pointer"
          >
            <ChevronLeft class="w-3.5 h-3.5" />
            <span>前へ</span>
          </button>
          <span v-if="cursorHistory.length > 0" class="px-2 py-0.5 rounded bg-cyan-950 text-cyan-300 font-mono text-[11px] border border-cyan-800">
            Page {{ cursorHistory.length + 1 }}
          </span>
          <button
            @click="emit('nextPage')"
            :disabled="!nextCursor || loading"
            class="px-3 py-1.5 rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1 transition-colors cursor-pointer"
          >
            <span>次へ</span>
            <ChevronRight class="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>

    <!-- 単体検証・セルフサービス テスター (Verify & Self-Service Tester) -->
    <div class="bg-slate-900/60 rounded-2xl border border-slate-800 p-5 shadow-xl space-y-4">
      <div class="flex items-center gap-2 pb-2 border-b border-slate-800">
        <ShieldCheck class="w-4 h-4 text-cyan-400" />
        <h3 class="text-sm font-bold text-white">API キー単体検証・セルフサービス操作テスター</h3>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div class="md:col-span-2 space-y-2">
          <label class="text-xs font-semibold text-slate-400">生の API キー (Raw API Key)</label>
          <input
            v-model="verifyInputKey"
            type="text"
            placeholder="tlge-live-..."
            class="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs font-mono text-cyan-300 placeholder-slate-600 focus:outline-none focus:border-cyan-500"
          />
        </div>

        <div class="space-y-2">
          <label class="text-xs font-semibold text-slate-400">要求スコープ (Scope)</label>
          <div class="flex gap-2">
            <input
              v-model="verifyInputScope"
              type="text"
              placeholder="ai:*"
              class="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-200 placeholder-slate-600 focus:outline-none focus:border-cyan-500"
            />
            <button
              @click="emit('verify')"
              :disabled="isVerifying || !verifyInputKey.trim()"
              class="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0"
            >
              {{ isVerifying ? '検証中...' : '検証実行' }}
            </button>
          </div>
        </div>
      </div>

      <!-- セルフサービス操作ボタン群 (ADMIN_API_KEY 不要) -->
      <div class="flex flex-wrap items-center gap-2 pt-1">
        <span class="text-[11px] text-slate-400 font-medium mr-1">キー自身での操作:</span>
        <button
          @click="emit('selfLookup')"
          :disabled="isSelfActionRunning || !verifyInputKey.trim()"
          class="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 rounded-xl text-xs font-semibold border border-slate-700 transition-colors cursor-pointer"
        >
          自己情報取得 (GET /v1/keys/self)
        </button>
        <button
          @click="emit('selfRotate')"
          :disabled="isSelfActionRunning || !verifyInputKey.trim()"
          class="px-3 py-1.5 bg-indigo-950/70 hover:bg-indigo-900/80 disabled:opacity-40 text-indigo-300 rounded-xl text-xs font-semibold border border-indigo-800/80 transition-colors cursor-pointer"
        >
          セルフ・ローテーション (POST /v1/keys/self/rotate)
        </button>
        <button
          @click="emit('selfRevoke')"
          :disabled="isSelfActionRunning || !verifyInputKey.trim()"
          class="px-3 py-1.5 bg-rose-950/60 hover:bg-rose-900/70 disabled:opacity-40 text-rose-300 rounded-xl text-xs font-semibold border border-rose-800/80 transition-colors cursor-pointer"
        >
          自己失効 (POST /v1/keys/self/revoke)
        </button>
      </div>

      <!-- 検証結果カード -->
      <div v-if="verifyResult" class="p-4 rounded-xl border text-xs" :class="verifyResult.valid ? 'bg-emerald-950/30 border-emerald-800/60 text-emerald-300' : 'bg-rose-950/30 border-rose-800/60 text-rose-300'">
        <div class="flex items-center gap-2 font-bold mb-2">
          <CheckCircle2 v-if="verifyResult.valid" class="w-4 h-4 text-emerald-400" />
          <XCircle v-else class="w-4 h-4 text-rose-400" />
          <span>{{ verifyResult.valid ? '認可成功 (Valid & Authorized)' : '認可失敗 (Invalid / Unauthorized)' }}</span>
        </div>

        <div v-if="verifyResult.valid" class="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-[11px] text-slate-300 mt-2">
          <div><span class="text-slate-500">Key ID:</span> {{ verifyResult.key_id }}</div>
          <div><span class="text-slate-500">Prefix:</span> {{ verifyResult.key_prefix }}</div>
          <div><span class="text-slate-500">Tenant:</span> {{ verifyResult.tenant_id || 'Global' }}</div>
          <div><span class="text-slate-500">Remain RPM:</span> {{ verifyResult.remaining_rpm }} / {{ verifyResult.limit_rpm }}</div>
        </div>
        <div v-else class="text-rose-400 font-mono text-[11px] mt-1">
          理由: {{ verifyResult.reason || '検証できませんでした' }}
        </div>
      </div>

      <!-- セルフサービス結果 / エラー表示 -->
      <div v-if="selfServiceError" class="p-3 rounded-xl border bg-rose-950/30 border-rose-800/60 text-rose-300 text-xs font-mono">
        セルフ操作エラー: {{ selfServiceError }}
      </div>

      <div v-if="selfKeyInfo" class="p-4 rounded-xl border bg-cyan-950/20 border-cyan-800/60 text-xs space-y-2">
        <div class="font-bold text-cyan-300">GET /v1/keys/self 結果</div>
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-[11px] text-slate-300">
          <div><span class="text-slate-500">Key ID:</span> {{ selfKeyInfo.key_id }}</div>
          <div><span class="text-slate-500">Status:</span> {{ selfKeyInfo.status }}</div>
          <div><span class="text-slate-500">Self Rotate:</span> {{ selfKeyInfo.allow_self_rotate ? 'true' : 'false' }}</div>
          <div><span class="text-slate-500">Expires:</span> {{ formatExpiresAt(selfKeyInfo.expires_at) }}</div>
          <div><span class="text-slate-500">Usage:</span> {{ selfKeyInfo.current_month_usage }} / {{ selfKeyInfo.monthly_quota > 0 ? selfKeyInfo.monthly_quota : '無制限' }}</div>
          <div class="sm:col-span-3"><span class="text-slate-500">Scopes:</span> {{ (selfKeyInfo.scopes || []).join(', ') || '-' }}</div>
        </div>
      </div>

      <div v-if="selfRevokeResult" class="p-3 rounded-xl border bg-amber-950/30 border-amber-800/60 text-amber-300 text-xs font-mono">
        自己失効完了: {{ selfRevokeResult.key_prefix }}... ({{ selfRevokeResult.status }}) - {{ selfRevokeResult.message }}
      </div>
    </div>
  </div>
</template>
