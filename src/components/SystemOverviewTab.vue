<script setup lang="ts">
import { Layers, Lock, RotateCw, Sliders } from '@lucide/vue'
import { KanmonBadge, KanmonDataTable, KanmonFeatureGrid } from '@kanmon-hq/kanmon-ui'
import type { KanmonBadgeTone, KanmonFeatureItem, KanmonTableColumn } from '@kanmon-hq/kanmon-ui'
import type { ScopeItem } from '../types'

defineProps<{ availableScopes: ScopeItem[] }>()

const features: KanmonFeatureItem[] = [
  {
    title: 'Tollgate アーキテクチャ',
    description: 'Tollgate はマルチテナント環境における API キーの発行・暗号化保管・レートリミット（Redis Token Bucket）・動的ローテーションを提供する認証認可プロキシゲートウェイです。',
    icon: Layers,
    accent: 'cyan'
  },
  {
    title: 'Graceful ローテーション',
    description: 'API キーのローテーション時、即座に旧キーを破棄せず、設定された猶予期間（デフォルト24時間）は新旧両方のキーでリクエストを受け付けるため、クライアント側のダウンタイムゼロ更新を実現します。',
    icon: RotateCw,
    accent: 'indigo'
  },
  {
    title: 'Fail-Fast セキュリティ',
    description: 'ヘッダーで指定されたテナントIDとキーの属性値が一致しない場合や、クォータ超過・失効キーのアクセスは即座に 403 Forbidden で遮断し、バックエンドへの不正侵入を防ぎます。',
    icon: Lock,
    accent: 'emerald'
  }
]

const columns: KanmonTableColumn[] = [
  { key: 'scope', label: 'スコープ識別子' },
  { key: 'path', label: '対象パス / ルートプレフィックス', mono: true },
  { key: 'method', label: 'HTTP メソッド' },
  { key: 'description', label: 'ルール概要' },
  { key: 'source', label: 'ソース元' }
]

function methodTone(method?: string): KanmonBadgeTone {
  if (method === 'GET') return 'emerald'
  if (method === 'POST') return 'indigo'
  if (method === 'PUT' || method === 'PATCH') return 'amber'
  if (method === 'DELETE') return 'rose'
  return 'neutral'
}
</script>

<template>
  <div class="space-y-6">
    <KanmonFeatureGrid :items="features" :columns="3" />

    <KanmonDataTable
      title="設定可能スコープ & パス認可ルール一覧"
      :count="availableScopes.length"
      :columns="columns"
      :rows="availableScopes"
      :row-key="(item) => `${item.scope}:${item.path || ''}:${item.method || ''}`"
      empty-message="設定可能なスコープはまだ定義されていません。"
    >
      <template #icon><Sliders class="w-4 h-4 text-cyan-400" /></template>

      <template #cell-scope="{ row }">
        <KanmonBadge tone="cyan" mono>{{ row.scope }}</KanmonBadge>
      </template>

      <template #cell-path="{ row }">
        <span v-if="row.prefix || row.path">{{ (row.prefix || '') + (row.path || '') }}</span>
        <span v-else class="text-slate-500">-</span>
      </template>

      <template #cell-method="{ row }">
        <KanmonBadge v-if="row.method" :tone="methodTone(row.method)" mono uppercase>{{ row.method }}</KanmonBadge>
        <span v-else class="text-slate-500 font-mono text-xs">ANY</span>
      </template>

      <template #cell-description="{ row }">
        {{ row.description || '-' }}
      </template>

      <template #cell-source="{ row }">
        <KanmonBadge :tone="row.source === 'path_rule' ? 'cyan' : 'indigo'" mono>
          {{ row.source === 'path_rule' ? 'パス詳細ルール' : 'ルート定義' }}
        </KanmonBadge>
      </template>
    </KanmonDataTable>
  </div>
</template>
