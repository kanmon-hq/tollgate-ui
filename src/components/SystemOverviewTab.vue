<script setup lang="ts">
import { Layers, Lock, RotateCw, Sliders } from '@lucide/vue'
import { KanmonPanel } from '@kanmon-hq/kanmon-ui'
import type { ScopeItem } from '../types'

defineProps<{ availableScopes: ScopeItem[] }>()
</script>

<template>
  <div class="space-y-6">
    <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
      <div class="bg-slate-900/60 rounded-2xl border border-slate-800 p-5 space-y-3">
        <div class="flex items-center gap-2 text-cyan-400">
          <Layers class="w-5 h-5" />
          <h3 class="font-bold text-white text-sm">Tollgate アーキテクチャ</h3>
        </div>
        <p class="text-xs text-slate-400 leading-relaxed">
          Tollgate はマルチテナント環境における API キーの発行・暗号化保管・レートリミット（Redis Token Bucket）・動的ローテーションを提供する認証認可プロキシゲートウェイです。
        </p>
      </div>

      <div class="bg-slate-900/60 rounded-2xl border border-slate-800 p-5 space-y-3">
        <div class="flex items-center gap-2 text-indigo-400">
          <RotateCw class="w-5 h-5" />
          <h3 class="font-bold text-white text-sm">Graceful ローテーション</h3>
        </div>
        <p class="text-xs text-slate-400 leading-relaxed">
          API キーのローテーション時、即座に旧キーを破棄せず、設定された猶予期間（デフォルト24時間）は新旧両方のキーでリクエストを受け付けるため、クライアント側のダウンタイムゼロ更新を実現します。
        </p>
      </div>

      <div class="bg-slate-900/60 rounded-2xl border border-slate-800 p-5 space-y-3">
        <div class="flex items-center gap-2 text-emerald-400">
          <Lock class="w-5 h-5" />
          <h3 class="font-bold text-white text-sm">Fail-Fast セキュリティ</h3>
        </div>
        <p class="text-xs text-slate-400 leading-relaxed">
          ヘッダーで指定されたテナントIDとキーの属性値が一致しない場合や、クォータ超過・失効キーのアクセスは即座に 403 Forbidden で遮断し、バックエンドへの不正侵入を防ぎます。
        </p>
      </div>
    </div>

    <!-- 設定可能スコープ & パス認可ルール一覧テーブル -->
    <KanmonPanel padding="none" overflow="hidden" class="shadow-xl">
      <div class="p-4 border-b border-slate-800 flex items-center justify-between">
        <div class="flex items-center gap-2">
          <Sliders class="w-4 h-4 text-cyan-400" />
          <h3 class="text-sm font-bold text-white">設定可能スコープ &amp; パス認可ルール一覧</h3>
        </div>
        <span class="text-xs text-slate-400 font-mono">合計 {{ availableScopes.length }} 件</span>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse text-xs sm:text-sm">
          <thead>
            <tr class="border-b border-slate-800 bg-slate-950/40 text-slate-400 font-semibold text-[11px] uppercase tracking-wider">
              <th class="py-3 px-4">スコープ識別子</th>
              <th class="py-3 px-4">対象パス / ルートプレフィックス</th>
              <th class="py-3 px-4">HTTP メソッド</th>
              <th class="py-3 px-4">ルール概要</th>
              <th class="py-3 px-4">ソース元</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-800/60 text-slate-200">
            <tr
              v-for="item in availableScopes"
              :key="item.scope + ':' + (item.path || '') + ':' + (item.method || '')"
              class="hover:bg-slate-800/30 transition-colors"
            >
              <td class="py-3 px-4 font-mono font-bold text-cyan-400">
                <span class="px-2 py-0.5 rounded bg-cyan-950/80 border border-cyan-800/60 text-cyan-300">
                  {{ item.scope }}
                </span>
              </td>
              <td class="py-3 px-4 font-mono text-slate-300">
                <span v-if="item.prefix || item.path">{{ (item.prefix || '') + (item.path || '') }}</span>
                <span v-else class="text-slate-500">-</span>
              </td>
              <td class="py-3 px-4 font-mono">
                <span
                  v-if="item.method"
                  class="px-2 py-0.5 rounded text-[10px] font-bold"
                  :class="{
                    'bg-emerald-950 text-emerald-400 border border-emerald-800': item.method === 'GET',
                    'bg-indigo-950 text-indigo-400 border border-indigo-800': item.method === 'POST',
                    'bg-amber-950 text-amber-400 border border-amber-800': item.method === 'PUT' || item.method === 'PATCH',
                    'bg-rose-950 text-rose-400 border border-rose-800': item.method === 'DELETE'
                  }"
                >
                  {{ item.method }}
                </span>
                <span v-else class="text-slate-500 font-mono text-xs">ANY</span>
              </td>
              <td class="py-3 px-4 text-slate-300 text-xs">
                {{ item.description || '-' }}
              </td>
              <td class="py-3 px-4">
                <span
                  class="px-2 py-0.5 rounded text-[10px] font-mono border"
                  :class="{
                    'bg-cyan-950/60 text-cyan-400 border-cyan-800/60': item.source === 'path_rule',
                    'bg-indigo-950/60 text-indigo-400 border-indigo-800/60': item.source === 'route'
                  }"
                >
                  {{ item.source === 'path_rule' ? 'パス詳細ルール' : 'ルート定義' }}
                </span>
              </td>
            </tr>
            <tr v-if="availableScopes.length === 0">
              <td colspan="5" class="py-8 text-center text-slate-500">
                設定可能なスコープはまだ定義されていません。
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </KanmonPanel>
  </div>
</template>
