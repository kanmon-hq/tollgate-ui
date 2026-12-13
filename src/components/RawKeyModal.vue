<script setup lang="ts">
import { AlertTriangle, CheckCircle2 } from '@lucide/vue'
import { KanmonAlert, KanmonButton, KanmonCopyField, KanmonModal } from '@kanmon-hq/kanmon-ui'

defineProps<{
  open: boolean
  rawKey: string
  keyName: string
}>()

const emit = defineEmits<{ close: [] }>()
</script>

<template>
  <KanmonModal
    :open="open"
    size="medium"
    title="API キーが発行されました"
    :subtitle="keyName"
    :closable="false"
    @close="emit('close')"
  >
    <template #icon><CheckCircle2 class="w-5 h-5 text-emerald-400" /></template>

    <div class="space-y-4">
      <KanmonAlert variant="warning" title="重要: このキーは二度と表示されません">
        <template #icon><AlertTriangle class="w-4 h-4 text-amber-400" /></template>
        安全なキーストアまたはシークレットマネージャーに今すぐ保存してください。
      </KanmonAlert>

      <KanmonCopyField
        :value="rawKey"
        label="生成された生の API キー (Raw API Key)"
        copy-label="コピー"
        copied-label="コピー完了"
      />
    </div>

    <template #footer>
      <div class="flex justify-end">
        <KanmonButton variant="primary" size="small" @click="emit('close')">
          保存した・閉じる
        </KanmonButton>
      </div>
    </template>
  </KanmonModal>
</template>
