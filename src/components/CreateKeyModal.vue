<script setup lang="ts">
import { KeyRound } from '@lucide/vue'
import type { CreateKeyInput, ScopeItem, TenantOption } from '../types'

defineProps<{
  open: boolean
  availableServices: string[]
  availableTenants: TenantOption[]
  availableScopes: ScopeItem[]
  createError: string | null
}>()

const emit = defineEmits<{ close: []; submit: [] }>()
const newKeyForm = defineModel<CreateKeyInput>('form', { required: true })
const newScopeInput = defineModel<string>('scopeInput', { required: true })

function addScopeToNewKey(scope: string) {
  const value = scope.trim()
  if (value && !newKeyForm.value.scopes.includes(value)) {
    newKeyForm.value.scopes.push(value)
  }
}

function removeScopeFromNewKey(scope: string) {
  newKeyForm.value.scopes = newKeyForm.value.scopes.filter((item) => item !== scope)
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
</script>

<template>
  <div v-if="open" class="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
    <div class="bg-slate-900 border border-slate-800 rounded-3xl max-w-lg w-full p-6 space-y-5 shadow-2xl animate-in fade-in zoom-in-95">
      <div class="flex items-center justify-between border-b border-slate-800 pb-3">
        <div class="flex items-center gap-2">
          <KeyRound class="w-5 h-5 text-cyan-400" />
          <h3 class="text-base font-bold text-white">新規 API キー発行</h3>
        </div>
        <button @click="emit('close')" class="text-slate-400 hover:text-white cursor-pointer">&times;</button>
      </div>

      <div v-if="createError" class="p-3 bg-rose-950/60 border border-rose-800 rounded-xl text-xs text-rose-300">
        {{ createError }}
      </div>

      <div class="space-y-4 text-xs">
        <div>
          <label class="block font-semibold text-slate-300 mb-1">キー名称 *</label>
          <input
            v-model="newKeyForm.name"
            type="text"
            placeholder="例: AI Engine Production Key"
            class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-slate-100 placeholder-slate-600 focus:outline-none focus:border-cyan-500"
          />
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block font-semibold text-slate-300 mb-1">サービス ID *</label>
            <input
              v-model="newKeyForm.service_id"
              list="modal-service-options"
              type="text"
              placeholder="例: billing-svc (必須)"
              class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-slate-100 placeholder-slate-600 focus:outline-none focus:border-cyan-500"
            />
            <datalist id="modal-service-options">
              <option v-for="svc in availableServices" :key="svc" :value="svc">{{ svc }}</option>
            </datalist>
          </div>
          <div>
            <label class="block font-semibold text-slate-300 mb-1">テナント ID (任意)</label>
            <input
              v-model="newKeyForm.tenant_id"
              list="modal-tenant-options"
              type="text"
              placeholder="未指定時はサービス専用キー"
              class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-slate-100 placeholder-slate-600 focus:outline-none focus:border-cyan-500"
            />
            <datalist id="modal-tenant-options">
              <option v-for="t in availableTenants" :key="t.id" :value="t.id">{{ t.name !== t.id ? `${t.name} (${t.id})` : t.name }}</option>
            </datalist>
          </div>
        </div>

        <!-- スコープ設定 -->
        <div class="space-y-2">
          <div class="flex items-center justify-between">
            <label class="block font-semibold text-slate-300">許可スコープ (Scopes)</label>
            <span class="text-[10px] text-slate-400">例: billing:*, billing:admin, billing:read</span>
          </div>

          <!-- 現在選択中のスコープタグ一覧 -->
          <div class="min-h-[38px] p-2 bg-slate-950 border border-slate-700 rounded-xl flex flex-wrap items-center gap-1.5 focus-within:border-cyan-500">
            <span
              v-for="s in newKeyForm.scopes"
              :key="s"
              class="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-cyan-950/80 border border-cyan-800/80 text-cyan-300 font-mono text-[11px]"
            >
              {{ s }}
              <button
                type="button"
                @click="removeScopeFromNewKey(s)"
                class="text-cyan-400 hover:text-white ml-0.5 cursor-pointer font-bold"
              >
                &times;
              </button>
            </span>
            <span v-if="!newKeyForm.scopes || newKeyForm.scopes.length === 0" class="text-slate-500 text-[11px] italic">
              スコープが設定されていません (未指定時は制限なし)
            </span>
          </div>

          <!-- スコープ直接追加フォーム -->
          <div class="flex items-center gap-2">
            <input
              v-model="newScopeInput"
              @keydown.enter.prevent="handleAddNewScope"
              type="text"
              placeholder="カスタムスコープを入力して Enter または追加"
              class="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5 text-slate-100 placeholder-slate-600 focus:outline-none focus:border-cyan-500 text-xs font-mono"
            />
            <button
              type="button"
              @click="handleAddNewScope"
              class="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold cursor-pointer shrink-0 transition-colors"
            >
              追加
            </button>
          </div>

          <!-- 利用可能なスコープ候補 (サジェスト / チップ) -->
          <div v-if="availableScopes.length > 0" class="space-y-1 pt-1">
            <span class="text-[10px] text-slate-400 font-medium">利用可能スコープ (クリックでトグル追加/解除):</span>
            <div class="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto p-1.5 bg-slate-950/40 rounded-xl border border-slate-800">
              <button
                type="button"
                v-for="item in availableScopes"
                :key="item.scope + ':' + (item.path || '')"
                @click="toggleScopeInNewKey(item.scope)"
                :class="newKeyForm.scopes.includes(item.scope) ? 'bg-cyan-600 text-white border-cyan-500 font-bold' : 'bg-slate-900 text-slate-400 hover:text-slate-200 border-slate-800 hover:border-slate-700'"
                class="px-2 py-0.5 rounded-lg border text-[11px] font-mono transition-colors cursor-pointer flex items-center gap-1"
                :title="item.description ? `${item.scope} - ${item.description}` : item.scope"
              >
                <span>{{ item.scope }}</span>
                <span v-if="item.path" class="text-[9px] opacity-70">({{ item.method || '*' }} {{ item.path }})</span>
              </button>
            </div>
          </div>
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block font-semibold text-slate-300 mb-1">レートリミット (RPM)</label>
            <input
              v-model.number="newKeyForm.rate_limit_rpm"
              type="number"
              min="0"
              class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-slate-100 focus:outline-none focus:border-cyan-500"
            />
          </div>
          <div>
            <label class="block font-semibold text-slate-300 mb-1">月間クォータ (0 = 無制限)</label>
            <input
              v-model.number="newKeyForm.monthly_quota"
              type="number"
              min="0"
              class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-slate-100 focus:outline-none focus:border-cyan-500"
            />
          </div>
        </div>

        <div class="grid grid-cols-2 gap-3 items-start">
          <div>
            <label class="block font-semibold text-slate-300 mb-1">有効期限 (Expires In)</label>
            <select
              v-model.number="newKeyForm.expires_in"
              class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-slate-100 focus:outline-none focus:border-cyan-500 cursor-pointer"
            >
              <option :value="0">無期限</option>
              <option :value="604800">7日間</option>
              <option :value="2592000">30日間</option>
              <option :value="7776000">90日間</option>
              <option :value="31536000">365日間</option>
            </select>
          </div>
          <label class="flex items-start gap-2.5 p-2.5 mt-4 bg-slate-950/60 border border-slate-800 rounded-xl cursor-pointer hover:border-indigo-500/50 transition-colors">
            <input
              v-model="newKeyForm.allow_self_rotate"
              type="checkbox"
              class="mt-0.5 accent-cyan-500 cursor-pointer"
            />
            <div>
              <div class="font-semibold text-slate-200">セルフ・ローテーション許可</div>
              <div class="text-[10px] text-slate-400 leading-snug">
                現行キー自身での <code class="text-indigo-300">/v1/keys/self/rotate</code> 実行を許可
              </div>
            </div>
          </label>
        </div>
      </div>

      <div class="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
        <button
          @click="emit('close')"
          class="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold cursor-pointer"
        >
          キャンセル
        </button>
        <button
          @click="emit('submit')"
          class="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-cyan-600/30 cursor-pointer"
        >
          発行する
        </button>
      </div>
    </div>
  </div>
</template>
