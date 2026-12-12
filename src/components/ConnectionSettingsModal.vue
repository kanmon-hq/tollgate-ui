<script setup lang="ts">
import { AlertCircle, CheckCircle2, RefreshCw, RotateCcw, Settings } from '@lucide/vue'
import { KanmonButton, KanmonModal } from '@kanmon-hq/kanmon-ui'
import { toRefs } from 'vue'

type SettingsForm = {
  apiBaseUrl: string
  adminToken: string
}

const props = defineProps<{
  open: boolean
  settingsForm: SettingsForm
  testingConnection: boolean
  testResult: { ok: boolean; message: string; service?: string } | null
  isCustomizedEndpoint: boolean
  defaultEnvBaseUrl: string
  defaultEnvAdminToken: string
}>()
const emit = defineEmits<{ close: []; test: []; reset: []; save: [] }>()
const settingsForm = defineModel<SettingsForm>('settingsForm', { required: true })
const {
  testingConnection,
  testResult,
  isCustomizedEndpoint,
  defaultEnvBaseUrl,
  defaultEnvAdminToken
} = toRefs(props)
</script>

<template>
  <KanmonModal :open="open" size="medium">
    <template #header>
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-2.5">
          <div class="p-2 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
            <Settings class="w-5 h-5" />
          </div>
          <div>
            <h3 class="text-base font-bold text-white">接続エンドポイント設定</h3>
            <p class="text-[11px] text-slate-400">Nginx リバースプロキシや API Gateway の接続先 URL を変更</p>
          </div>
        </div>
        <button @click="emit('close')" class="text-slate-400 hover:text-white cursor-pointer text-lg">&times;</button>
      </div>
    </template>

      <div class="space-y-4 text-xs">
        <div>
          <div class="flex items-center justify-between mb-1">
            <label class="font-semibold text-slate-300">API Base URL (エンドポイント)</label>
            <span class="text-[10px] text-slate-500 font-mono">
              環境変数: {{ defaultEnvBaseUrl || '(未設定)' }}
            </span>
          </div>
          <div class="relative">
            <input
              v-model="settingsForm.apiBaseUrl"
              type="text"
              placeholder="例: http://localhost:8000 または /api"
              class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-slate-100 font-mono text-xs placeholder-slate-600 focus:outline-none focus:border-cyan-500"
            />
          </div>
          <p class="text-[11px] text-slate-400 mt-1">
            ※ 空文字の場合は同一オリジン（<code>/v1/...</code>）または Vite プロキシを使用します。
          </p>
        </div>

        <div>
          <div class="flex items-center justify-between mb-1">
            <label class="font-semibold text-slate-300">Admin Secret トークン (Bearer / X-Admin-Secret)</label>
            <span class="text-[10px] text-slate-500 font-mono">
              環境変数: {{ defaultEnvAdminToken ? '******' : '(未設定)' }}
            </span>
          </div>
          <input
            v-model="settingsForm.adminToken"
            type="password"
            placeholder="admin-secret-key-for-local-dev"
            class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-slate-100 font-mono text-xs placeholder-slate-600 focus:outline-none focus:border-cyan-500"
          />
        </div>

        <!-- 接続テスト結果表示 -->
        <div
          v-if="testResult"
          :class="testResult.ok ? 'bg-emerald-950/40 border-emerald-800 text-emerald-300' : 'bg-rose-950/40 border-rose-800 text-rose-300'"
          class="p-3 border rounded-xl flex items-center gap-2.5"
        >
          <CheckCircle2 v-if="testResult.ok" class="w-4 h-4 text-emerald-400 shrink-0" />
          <AlertCircle v-else class="w-4 h-4 text-rose-400 shrink-0" />
          <span class="text-[11px] leading-relaxed">{{ testResult.message }}</span>
        </div>
      </div>

    <template #footer>
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <KanmonButton
            @click="emit('test')"
            :disabled="testingConnection"
            variant="secondary"
            size="small"
          >
            <RefreshCw class="w-3.5 h-3.5" :class="{ 'animate-spin': testingConnection }" />
            <span>{{ testingConnection ? 'テスト中...' : '接続テスト' }}</span>
          </KanmonButton>
          <KanmonButton
            v-if="isCustomizedEndpoint"
            @click="emit('reset')"
            variant="quiet"
            size="small"
            title="環境変数・Propsの初期値に戻す"
          >
            <RotateCcw class="w-3.5 h-3.5" />
            <span>初期値に戻す</span>
          </KanmonButton>
        </div>

        <div class="flex items-center gap-2">
          <KanmonButton
            @click="emit('close')"
            variant="secondary"
            size="small"
          >
            キャンセル
          </KanmonButton>
          <KanmonButton
            @click="emit('save')"
            variant="primary"
            size="small"
          >
            保存して接続
          </KanmonButton>
        </div>
      </div>
    </template>
  </KanmonModal>
</template>
