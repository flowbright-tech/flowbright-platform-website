<template>
  <div class="space-y-4">
    <UCard class="glass-panel overflow-hidden" :ui="{ body: { padding: 'p-0 sm:p-0' } }">
      <UTable :data="categories" :columns="columns"
        :empty-state="{ icon: 'i-heroicons-tag', label: $t('common.no_data') }">
        <!-- Image / Icon Column -->
        <template #image_url-cell="{ row }">
          <div class="flex items-center justify-center w-10 h-10 rounded-lg overflow-hidden shrink-0 border border-slate-200/50 dark:border-slate-800/50 bg-slate-50 dark:bg-slate-900/30">
            <img v-if="row.original.image_url" :src="row.original.image_url" class="w-full h-full object-cover" />
            <UIcon v-else name="i-heroicons-folder" class="w-5 h-5 text-indigo-500" />
          </div>
        </template>

        <!-- Name EN Column -->
        <template #name_en-cell="{ row }">
          <span class="text-sm font-bold text-slate-900 dark:text-white">
            {{ row.original.name_en || '-' }}
          </span>
        </template>

        <!-- Name TH Column -->
        <template #name_th-cell="{ row }">
          <span class="text-sm font-semibold text-slate-700 dark:text-slate-300">
            {{ row.original.name_th || '-' }}
          </span>
        </template>



        <!-- Service Flag Column -->
        <template #service_flg-cell="{ row }">
          <span
            v-if="row.original.service_flg"
            class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-indigo-500/15 text-indigo-800 border border-indigo-400/50 dark:bg-indigo-500/20 dark:text-indigo-300 dark:border-indigo-400/40"
          >
            <UIcon name="i-heroicons-wrench-screwdriver" class="w-3.5 h-3.5" />
            {{ $t('categories.type_service') || 'Service' }}
          </span>
          <span
            v-else
            class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200/80 dark:bg-slate-800/80 dark:text-slate-400 dark:border-slate-700"
          >
            <UIcon name="i-heroicons-cube" class="w-3.5 h-3.5" />
            {{ $t('categories.type_standard') || 'Stock Item' }}
          </span>
        </template>

        <!-- Sort Order Column -->
        <template #sort_order-cell="{ row }">
          <span class="text-slate-600 dark:text-slate-400 text-xs font-mono">
            {{ row.original.sort_order }}
          </span>
        </template>

        <!-- Status Column (Balanced size & high visibility in both light & dark themes) -->
        <template #is_active-cell="{ row }">
          <span
            :class="row.original.is_active
              ? 'bg-emerald-500/15 text-emerald-950 border border-emerald-400/60 dark:bg-emerald-500/25 dark:text-emerald-300 dark:border-emerald-400/50'
              : 'bg-slate-200/80 text-slate-900 border border-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'"
            class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold shadow-sm transition-all"
          >
            <span class="w-1.5 h-1.5 rounded-full" :class="row.original.is_active ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'"></span>
            {{ row.original.is_active ? $t('common.active') || 'Active' : $t('common.inactive') || 'Inactive' }}
          </span>
        </template>

        <!-- Created Date Column -->
        <template #created_at-cell="{ row }">
          <span class="text-slate-500 dark:text-slate-400 text-xs">
            {{ formatDate(row.original.created_at) }}
          </span>
        </template>

        <!-- Actions Column -->
        <template #actions-cell="{ row }">
          <div class="flex items-center justify-end gap-2">
            <UButton color="secondary" variant="ghost" icon="i-heroicons-pencil-square" size="md"
              @click="$emit('edit', row.original)" />
            <UButton color="error" variant="ghost" icon="i-heroicons-trash" size="md"
              @click="$emit('delete', row.original)" />
          </div>
        </template>
      </UTable>
    </UCard>

    <!-- Pagination & Stats Bar -->
    <div v-if="total > 0" class="flex flex-col sm:flex-row items-center justify-between gap-4 px-2 py-1">
      <div class="text-xs text-slate-500 dark:text-slate-400">
        {{ $t('common.showing_results', {
          from: ((page - 1) * pageSize) + 1, to: Math.min(page * pageSize, total), total
        })
        }}
      </div>

      <UPagination v-model:page="page" :items-per-page="pageSize" :total="total" size="sm"
        :active-button="{ color: 'primary' }" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { Category } from '../types'
const { t, locale } = useI18n()

defineProps<{
  categories: Category[]
  total: number
  pageSize: number
}>()

const page = defineModel<number>('page', { default: 1 })

defineEmits<{
  (e: 'edit', category: Category): void
  (e: 'delete', category: Category): void
}>()



const formatDate = (dateStr?: string) => {
  if (!dateStr) return '-'
  try {
    const date = new Date(dateStr)
    if (isNaN(date.getTime())) return '-'
    const day = String(date.getDate()).padStart(2, '0')
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    const month = months[date.getMonth()]
    const year = date.getFullYear()
    const hours = String(date.getHours()).padStart(2, '0')
    const minutes = String(date.getMinutes()).padStart(2, '0')
    return `${day}-${month}-${year} ${hours}:${minutes}`
  } catch (e) {
    return '-'
  }
}

const columns = computed(() => [
  { accessorKey: 'image_url', header: '' },
  { accessorKey: 'name_en', header: t('categories.col_name_en') || 'Name (EN)' },
  { accessorKey: 'name_th', header: t('categories.col_name_th') || 'Name (TH)' },
  { accessorKey: 'service_flg', header: t('categories.col_service_flg') || 'Category Type' },
  { accessorKey: 'sort_order', header: t('categories.col_sort_order') || 'Sort Order' },
  { accessorKey: 'is_active', header: t('categories.col_status') || 'Status' },
  { accessorKey: 'created_at', header: t('categories.col_created_at') || 'Created Date' },
  { accessorKey: 'actions', header: t('categories.col_actions') || 'Actions', class: 'text-right' }
])
</script>
