<script setup lang="ts">
import { toRefs } from 'vue'
import type { ScopeItem, TollgateKey } from '../types'

type EditKeyForm = {
  name: string
  scopes: string[]
  rate_limit_rpm: number
  monthly_quota: number
  allow_self_rotate: boolean
  expires_in_mode: 'keep' | '0' | '604800' | '2592000' | '7776000' | '31536000'
}

const props = defineProps<{
  open: boolean
  editingKey: TollgateKey | null
  availableScopes: ScopeItem[]
}>()
const emit = defineEmits<{ close: []; submit: [] }>()
const editKeyForm = defineModel<EditKeyForm>('form', { required: true })
const editScopeInput = defineModel<string>('scopeInput', { required: true })
const { editingKey } = toRefs(props)

function addScopeToEditKey(scope: string) {
  const value = scope.trim()
  if (value && !editKeyForm.value.scopes.includes(value)) {
    editKeyForm.value.scopes.push(value)
  }
}

function removeScopeFromEditKey(scope: string) {
  editKeyForm.value.scopes = editKeyForm.value.scopes.filter((item) => item !== scope)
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

function formatExpiresAt(expiresAt?: number): string {
  return expiresAt ? new Date(expiresAt * 1000).toLocaleString('ja-JP') : '無期限'
}

function isKeyExpired(expiresAt?: number): boolean {
  return !!expiresAt && expiresAt * 1000 < Date.now()
}
</script>

<template>
  <div v-if="open && editingKey" class="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
    <div class="bg-slate-900 border border-slate-800 rounded-3xl max-w-lg w-full p-6 space-y-5 shadow-2xl">
      <div class="flex items-center justify-between border-b border-slate-800 pb-3">
        <h3 class="text-base font-bold text-white">API キー設定の更新</h3>
        <button @click="emit('close')" class="text-slate-400 hover:text-white cursor-pointer">&times;</button>
      </div>

      <div class="space-y-4 text-xs">
        <div>
          <label class="block font-semibold text-slate-300 mb-1">キー名称</label>
          <input
            v-model="editKeyForm.name"
            type="text"
            class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-slate-100 focus:outline-none focus:border-cyan-500"
          />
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
              v-for="s in editKeyForm.scopes"
              :key="s"
              class="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-cyan-950/80 border border-cyan-800/80 text-cyan-300 font-mono text-[11px]"
            >
              {{ s }}
              <button
                type="button"
                @click="removeScopeFromEditKey(s)"
                class="text-cyan-400 hover:text-white ml-0.5 cursor-pointer font-bold"
              >
                &times;
              </button>
            </span>
            <span v-if="!editKeyForm.scopes || editKeyForm.scopes.length === 0" class="text-slate-500 text-[11px] italic">
              スコープが設定されていません (制限なし)
            </span>
          </div>

          <!-- スコープ直接追加フォーム -->
          <div class="flex items-center gap-2">
            <input
              v-model="editScopeInput"
              @keydown.enter.prevent="handleAddEditScope"
              type="text"
              placeholder="カスタムスコープを入力して Enter または追加"
              class="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5 text-slate-100 placeholder-slate-600 focus:outline-none focus:border-cyan-500 text-xs font-mono"
            />
            <button
              type="button"
              @click="handleAddEditScope"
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
                @click="toggleScopeInEditKey(item.scope)"
                :class="editKeyForm.scopes.includes(item.scope) ? 'bg-cyan-600 text-white border-cyan-500 font-bold' : 'bg-slate-900 text-slate-400 hover:text-slate-200 border-slate-800 hover:border-slate-700'"
                class="px-2 py-0.5 rounded-lg border text-[11px] font-mono transition-colors cursor-pointer flex items-center gap-1"
                :title="item.description ? `${item.scope} - ${item.description}` : item.scope"
              >
                <span>{{ item.scope }}</span>
                <span v-if="item.path" class="text-[9px] opacity-70">({{ item.method || '*' }} {{ item.path }})</span>
              </button>
            </div>
          </div>
        </div>

        <div>
          <label class="block font-semibold text-slate-300 mb-1">レートリミット (RPM)</label>
          <input
            v-model.number="editKeyForm.rate_limit_rpm"
            type="number"
            min="0"
            class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-slate-100 focus:outline-none focus:border-cyan-500"
          />
        </div>

        <div>
          <label class="block font-semibold text-slate-300 mb-1">月間クォータ (0 = 無制限)</label>
          <input
            v-model.number="editKeyForm.monthly_quota"
            type="number"
            min="0"
            class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-slate-100 focus:outline-none focus:border-cyan-500"
          />
        </div>

        <div>
          <div class="flex items-center justify-between mb-1">
            <label class="font-semibold text-slate-300">有効期限の変更</label>
            <span class="text-[10px] font-mono" :class="isKeyExpired(editingKey.expires_at) ? 'text-rose-400' : 'text-slate-400'">
              現在: {{ formatExpiresAt(editingKey.expires_at) }}
            </span>
          </div>
          <select
            v-model="editKeyForm.expires_in_mode"
            class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-slate-100 focus:outline-none focus:border-cyan-500 cursor-pointer"
          >
            <option value="keep">変更しない</option>
            <option value="0">無期限に変更</option>
            <option value="604800">今から 7日間に設定</option>
            <option value="2592000">今から 30日間に設定</option>
            <option value="7776000">今から 90日間に設定</option>
            <option value="31536000">今から 365日間に設定</option>
          </select>
        </div>

        <label class="flex items-start gap-2.5 p-3 bg-slate-950/60 border border-slate-800 rounded-xl cursor-pointer hover:border-indigo-500/50 transition-colors">
          <input
            v-model="editKeyForm.allow_self_rotate"
            type="checkbox"
            class="mt-0.5 accent-cyan-500 cursor-pointer"
          />
          <div>
            <div class="font-semibold text-slate-200">セルフ・ローテーション許可 (allow_self_rotate)</div>
            <div class="text-[10px] text-slate-400 leading-snug">
              有効にすると、このキー自身の Bearer トークンで <code class="text-indigo-300">/v1/keys/self/rotate</code> を実行可能になる
            </div>
          </div>
        </label>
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
          class="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl text-xs font-bold cursor-pointer"
        >
          更新を保存
        </button>
      </div>
    </div>
  </div>
</template>
