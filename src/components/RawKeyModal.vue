<script setup lang="ts">
import { AlertTriangle, Check, CheckCircle2, Copy } from '@lucide/vue'
import { toRefs } from 'vue'

const props = defineProps<{
  open: boolean
  rawKey: string
  keyName: string
  copySuccess: boolean
}>()
const emit = defineEmits<{ copy: []; close: [] }>()
const { rawKey, keyName, copySuccess } = toRefs(props)
</script>

<template>
  <div v-if="open" class="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
    <div class="bg-slate-900 border border-emerald-800/60 rounded-3xl max-w-lg w-full p-6 space-y-5 shadow-2xl animate-in fade-in zoom-in-95">
      <div class="flex items-center gap-3">
        <div class="p-2.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
          <CheckCircle2 class="w-6 h-6" />
        </div>
        <div>
          <h3 class="text-base font-bold text-white">API キーが発行されました</h3>
          <p class="text-xs text-slate-400">{{ keyName }}</p>
        </div>
      </div>

      <div class="p-4 bg-amber-950/40 border border-amber-800/60 rounded-2xl space-y-2">
        <div class="flex items-center gap-2 text-amber-400 text-xs font-bold">
          <AlertTriangle class="w-4 h-4" />
          <span>重要: このキーは二度と表示されません</span>
        </div>
        <p class="text-[11px] text-amber-200/80 leading-relaxed">
          安全なキーストアまたはシークレットマネージャーに今すぐ保存してください。
        </p>
      </div>

      <div class="space-y-1.5">
        <label class="text-xs font-semibold text-slate-400">生成された生の API キー (Raw API Key)</label>
        <div class="flex items-center gap-2 bg-slate-950 border border-slate-700/80 rounded-xl p-2.5">
          <span class="flex-1 font-mono text-xs text-emerald-300 select-all break-all">{{ rawKey }}</span>
          <button
            @click="emit('copy')"
            class="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors"
          >
            <Check v-if="copySuccess" class="w-3.5 h-3.5 text-emerald-400" />
            <Copy v-else class="w-3.5 h-3.5" />
            <span>{{ copySuccess ? 'コピー完了' : 'コピー' }}</span>
          </button>
        </div>
      </div>

      <div class="flex justify-end pt-2">
        <button
          @click="emit('close')"
          class="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-emerald-600/30 cursor-pointer"
        >
          保存した・閉じる
        </button>
      </div>
    </div>
  </div>
</template>
