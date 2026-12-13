<script setup lang="ts">
import { Building2, Cpu, Edit2, KeyRound, Pause, Play, RefreshCw, RotateCw, ShieldCheck, Trash2, X } from '@lucide/vue'
import { computed, toRefs } from 'vue'
import {
  KanmonAlert,
  KanmonBadge,
  KanmonButton,
  KanmonDataTable,
  KanmonFilterBar,
  KanmonFormField,
  KanmonInput,
  KanmonKeyValue,
  KanmonPagination,
  KanmonPanel,
  KanmonProgress,
  formatDateTime,
  formatUnixTimestamp,
  isUnixExpired
} from '@kanmon-hq/kanmon-ui'
import type { KanmonBadgeTone, KanmonTableColumn } from '@kanmon-hq/kanmon-ui'
import type { KeyStatus, SelfRevokeKeyOutput, TenantOption, TollgateKey, VerifyKeyResult } from '../types'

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

const columns: KanmonTableColumn[] = [
  { key: 'name', label: 'キー名称 / プレフィックス' },
  { key: 'service', label: 'サービス / テナント' },
  { key: 'status', label: 'ステータス' },
  { key: 'rpm', label: 'レートリミット (RPM)', mono: true },
  { key: 'quota', label: '月間クォータ利用' },
  { key: 'scopes', label: 'スコープ' },
  { key: 'actions', label: '操作', align: 'right' }
]

function getTenantName(tenantId?: string): string {
  if (!tenantId) return 'サービス専用 (テナントなし)'
  return props.availableTenants.find((item) => item.id === tenantId)?.name ?? tenantId
}

function statusTone(status: KeyStatus): KanmonBadgeTone {
  if (status === 'active') return 'emerald'
  if (status === 'revoked') return 'rose'
  return 'amber'
}
</script>

<template>
  <div class="space-y-5">
    <KanmonFilterBar>
      <div class="flex items-center gap-2 min-w-[200px]">
        <Cpu class="w-4 h-4 text-indigo-400 shrink-0" />
        <KanmonInput
          v-model="selectedServiceFilter"
          list="filter-service-options"
          placeholder="全サービス (入力/選択)"
          class="w-44"
        />
        <datalist id="filter-service-options">
          <option v-for="svc in availableServices" :key="svc" :value="svc">{{ svc }}</option>
        </datalist>
      </div>

      <div class="flex items-center gap-2 min-w-[210px]">
        <Building2 class="w-4 h-4 text-cyan-400 shrink-0" />
        <KanmonInput
          v-model="selectedTenantFilter"
          list="filter-tenant-options"
          placeholder="全テナント (入力/選択)"
          class="w-48"
        />
        <datalist id="filter-tenant-options">
          <option value="service_only">サービス専用 (テナント未指定)</option>
          <option v-for="t in availableTenants" :key="t.id" :value="t.id">
            {{ t.name !== t.id ? `${t.name} (${t.id})` : t.name }}
          </option>
        </datalist>
      </div>

      <KanmonButton
        v-if="selectedTenantFilter || selectedServiceFilter"
        variant="quiet"
        size="small"
        @click="selectedTenantFilter = ''; selectedServiceFilter = ''"
      >
        <X class="w-3.5 h-3.5 text-rose-400" />
        <span>条件クリア</span>
      </KanmonButton>

      <template #actions>
        <KanmonButton variant="secondary" size="small" :disabled="loading" @click="emit('refreshAll')">
          <RefreshCw class="w-3.5 h-3.5" :class="{ 'animate-spin': loading }" />
          <span>更新</span>
        </KanmonButton>
      </template>
    </KanmonFilterBar>

    <KanmonDataTable
      title="発行済み API キー一覧"
      :count="filteredKeys.length"
      :columns="columns"
      :rows="filteredKeys"
      :row-key="(k) => `${k.key_id}-${k.key_prefix}`"
      empty-message="該当する API キーは見つかりませんでした。"
    >
      <template #icon><KeyRound class="w-4 h-4 text-cyan-400" /></template>

      <template v-if="selectedTenantFilter || selectedServiceFilter" #header-extra>
        <KanmonBadge tone="cyan">サーバー絞り込み中</KanmonBadge>
      </template>

      <template #cell-name="{ row }">
        <div class="font-bold text-white flex flex-wrap items-center gap-1.5">
          <span>{{ row.name }}</span>
          <KanmonBadge v-if="row.allow_self_rotate" tone="indigo">セルフ更新可</KanmonBadge>
        </div>
        <div class="text-[11px] font-mono text-cyan-400/90 mt-0.5">{{ row.key_prefix }}...</div>
      </template>

      <template #cell-service="{ row }">
        <div class="font-medium text-indigo-300 font-mono text-xs flex items-center gap-1">
          <Cpu class="w-3.5 h-3.5 text-indigo-400 shrink-0" />
          <span>{{ row.service_id || '(未指定)' }}</span>
        </div>
        <div class="text-[11px] text-slate-400 mt-0.5 flex items-center gap-1">
          <Building2 class="w-3 h-3 text-slate-500 shrink-0" />
          <span>{{ getTenantName(row.tenant_id) }}</span>
        </div>
      </template>

      <template #cell-status="{ row }">
        <KanmonBadge :tone="statusTone(row.status)" variant="pill" dot :pulse="row.status === 'active'">
          {{ row.status }}
        </KanmonBadge>
        <div
          v-if="row.expires_at"
          class="text-[10px] font-mono mt-1"
          :class="isUnixExpired(row.expires_at) ? 'text-rose-400 font-semibold' : 'text-slate-400'"
        >
          期限: {{ formatUnixTimestamp(row.expires_at) }}
        </div>
        <div
          v-if="row.status === 'rotating' && (row.rotation_meta?.grace_period_expires_at || row.rotation?.grace_period_expires_at)"
          class="text-[10px] font-mono mt-1 text-amber-300"
        >
          猶予期限: {{ formatDateTime(row.rotation_meta?.grace_period_expires_at || row.rotation?.grace_period_expires_at) }}
        </div>
      </template>

      <template #cell-rpm="{ row }">
        {{ row.rate_limit_rpm ? `${row.rate_limit_rpm.toLocaleString()} RPM` : '無制限' }}
      </template>

      <template #cell-quota="{ row }">
        <div class="text-xs font-mono font-bold text-slate-200">
          {{ (row.current_month_usage || 0).toLocaleString() }}
          <span class="text-slate-500 font-normal">
            / {{ row.monthly_quota > 0 ? row.monthly_quota.toLocaleString() : '無制限' }}
          </span>
        </div>
        <div v-if="row.monthly_quota > 0" class="w-24 mt-1.5">
          <KanmonProgress :value="row.current_month_usage || 0" :max="row.monthly_quota" accent="cyan" />
        </div>
      </template>

      <template #cell-scopes="{ row }">
        <div class="flex flex-wrap gap-1 max-w-[180px]">
          <KanmonBadge v-for="sc in row.scopes" :key="sc" tone="neutral" mono>{{ sc }}</KanmonBadge>
        </div>
      </template>

      <template #cell-actions="{ row }">
        <div class="inline-flex items-center justify-end gap-1">
          <KanmonButton variant="quiet" size="small" title="キー設定変更" @click="emit('edit', row)">
            <Edit2 class="w-3.5 h-3.5" />
          </KanmonButton>
          <KanmonButton
            v-if="row.status === 'active'"
            variant="quiet"
            size="small"
            title="一時停止"
            @click="emit('suspend', row)"
          >
            <Pause class="w-3.5 h-3.5 text-amber-400" />
          </KanmonButton>
          <KanmonButton
            v-else-if="row.status === 'suspended'"
            variant="quiet"
            size="small"
            title="再開"
            @click="emit('resume', row)"
          >
            <Play class="w-3.5 h-3.5 text-emerald-400" />
          </KanmonButton>
          <KanmonButton
            v-if="row.status === 'active'"
            variant="quiet"
            size="small"
            title="ローテーション (Graceful)"
            @click="emit('rotate', row)"
          >
            <RotateCw class="w-3.5 h-3.5 text-cyan-400" />
          </KanmonButton>
          <KanmonButton variant="quiet" size="small" title="完全削除" @click="emit('delete', row)">
            <Trash2 class="w-3.5 h-3.5 text-rose-400" />
          </KanmonButton>
        </div>
      </template>

      <template #footer>
        <KanmonPagination
          mode="cursor"
          :page-size="props.pageSize"
          :page-size-options="[25, 50, 100]"
          :item-count="filteredKeys.length"
          :current-page="cursorHistory.length + 1"
          :has-prev="cursorHistory.length > 0"
          :has-next="Boolean(nextCursor)"
          :loading="loading"
          accent="cyan"
          @update:page-size="(s) => { emit('update:pageSize', s); emit('pageSizeChange') }"
          @prev="emit('prevPage')"
          @next="emit('nextPage')"
        />
      </template>
    </KanmonDataTable>

    <KanmonPanel padding="medium" class="space-y-4">
      <div class="flex items-center gap-2 pb-2 border-b border-slate-800">
        <ShieldCheck class="w-4 h-4 text-cyan-400" />
        <h3 class="text-sm font-bold text-white">API キー単体検証・セルフサービス操作テスター</h3>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
        <KanmonFormField label="生の API キー (Raw API Key)" class="md:col-span-2">
          <KanmonInput v-model="verifyInputKey" placeholder="tlge-live-..." />
        </KanmonFormField>

        <KanmonFormField label="要求スコープ (Scope)">
          <div class="flex gap-2">
            <KanmonInput v-model="verifyInputScope" placeholder="ai:*" class="flex-1" />
            <KanmonButton
              variant="primary"
              :disabled="isVerifying || !verifyInputKey.trim()"
              @click="emit('verify')"
            >
              {{ isVerifying ? '検証中...' : '検証実行' }}
            </KanmonButton>
          </div>
        </KanmonFormField>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <span class="text-[11px] text-slate-400 font-medium mr-1">キー自身での操作:</span>
        <KanmonButton
          variant="secondary"
          size="small"
          :disabled="isSelfActionRunning || !verifyInputKey.trim()"
          @click="emit('selfLookup')"
        >
          自己情報取得 (GET /v1/keys/self)
        </KanmonButton>
        <KanmonButton
          variant="secondary"
          size="small"
          :disabled="isSelfActionRunning || !verifyInputKey.trim()"
          @click="emit('selfRotate')"
        >
          セルフ・ローテーション (POST /v1/keys/self/rotate)
        </KanmonButton>
        <KanmonButton
          variant="danger"
          size="small"
          :disabled="isSelfActionRunning || !verifyInputKey.trim()"
          @click="emit('selfRevoke')"
        >
          自己失効 (POST /v1/keys/self/revoke)
        </KanmonButton>
      </div>

      <KanmonAlert
        v-if="verifyResult"
        :variant="verifyResult.valid ? 'success' : 'error'"
        :title="verifyResult.valid ? '認可成功 (Valid & Authorized)' : '認可失敗 (Invalid / Unauthorized)'"
      >
        <KanmonKeyValue
          v-if="verifyResult.valid"
          layout="grid"
          :columns="4"
          :items="[
            { label: 'Key ID', value: verifyResult.key_id || '-' },
            { label: 'Prefix', value: verifyResult.key_prefix || '-' },
            { label: 'Tenant', value: verifyResult.tenant_id || 'Global' },
            { label: 'Remain RPM', value: `${verifyResult.remaining_rpm ?? '-'} / ${verifyResult.limit_rpm ?? '-'}` }
          ]"
        />
        <div v-else class="font-mono text-[11px]">
          理由: {{ verifyResult.reason || '検証できませんでした' }}
        </div>
      </KanmonAlert>

      <KanmonAlert v-if="selfServiceError" variant="error">
        セルフ操作エラー: {{ selfServiceError }}
      </KanmonAlert>

      <KanmonAlert v-if="selfKeyInfo" variant="info" title="GET /v1/keys/self 結果">
        <KanmonKeyValue
          layout="grid"
          :columns="4"
          :items="[
            { label: 'Key ID', value: selfKeyInfo.key_id },
            { label: 'Status', value: selfKeyInfo.status },
            { label: 'Self Rotate', value: selfKeyInfo.allow_self_rotate ? 'true' : 'false' },
            { label: 'Expires', value: formatUnixTimestamp(selfKeyInfo.expires_at) },
            { label: 'Usage', value: `${selfKeyInfo.current_month_usage} / ${selfKeyInfo.monthly_quota > 0 ? selfKeyInfo.monthly_quota : '無制限'}` },
            { label: 'Scopes', value: (selfKeyInfo.scopes || []).join(', ') || '-', span: 3 }
          ]"
        />
      </KanmonAlert>

      <KanmonAlert v-if="selfRevokeResult" variant="warning">
        自己失効完了: {{ selfRevokeResult.key_prefix }}... ({{ selfRevokeResult.status }}) - {{ selfRevokeResult.message }}
      </KanmonAlert>
    </KanmonPanel>
  </div>
</template>
