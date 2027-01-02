<template>
  <UCard class="glass-panel overflow-hidden" :ui="{ body: { padding: 'p-4 sm:p-6' } }">
    <template #header>
      <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div class="flex items-start gap-3 min-w-0">
          <div class="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 mt-0.5">
            <UIcon name="i-heroicons-fire" class="w-5 h-5" />
          </div>
          <div class="min-w-0 space-y-1">
            <div class="flex flex-wrap items-center gap-2">
              <h2 class="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white leading-snug">
                {{ $t('insight_dashboard.top_sales_title') }}
              </h2>
              <button
                v-if="selectedMonth > 0"
                type="button"
                class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-[11px] font-bold bg-indigo-500/12 text-indigo-700 dark:text-indigo-300 border border-indigo-500/25 hover:bg-indigo-500/20 transition-colors cursor-pointer"
                @click="$emit('clear-month')"
              >
                <span>{{ currentPeriodBadge }}</span>
                <UIcon name="i-heroicons-x-mark" class="w-3.5 h-3.5" />
              </button>
            </div>
            <!-- Readable MMM Date Range Comparison -->
            <div class="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 font-semibold">
                <UIcon name="i-heroicons-calendar" class="w-3.5 h-3.5" />
                <span>{{ currentRangeFormatted }}</span>
              </span>
              <span class="font-extrabold uppercase text-[10px] text-slate-400 px-0.5">{{ $t('insight_dashboard.vs_label') }}</span>
              <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold">
                <span>{{ compareRangeFormatted }}</span>
              </span>
            </div>
          </div>
        </div>

        <!-- Quick Ranking Controls: Sort By + Limit -->
        <div class="flex flex-wrap items-center gap-2 shrink-0">
          <div class="inline-flex items-center p-1 rounded-xl bg-slate-100/90 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80 overflow-x-auto max-w-full">
            <button
              v-for="opt in sortOptions"
              :key="opt.value"
              type="button"
              class="px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer whitespace-nowrap"
              :class="sortBy === opt.value
                ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs ring-1 ring-slate-200/80 dark:ring-slate-700'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'"
              @click="$emit('update:sortBy', opt.value)"
            >
              {{ opt.label }}
            </button>
          </div>

          <USelectMenu
            :model-value="limit"
            :items="limitOptions"
            value-key="value"
            label-key="label"
            size="xs"
            class="w-24"
            @update:model-value="onSelectLimit"
          />
        </div>
      </div>
    </template>

    <div class="space-y-5">
      <!-- Scoped Period Side-by-Side Comparison Strip -->
      <div
        v-if="topSales.compare"
        class="grid grid-cols-2 xl:grid-cols-4 gap-3"
      >
        <div class="p-3.5 rounded-xl bg-slate-50/90 dark:bg-slate-800/45 border border-slate-200/70 dark:border-slate-800 space-y-1.5">
          <div class="flex items-center justify-between gap-2">
            <span class="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {{ $t('insight_dashboard.kpi_income') }}
            </span>
            <span class="px-1.5 py-0.5 rounded-md text-[10px] font-mono font-bold" :class="deltaClass(topSales.compare.delta.income_growth_pct)">
              {{ formatInsightGrowth(topSales.compare.delta.income_growth_pct) }}
            </span>
          </div>
          <div class="text-base sm:text-lg font-extrabold font-mono text-indigo-600 dark:text-indigo-400 tabular-nums truncate">
            ฿{{ formatInsightNumber(topSales.compare.current.income) }}
          </div>
          <div class="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums truncate">
            {{ comparePeriodBadge }}: ฿{{ formatInsightNumber(topSales.compare.compare.income) }}
          </div>
        </div>

        <div class="p-3.5 rounded-xl bg-slate-50/90 dark:bg-slate-800/45 border border-slate-200/70 dark:border-slate-800 space-y-1.5">
          <div class="flex items-center justify-between gap-2">
            <span class="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {{ $t('insight_dashboard.kpi_profit') }}
            </span>
            <span class="px-1.5 py-0.5 rounded-md text-[10px] font-mono font-bold" :class="deltaClass(topSales.compare.delta.profit_growth_pct)">
              {{ formatInsightGrowth(topSales.compare.delta.profit_growth_pct) }}
            </span>
          </div>
          <div class="text-base sm:text-lg font-extrabold font-mono text-emerald-600 dark:text-emerald-400 tabular-nums truncate">
            ฿{{ formatInsightNumber(topSales.compare.current.profit) }}
          </div>
          <div class="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums truncate">
            {{ comparePeriodBadge }}: ฿{{ formatInsightNumber(topSales.compare.compare.profit) }}
          </div>
        </div>

        <div class="p-3.5 rounded-xl bg-slate-50/90 dark:bg-slate-800/45 border border-slate-200/70 dark:border-slate-800 space-y-1.5">
          <div class="flex items-center justify-between gap-2">
            <span class="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {{ $t('insight_dashboard.kpi_total_sales') }}
            </span>
            <span class="px-1.5 py-0.5 rounded-md text-[10px] font-mono font-bold" :class="deltaClass(topSales.compare.delta.total_sales_growth_pct)">
              {{ formatInsightGrowth(topSales.compare.delta.total_sales_growth_pct) }}
            </span>
          </div>
          <div class="text-base sm:text-lg font-extrabold font-mono text-slate-900 dark:text-white tabular-nums truncate">
            ฿{{ formatInsightNumber(topSales.compare.current.total_sales) }}
          </div>
          <div class="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums truncate">
            {{ comparePeriodBadge }}: ฿{{ formatInsightNumber(topSales.compare.compare.total_sales) }}
          </div>
        </div>

        <div class="p-3.5 rounded-xl bg-slate-50/90 dark:bg-slate-800/45 border border-slate-200/70 dark:border-slate-800 space-y-1.5">
          <div class="flex items-center justify-between gap-2">
            <span class="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {{ $t('insight_dashboard.kpi_orders') }}
            </span>
            <span class="px-1.5 py-0.5 rounded-md text-[10px] font-mono font-bold" :class="deltaClass(topSales.compare.delta.total_orders_growth_pct)">
              {{ formatInsightGrowth(topSales.compare.delta.total_orders_growth_pct) }}
            </span>
          </div>
          <div class="text-base sm:text-lg font-extrabold font-mono text-slate-900 dark:text-white tabular-nums truncate">
            {{ formatInt(topSales.compare.current.total_orders) }}
            <span class="text-xs font-sans font-semibold text-slate-500">{{ $t('dashboard.orders_unit') }}</span>
          </div>
          <div class="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums truncate">
            {{ $t('insight_dashboard.units_sold') }}: {{ formatInt(topSales.compare.current.total_units_sold) }}
            ({{ comparePeriodBadge }}: {{ formatInt(topSales.compare.compare.total_orders) }})
          </div>
        </div>
      </div>

      <!-- Dimension Tabs + Quick Search -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="inline-flex items-center p-1 rounded-xl bg-slate-100/90 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80 w-full sm:w-auto overflow-x-auto">
          <button
            v-for="tab in dimensionTabs"
            :key="tab.value"
            type="button"
            class="flex-1 sm:flex-none px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
            :class="activeTab === tab.value
              ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs ring-1 ring-slate-200/80 dark:ring-slate-700'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'"
            @click="activeTab = tab.value; expandedKey = null"
          >
            <UIcon :name="tab.icon" class="w-4 h-4 shrink-0" />
            <span>{{ tab.label }}</span>
            <span class="px-1.5 py-0.5 rounded-md text-[10px] font-mono bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
              {{ tab.count }}
            </span>
          </button>
        </div>

        <UInput
          v-if="activeTab !== 'payment'"
          v-model="searchText"
          icon="i-heroicons-magnifying-glass"
          size="sm"
          :placeholder="$t('insight_dashboard.top_sales_search')"
          class="w-full sm:w-64"
        />
      </div>

      <!-- TAB 1: TOP PRODUCTS COMPARISON -->
      <div v-if="activeTab === 'product'">
        <div v-if="filteredProducts.length === 0" class="py-12 text-center text-sm font-semibold text-slate-400">
          {{ $t('insight_dashboard.no_top_sales_data') }}
        </div>
        <div v-else class="overflow-x-auto rounded-xl border border-slate-200/70 dark:border-slate-800/80">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="border-b border-slate-200/80 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/60 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <th class="py-3 px-3.5 w-12 text-center">#</th>
                <th class="py-3 px-3.5">{{ $t('insight_dashboard.col_product') }}</th>
                <th class="py-3 px-3.5 text-right">{{ currentPeriodBadge }}</th>
                <th class="py-3 px-3.5 text-right">{{ comparePeriodBadge }}</th>
                <th class="py-3 px-3.5 text-right">{{ $t('insight_dashboard.col_growth') }}</th>
                <th class="py-3 px-3.5 text-right">{{ $t('insight_dashboard.col_share') }}</th>
                <th class="py-3 px-3.5 text-right">{{ $t('insight_dashboard.margin_label') }}</th>
                <th class="py-3 px-3.5 text-right">{{ $t('insight_dashboard.col_qty_orders') }}</th>
                <th class="py-3 px-3 w-10"></th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-200/60 dark:divide-slate-800/70 text-xs sm:text-sm tabular-nums">
              <template v-for="item in filteredProducts" :key="item.product_id">
                <tr
                  class="cursor-pointer transition-colors hover:bg-slate-50/90 dark:hover:bg-slate-800/40"
                  :class="expandedKey === item.product_id ? 'bg-indigo-50/50 dark:bg-indigo-950/25' : ''"
                  @click="toggleExpand(item.product_id)"
                >
                  <td class="py-3 px-3.5 text-center">
                    <span class="inline-flex items-center justify-center w-6 h-6 rounded-lg text-[11px] font-extrabold font-mono" :class="rankBadgeClass(item.rank)">
                      {{ item.rank }}
                    </span>
                  </td>
                  <td class="py-3 px-3.5 min-w-[200px]">
                    <div class="font-bold text-slate-900 dark:text-white leading-snug">
                      {{ resolveName(item.name_en, item.name_th) }}
                    </div>
                    <div class="flex flex-wrap items-center gap-1.5 mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                      <span v-if="item.sku" class="font-mono px-1.5 py-0.2 rounded bg-slate-100 dark:bg-slate-800">{{ item.sku }}</span>
                      <span v-if="item.category_name_en || item.category_name_th">
                        {{ resolveName(item.category_name_en, item.category_name_th) }}
                      </span>
                    </div>
                  </td>
                  <td class="py-3 px-3.5 text-right font-mono font-extrabold text-indigo-600 dark:text-indigo-400 whitespace-nowrap">
                    {{ formatPrimaryMetric(item.current) }}
                  </td>
                  <td class="py-3 px-3.5 text-right font-mono text-slate-600 dark:text-slate-400 whitespace-nowrap">
                    {{ formatPrimaryMetric(item.compare) }}
                  </td>
                  <td class="py-3 px-3.5 text-right whitespace-nowrap">
                    <span class="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold font-mono" :class="deltaClass(getPrimaryGrowth(item.delta))">
                      {{ formatInsightGrowth(getPrimaryGrowth(item.delta)) }}
                    </span>
                  </td>
                  <td class="py-3 px-3.5 text-right whitespace-nowrap">
                    <div class="flex flex-col items-end gap-1">
                      <span class="font-mono font-bold text-slate-700 dark:text-slate-200 text-xs">{{ item.current.share_pct.toFixed(1) }}%</span>
                      <div class="w-16 h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                        <div class="h-full rounded-full bg-indigo-500" :style="{ width: `${Math.min(100, Math.max(4, item.current.share_pct))}%` }" />
                      </div>
                    </div>
                  </td>
                  <td class="py-3 px-3.5 text-right font-mono font-semibold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                    {{ item.current.profit_margin_pct.toFixed(1) }}%
                  </td>
                  <td class="py-3 px-3.5 text-right font-mono text-slate-700 dark:text-slate-300 whitespace-nowrap">
                    <div>{{ formatInt(item.current.quantity_sold) }} {{ item.unit || '' }}</div>
                    <div class="text-[10px] text-slate-400">{{ formatInt(item.current.total_orders) }} {{ $t('dashboard.orders_unit') }}</div>
                  </td>
                  <td class="py-3 px-3 text-center text-slate-400">
                    <UIcon
                      :name="expandedKey === item.product_id ? 'i-heroicons-chevron-up' : 'i-heroicons-chevron-down'"
                      class="w-4 h-4"
                    />
                  </td>
                </tr>

                <!-- Expandable Full Sales Comparison Drawer Row -->
                <tr v-if="expandedKey === item.product_id" class="bg-slate-50/90 dark:bg-slate-900/70">
                  <td colspan="9" class="p-4">
                    <div class="grid grid-cols-2 md:grid-cols-5 gap-3 text-xs">
                      <div class="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800">
                        <div class="text-[10px] font-bold uppercase text-slate-400">{{ $t('insight_dashboard.kpi_total_sales') }}</div>
                        <div class="font-mono font-extrabold text-slate-900 dark:text-white mt-0.5">฿{{ formatInsightNumber(item.current.total_sales) }}</div>
                        <div class="text-[11px] font-mono text-slate-500 mt-0.5">{{ comparePeriodBadge }}: ฿{{ formatInsightNumber(item.compare.total_sales) }}</div>
                        <div class="text-[10px] font-mono font-bold mt-0.5" :class="deltaTextClass(item.delta.total_sales_growth_pct)">
                          {{ formatInsightSignedCurrency(item.delta.total_sales_diff) }} ({{ formatInsightGrowth(item.delta.total_sales_growth_pct) }})
                        </div>
                      </div>
                      <div class="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800">
                        <div class="text-[10px] font-bold uppercase text-slate-400">{{ $t('insight_dashboard.kpi_income') }}</div>
                        <div class="font-mono font-extrabold text-indigo-600 dark:text-indigo-400 mt-0.5">฿{{ formatInsightNumber(item.current.income) }}</div>
                        <div class="text-[11px] font-mono text-slate-500 mt-0.5">{{ comparePeriodBadge }}: ฿{{ formatInsightNumber(item.compare.income) }}</div>
                        <div class="text-[10px] font-mono font-bold mt-0.5" :class="deltaTextClass(item.delta.income_growth_pct)">
                          {{ formatInsightSignedCurrency(item.delta.income_diff) }} ({{ formatInsightGrowth(item.delta.income_growth_pct) }})
                        </div>
                      </div>
                      <div class="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800">
                        <div class="text-[10px] font-bold uppercase text-slate-400">{{ $t('insight_dashboard.kpi_profit') }}</div>
                        <div class="font-mono font-extrabold text-emerald-600 dark:text-emerald-400 mt-0.5">฿{{ formatInsightNumber(item.current.profit) }}</div>
                        <div class="text-[11px] font-mono text-slate-500 mt-0.5">{{ comparePeriodBadge }}: ฿{{ formatInsightNumber(item.compare.profit) }}</div>
                        <div class="text-[10px] font-mono font-bold mt-0.5" :class="deltaTextClass(item.delta.profit_growth_pct)">
                          {{ formatInsightSignedCurrency(item.delta.profit_diff) }} ({{ formatInsightGrowth(item.delta.profit_growth_pct) }})
                        </div>
                      </div>
                      <div class="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800">
                        <div class="text-[10px] font-bold uppercase text-slate-400">{{ $t('insight_dashboard.col_cost') }} / {{ $t('insight_dashboard.margin_label') }}</div>
                        <div class="font-mono font-extrabold text-slate-900 dark:text-white mt-0.5">฿{{ formatInsightNumber(item.current.total_cost) }}</div>
                        <div class="text-[11px] font-mono text-slate-500 mt-0.5">{{ comparePeriodBadge }}: ฿{{ formatInsightNumber(item.compare.total_cost) }}</div>
                        <div class="text-[10px] font-mono font-semibold text-emerald-600 dark:text-emerald-400 mt-0.5">
                          {{ item.current.profit_margin_pct.toFixed(1) }}% vs {{ item.compare.profit_margin_pct.toFixed(1) }}%
                        </div>
                      </div>
                      <div class="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800">
                        <div class="text-[10px] font-bold uppercase text-slate-400">{{ $t('insight_dashboard.col_qty_orders') }}</div>
                        <div class="font-mono font-extrabold text-slate-900 dark:text-white mt-0.5">
                          {{ formatInt(item.current.quantity_sold) }} {{ item.unit || '' }}
                        </div>
                        <div class="text-[11px] font-mono text-slate-500 mt-0.5">
                          {{ comparePeriodBadge }}: {{ formatInt(item.compare.quantity_sold) }} · {{ formatInt(item.current.total_orders) }} {{ $t('dashboard.orders_unit') }}
                        </div>
                        <div class="text-[10px] font-mono font-bold mt-0.5" :class="deltaTextClass(item.delta.quantity_growth_pct)">
                          {{ formatInsightGrowth(item.delta.quantity_growth_pct) }} qty / {{ formatInsightGrowth(item.delta.orders_growth_pct) }} orders
                        </div>
                      </div>
                    </div>
                  </td>
                </tr>
              </template>
            </tbody>
          </table>
        </div>
      </div>

      <!-- TAB 2: TOP CATEGORIES COMPARISON -->
      <div v-else-if="activeTab === 'category'">
        <div v-if="filteredCategories.length === 0" class="py-12 text-center text-sm font-semibold text-slate-400">
          {{ $t('insight_dashboard.no_top_sales_data') }}
        </div>
        <div v-else class="overflow-x-auto rounded-xl border border-slate-200/70 dark:border-slate-800/80">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="border-b border-slate-200/80 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/60 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <th class="py-3 px-3.5 w-12 text-center">#</th>
                <th class="py-3 px-3.5">{{ $t('insight_dashboard.col_category') }}</th>
                <th class="py-3 px-3.5 text-right">{{ currentPeriodBadge }}</th>
                <th class="py-3 px-3.5 text-right">{{ comparePeriodBadge }}</th>
                <th class="py-3 px-3.5 text-right">{{ $t('insight_dashboard.col_growth') }}</th>
                <th class="py-3 px-3.5 text-right">{{ $t('insight_dashboard.col_share') }}</th>
                <th class="py-3 px-3.5 text-right">{{ $t('insight_dashboard.margin_label') }}</th>
                <th class="py-3 px-3.5 text-right">{{ $t('insight_dashboard.col_orders') }}</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-200/60 dark:divide-slate-800/70 text-xs sm:text-sm tabular-nums">
              <tr
                v-for="cat in filteredCategories"
                :key="cat.category_id"
                class="transition-colors hover:bg-slate-50/90 dark:hover:bg-slate-800/40"
              >
                <td class="py-3 px-3.5 text-center">
                  <span class="inline-flex items-center justify-center w-6 h-6 rounded-lg text-[11px] font-extrabold font-mono" :class="rankBadgeClass(cat.rank)">
                    {{ cat.rank }}
                  </span>
                </td>
                <td class="py-3 px-3.5 min-w-[200px]">
                  <div class="font-bold text-slate-900 dark:text-white leading-snug">
                    {{ resolveName(cat.name_en, cat.name_th) }}
                  </div>
                  <div class="flex flex-wrap items-center gap-1.5 mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                    <span v-if="cat.parent_category_name_en || cat.parent_category_name_th">
                      {{ resolveName(cat.parent_category_name_en, cat.parent_category_name_th) }} ·
                    </span>
                    <span>{{ cat.product_count }} {{ $t('insight_dashboard.products_unit') }}</span>
                  </div>
                </td>
                <td class="py-3 px-3.5 text-right font-mono font-extrabold text-indigo-600 dark:text-indigo-400 whitespace-nowrap">
                  {{ formatPrimaryMetric(cat.current) }}
                </td>
                <td class="py-3 px-3.5 text-right font-mono text-slate-600 dark:text-slate-400 whitespace-nowrap">
                  {{ formatPrimaryMetric(cat.compare) }}
                </td>
                <td class="py-3 px-3.5 text-right whitespace-nowrap">
                  <span class="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold font-mono" :class="deltaClass(getPrimaryGrowth(cat.delta))">
                    {{ formatInsightGrowth(getPrimaryGrowth(cat.delta)) }}
                  </span>
                </td>
                <td class="py-3 px-3.5 text-right whitespace-nowrap">
                  <div class="flex flex-col items-end gap-1">
                    <span class="font-mono font-bold text-slate-700 dark:text-slate-200 text-xs">{{ cat.current.share_pct.toFixed(1) }}%</span>
                    <div class="w-16 h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                      <div class="h-full rounded-full bg-emerald-500" :style="{ width: `${Math.min(100, Math.max(4, cat.current.share_pct))}%` }" />
                    </div>
                  </div>
                </td>
                <td class="py-3 px-3.5 text-right font-mono font-semibold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                  {{ cat.current.profit_margin_pct.toFixed(1) }}%
                </td>
                <td class="py-3 px-3.5 text-right font-mono text-slate-700 dark:text-slate-300 whitespace-nowrap">
                  {{ formatInt(cat.current.total_orders) }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- TAB 3: PAYMENT CHANNEL COMPARISON -->
      <div v-else>
        <div v-if="!topSales.by_payment_channel || topSales.by_payment_channel.length === 0" class="py-12 text-center text-sm font-semibold text-slate-400">
          {{ $t('insight_dashboard.no_top_sales_data') }}
        </div>
        <div v-else class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          <div
            v-for="(ch, idx) in topSales.by_payment_channel"
            :key="`${ch.payment_channel}-${idx}`"
            class="p-4 rounded-xl bg-slate-50/85 dark:bg-slate-900/50 border border-slate-200/75 dark:border-slate-800 space-y-3"
          >
            <div class="flex items-center justify-between gap-2">
              <div class="flex items-center gap-2 min-w-0">
                <span
                  class="w-3 h-3 rounded-full shrink-0"
                  :style="{ backgroundColor: getPaymentChannelColor(ch.payment_channel, idx).color }"
                />
                <span class="font-extrabold text-sm text-slate-900 dark:text-white truncate">
                  {{ formatPaymentChannelLabel(ch.payment_channel, t) }}
                </span>
              </div>
              <span class="px-2 py-0.5 rounded-md text-[11px] font-mono font-bold shrink-0" :class="deltaClass(ch.delta.income_growth_pct)">
                {{ formatInsightGrowth(ch.delta.income_growth_pct) }}
              </span>
            </div>

            <!-- Current vs Compare Income Bars -->
            <div class="space-y-2 text-xs tabular-nums">
              <div>
                <div class="flex items-center justify-between mb-1">
                  <span class="font-semibold text-slate-600 dark:text-slate-300">{{ currentPeriodBadge }} ({{ ch.current.share_pct.toFixed(1) }}%)</span>
                  <span class="font-mono font-extrabold text-indigo-600 dark:text-indigo-400">฿{{ formatInsightNumber(ch.current.income) }}</span>
                </div>
                <div class="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div
                    class="h-full rounded-full transition-all duration-500"
                    :style="{ width: `${Math.min(100, Math.max(3, ch.current.share_pct))}%`, backgroundColor: getPaymentChannelColor(ch.payment_channel, idx).color }"
                  />
                </div>
              </div>

              <div>
                <div class="flex items-center justify-between mb-1 text-[11px]">
                  <span class="text-slate-500 dark:text-slate-400">{{ comparePeriodBadge }} ({{ ch.compare.share_pct.toFixed(1) }}%)</span>
                  <span class="font-mono text-slate-600 dark:text-slate-300">฿{{ formatInsightNumber(ch.compare.income) }}</span>
                </div>
                <div class="w-full h-1.5 rounded-full bg-slate-200/80 dark:bg-slate-800/80 overflow-hidden">
                  <div
                    class="h-full rounded-full bg-slate-400/75 dark:bg-slate-500/75"
                    :style="{ width: `${Math.min(100, Math.max(3, ch.compare.share_pct))}%` }"
                  />
                </div>
              </div>
            </div>

            <div class="pt-2.5 border-t border-slate-200/70 dark:border-slate-800 flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
              <span>
                {{ $t('insight_dashboard.kpi_profit') }}:
                <strong class="text-emerald-600 dark:text-emerald-400">฿{{ formatInsightNumber(ch.current.profit) }}</strong>
              </span>
              <span>{{ formatInt(ch.current.total_orders) }} {{ $t('dashboard.orders_unit') }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </UCard>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from '#imports'
import type {
  InsightSortBy,
  InsightTopSalesSummary,
  TopSalesEntityMetric,
  TopSalesItemDelta
} from '../types'
import {
  formatInsightDateRange,
  formatInsightGrowth,
  formatInsightNumber,
  formatInsightPeriodTag,
  formatInsightSignedCurrency
} from '../composables/useInsightDashboardEngine'
import {
  formatPaymentChannelLabel,
  getPaymentChannelColor
} from '../../dashboard/composables/useDashboardEngine'

const props = withDefaults(defineProps<{
  topSales: InsightTopSalesSummary
  sortBy: InsightSortBy
  limit: number
  selectedMonth?: number
}>(), {
  selectedMonth: 0
})

const emit = defineEmits<{
  (e: 'update:sortBy', val: InsightSortBy): void
  (e: 'update:limit', val: number): void
  (e: 'clear-month'): void
}>()

const { t, locale } = useI18n()
const activeTab = ref<'product' | 'category' | 'payment'>('product')
const searchText = ref('')
const expandedKey = ref<string | null>(null)

const currentPeriodBadge = computed(() =>
  formatInsightPeriodTag(props.topSales.current_range?.label)
)
const comparePeriodBadge = computed(() =>
  formatInsightPeriodTag(props.topSales.compare_range?.label)
)
const currentRangeFormatted = computed(() =>
  formatInsightDateRange(props.topSales.current_range)
)
const compareRangeFormatted = computed(() =>
  formatInsightDateRange(props.topSales.compare_range)
)

const sortOptions = computed<Array<{ value: InsightSortBy; label: string }>>(() => [
  { value: 'income', label: t('insight_dashboard.sort_income') },
  { value: 'total_sales', label: t('insight_dashboard.sort_sales') },
  { value: 'profit', label: t('insight_dashboard.sort_profit') },
  { value: 'quantity', label: t('insight_dashboard.sort_quantity') },
  { value: 'orders', label: t('insight_dashboard.sort_orders') }
])

const limitOptions = computed(() => [
  { label: 'Top 5', value: 5 },
  { label: 'Top 10', value: 10 },
  { label: 'Top 20', value: 20 },
  { label: 'Top 50', value: 50 }
])

const dimensionTabs = computed(() => [
  {
    value: 'product' as const,
    label: t('insight_dashboard.tab_products'),
    icon: 'i-heroicons-cube',
    count: props.topSales.by_product?.length || 0
  },
  {
    value: 'category' as const,
    label: t('insight_dashboard.tab_categories'),
    icon: 'i-heroicons-tag',
    count: props.topSales.by_category?.length || 0
  },
  {
    value: 'payment' as const,
    label: t('insight_dashboard.tab_payment_channels'),
    icon: 'i-heroicons-credit-card',
    count: props.topSales.by_payment_channel?.length || 0
  }
])

const filteredProducts = computed(() => {
  const list = props.topSales.by_product || []
  const q = searchText.value.trim().toLowerCase()
  if (!q) return list
  return list.filter(item =>
    (item.name_en || '').toLowerCase().includes(q) ||
    (item.name_th || '').toLowerCase().includes(q) ||
    (item.sku || '').toLowerCase().includes(q) ||
    (item.category_name_en || '').toLowerCase().includes(q) ||
    (item.category_name_th || '').toLowerCase().includes(q)
  )
})

const filteredCategories = computed(() => {
  const list = props.topSales.by_category || []
  const q = searchText.value.trim().toLowerCase()
  if (!q) return list
  return list.filter(cat =>
    (cat.name_en || '').toLowerCase().includes(q) ||
    (cat.name_th || '').toLowerCase().includes(q) ||
    (cat.parent_category_name_en || '').toLowerCase().includes(q) ||
    (cat.parent_category_name_th || '').toLowerCase().includes(q)
  )
})

const resolveName = (en?: string | null, th?: string | null) => {
  if (locale.value === 'th') {
    return (th && th.trim()) || (en && en.trim()) || '-'
  }
  return (en && en.trim()) || (th && th.trim()) || '-'
}

const formatInt = (val: number | null | undefined) =>
  new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(Number(val ?? 0))

const formatPrimaryMetric = (metric: TopSalesEntityMetric): string => {
  switch (props.sortBy) {
    case 'total_sales':
      return `฿${formatInsightNumber(metric.total_sales)}`
    case 'profit':
      return `฿${formatInsightNumber(metric.profit)}`
    case 'quantity':
      return formatInt(metric.quantity_sold)
    case 'orders':
      return formatInt(metric.total_orders)
    default:
      return `฿${formatInsightNumber(metric.income)}`
  }
}

const getPrimaryGrowth = (delta: TopSalesItemDelta): number => {
  switch (props.sortBy) {
    case 'total_sales':
      return delta.total_sales_growth_pct
    case 'profit':
      return delta.profit_growth_pct
    case 'quantity':
      return delta.quantity_growth_pct
    case 'orders':
      return delta.orders_growth_pct
    default:
      return delta.income_growth_pct
  }
}

const toggleExpand = (key: string) => {
  expandedKey.value = expandedKey.value === key ? null : key
}

const onSelectLimit = (val: any) => {
  const num = typeof val === 'object' && val !== null && 'value' in val ? Number(val.value) : Number(val)
  if (Number.isFinite(num) && num > 0) emit('update:limit', num)
}

const rankBadgeClass = (rank: number) => {
  if (rank === 1) return 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30'
  if (rank === 2) return 'bg-slate-200/80 text-slate-700 dark:bg-slate-700 dark:text-slate-200'
  if (rank === 3) return 'bg-orange-500/15 text-orange-700 dark:text-orange-300 border border-orange-500/25'
  return 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
}

const deltaClass = (pct: number) => {
  if (pct > 0) return 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
  if (pct < 0) return 'bg-rose-500/12 text-rose-700 dark:text-rose-300'
  return 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
}

const deltaTextClass = (pct: number) => {
  if (pct > 0) return 'text-emerald-600 dark:text-emerald-400'
  if (pct < 0) return 'text-rose-600 dark:text-rose-400'
  return 'text-slate-500 dark:text-slate-400'
}
</script>
