<template>
  <div class="p-4 glass-panel rounded-2xl mb-6 space-y-3">
    <div class="flex flex-col lg:flex-row lg:items-end justify-between gap-3">
      <!-- Left / Center Controls: Search + Date Range Picker -->
      <div class="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-end gap-3 flex-1">
        <!-- Search Bar -->
        <UFormField :label="$t('orders.filter_search') || 'Search'" class="flex-1 min-w-[220px] max-w-md">
          <UInput
            v-model="searchQuery"
            icon="i-heroicons-magnifying-glass"
            :placeholder="$t('orders.search_placeholder') || 'Search orders...'"
            size="md"
            class="w-full"
          >
            <template #trailing>
              <UButton
                v-if="searchQuery"
                color="neutral"
                variant="ghost"
                icon="i-lucide-circle-x"
                size="xs"
                class="mr-1"
                @click="searchQuery = ''"
              />
            </template>
          </UInput>
        </UFormField>

        <!-- Start Date Picker -->
        <UFormField :label="$t('orders.start_date') || 'Start Date'" class="w-full sm:w-44">
          <UInput
            v-model="startDate"
            type="date"
            :max="endDate || undefined"
            icon="i-heroicons-calendar"
            size="md"
            class="w-full font-mono text-xs"
          />
        </UFormField>

        <!-- End Date Picker -->
        <UFormField :label="$t('orders.end_date') || 'End Date'" class="w-full sm:w-44">
          <UInput
            v-model="endDate"
            type="date"
            :min="startDate || undefined"
            icon="i-heroicons-calendar"
            size="md"
            class="w-full font-mono text-xs"
          />
        </UFormField>

        <!-- Clear Date Range Button -->
        <UButton
          v-if="startDate || endDate"
          color="neutral"
          variant="soft"
          icon="i-heroicons-x-mark"
          size="md"
          class="font-semibold shrink-0"
          @click="clearDateRange"
        >
          {{ $t('common.reset') || 'Reset' }}
        </UButton>
      </div>

      <!-- Create Order Button -->
      <UButton
        color="primary"
        icon="i-heroicons-plus"
        size="md"
        class="font-semibold shadow-sm shrink-0"
        @click="$emit('open-create')"
      >
        {{ $t('orders.add_order') || 'Add Order' }}
      </UButton>
    </div>

    <!-- Validation Warning if start_date > end_date -->
    <div
      v-if="startDate && endDate && startDate > endDate"
      class="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs font-medium text-rose-600 dark:text-rose-400 flex items-center gap-2"
    >
      <UIcon name="i-heroicons-exclamation-triangle" class="w-4 h-4 shrink-0 text-rose-500" />
      <span>{{ $t('orders.invalid_date_range') || 'Start date cannot be after end date' }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
const searchQuery = defineModel<string>('searchQuery', { default: '' })
const startDate = defineModel<string>('startDate', { default: '' })
const endDate = defineModel<string>('endDate', { default: '' })

defineEmits<{
  (e: 'open-create'): void
}>()

const clearDateRange = () => {
  startDate.value = ''
  endDate.value = ''
}
</script>
