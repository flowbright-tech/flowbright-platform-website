<template>
  <div class="space-y-5 sm:space-y-6 w-full max-w-[1600px] mx-auto pb-10">
    <!-- Modern Executive Hero Header Card -->
    <section class="glass-panel rounded-2xl p-4 sm:p-6 relative overflow-hidden">
      <div class="absolute -right-16 -top-16 w-56 h-56 rounded-full bg-indigo-500/8 dark:bg-indigo-500/12 blur-3xl pointer-events-none" />

      <div class="relative flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <!-- Left: Brand + Welcome + Metadata -->
        <div class="flex items-center gap-3.5 min-w-0">
          <img
            v-if="company?.image_url"
            :src="company.image_url"
            alt="Company Logo"
            class="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl object-contain bg-white p-1 border border-slate-200/70 dark:border-slate-700/70 shadow-sm shrink-0"
            @error="handleImageError"
          />
          <div
            v-else
            class="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 flex items-center justify-center text-white font-black text-xl sm:text-2xl shadow-md shadow-indigo-500/20 shrink-0"
          >
            {{ companyInitials }}
          </div>

          <div class="min-w-0 space-y-1">
            <div class="flex flex-wrap items-center gap-2">
              <h1 class="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight truncate">
                {{ companyName }}
              </h1>
              <UBadge color="success" variant="subtle" size="xs" class="font-bold uppercase tracking-wider px-2 py-0.5 rounded-md">
                {{ company?.plan?.toUpperCase() || 'FREE' }} {{ $t('dashboard.plan') }}
              </UBadge>
            </div>

            <div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
              <span>
                {{ locale === 'th' ? 'ยินดีต้อนรับกลับมา' : 'Welcome back' }},
                <span class="font-bold text-indigo-600 dark:text-indigo-400">{{ userName }}</span>
              </span>
              <span class="hidden sm:inline text-slate-300 dark:text-slate-700">·</span>
              <span class="inline-flex items-center gap-1 font-semibold capitalize">
                <UIcon name="i-heroicons-shield-check" class="w-3.5 h-3.5 text-indigo-500" />
                {{ user?.role || session?.role || 'Admin' }}
              </span>
              <template v-if="isAdmin">
                <span class="hidden sm:inline text-slate-300 dark:text-slate-700">·</span>
                <span class="inline-flex items-center gap-1 font-semibold text-slate-600 dark:text-slate-300">
                  <UIcon name="i-heroicons-building-storefront" class="w-3.5 h-3.5 text-violet-500" />
                  {{ activeBranchScopeLabel }}
                </span>
              </template>
              <template v-if="formattedUpdatedAt && isAdmin">
                <span class="hidden sm:inline text-slate-300 dark:text-slate-700">·</span>
                <span class="inline-flex items-center gap-1 tabular-nums">
                  <UIcon name="i-heroicons-clock" class="w-3.5 h-3.5 text-slate-400" />
                  {{ $t('dashboard.last_updated') }} {{ formattedUpdatedAt }}
                </span>
              </template>
            </div>
          </div>
        </div>

        <!-- Right: Branch Filter (Admin) + Period Segmented Switcher & Refresh -->
        <div v-if="isAdmin" class="flex flex-wrap items-center gap-2.5 shrink-0">
          <!-- Company Admin Branch Filter Dropdown -->
          <USelectMenu
            v-if="canFilterBranches && branches.length > 0"
            :model-value="selectedBranchId"
            :items="branchFilterOptions"
            value-key="value"
            label-key="label"
            icon="i-heroicons-building-storefront"
            size="sm"
            class="w-full sm:w-56"
            :aria-label="$t('dashboard.branch_filter_label')"
            @update:model-value="handleBranchChange"
          />

          <div
            class="inline-flex items-center p-1 rounded-xl bg-slate-100/90 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80"
            role="tablist"
            :aria-label="$t('dashboard.period_selector')"
          >
            <button
              v-for="period in periodOptions"
              :key="period.value"
              type="button"
              role="tab"
              :aria-selected="selectedPeriod === period.value"
              class="px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap"
              :class="selectedPeriod === period.value
                ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs ring-1 ring-slate-200/80 dark:ring-slate-700'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'"
              @click="selectedPeriod = period.value"
            >
              {{ period.label }}
            </button>
          </div>

          <UButton
            color="neutral"
            variant="outline"
            size="sm"
            :loading="isLoading"
            icon="i-heroicons-arrow-path"
            class="h-9 px-3.5 rounded-xl font-bold text-xs"
            @click="fetchDashboard()"
          >
            <span class="hidden sm:inline">{{ $t('dashboard.refresh') }}</span>
          </UButton>
        </div>
      </div>

      <!-- Admin Quick Actions Bar -->
      <div
        v-if="isAdmin"
        class="relative mt-4 pt-4 border-t border-slate-200/60 dark:border-slate-800/80 flex items-center gap-2 overflow-x-auto sm:overflow-visible sm:flex-wrap pb-0.5"
      >
        <span class="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mr-1 shrink-0 hidden sm:inline">
          {{ $t('dashboard.quick_actions') }}
        </span>

        <UButton
          color="primary"
          variant="solid"
          size="xs"
          icon="i-heroicons-plus"
          :to="localePath('/orders/new')"
          class="rounded-lg font-bold px-3 py-1.5 shrink-0 shadow-xs"
        >
          {{ $t('dashboard.action_new_order') }}
        </UButton>

        <UButton
          color="neutral"
          variant="soft"
          size="xs"
          icon="i-heroicons-clipboard-document-check"
          :to="localePath('/orders')"
          class="rounded-lg font-semibold px-3 py-1.5 shrink-0"
        >
          {{ $t('nav.orders') }}
        </UButton>

        <UButton
          color="neutral"
          variant="soft"
          size="xs"
          icon="i-heroicons-shopping-bag"
          :to="localePath('/products')"
          class="rounded-lg font-semibold px-3 py-1.5 shrink-0"
        >
          {{ $t('nav.products') }}
        </UButton>

        <UButton
          color="neutral"
          variant="soft"
          size="xs"
          icon="i-heroicons-presentation-chart-bar"
          :to="localePath('/insight-dashboard')"
          class="rounded-lg font-semibold px-3 py-1.5 shrink-0"
        >
          {{ $t('nav.insight_dashboard') }}
        </UButton>

        <UButton
          color="neutral"
          variant="soft"
          size="xs"
          icon="i-heroicons-sparkles"
          :to="localePath('/ai-insights')"
          class="rounded-lg font-semibold px-3 py-1.5 shrink-0"
        >
          {{ $t('nav.ai_insights') }}
        </UButton>

        <UButton
          color="neutral"
          variant="soft"
          size="xs"
          icon="i-heroicons-document-chart-bar"
          :to="localePath('/reports')"
          class="rounded-lg font-semibold px-3 py-1.5 shrink-0"
        >
          {{ $t('nav.reports') }}
        </UButton>
      </div>
    </section>

    <!-- Restricted Dashboard View for Standard User Role -->
    <div
      v-if="!isAdmin"
      class="p-8 sm:p-12 rounded-3xl bg-slate-100/80 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 text-center space-y-4 shadow-sm my-6"
    >
      <div class="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-amber-500/10 dark:bg-amber-500/20 text-amber-500 shadow-inner">
        <UIcon name="i-heroicons-shield-exclamation" class="w-10 h-10" />
      </div>
      <h2 class="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
        {{ locale === 'th' ? 'ข้อมูลแดชบอร์ดสงวนสิทธิ์เฉพาะผู้ใช้งานระดับ Admin' : 'Dashboard Information Restricted' }}
      </h2>
      <p class="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-lg mx-auto leading-relaxed">
        {{ locale === 'th'
          ? 'คุณกำลังเข้าใช้งานในฐานะผู้ใช้ทั่วไป (User) ระบบไม่อนุญาตให้แสดงข้อมูลสถิติ ดัชนีชี้วัดทางการเงิน หรือรายงานสรุปสำหรับบัญชีประเภทนี้'
          : 'You are logged in as a standard User. Dashboard financial metrics, operational KPIs, and analytical reporting are restricted to Admin users.'
        }}
      </p>
    </div>

    <!-- Full Executive Dashboard for Admin Users -->
    <template v-else>
      <!-- Smooth Initial Loading Skeletons -->
      <template v-if="isLoading && !dashboardData">
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div
            v-for="n in 4"
            :key="`metric-skel-${n}`"
            class="glass-panel rounded-2xl p-5 space-y-4 animate-pulse"
          >
            <div class="flex items-center justify-between">
              <div class="h-3.5 w-24 rounded bg-slate-200 dark:bg-slate-800" />
              <div class="w-10 h-10 rounded-xl bg-slate-200 dark:bg-slate-800" />
            </div>
            <div class="h-7 w-36 rounded bg-slate-200 dark:bg-slate-800" />
            <div class="pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div class="h-3 w-28 rounded bg-slate-200 dark:bg-slate-800" />
              <div class="h-4 w-12 rounded bg-slate-200 dark:bg-slate-800" />
            </div>
          </div>
        </div>

        <div class="glass-panel rounded-2xl p-6 space-y-4 animate-pulse">
          <div class="h-5 w-64 rounded bg-slate-200 dark:bg-slate-800" />
          <div class="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div v-for="m in 4" :key="m" class="h-16 rounded-xl bg-slate-100 dark:bg-slate-800/70" />
          </div>
          <div class="h-64 rounded-xl bg-slate-100 dark:bg-slate-800/60" />
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div v-for="b in 2" :key="`bottom-skel-${b}`" class="glass-panel rounded-2xl p-6 space-y-3 animate-pulse">
            <div class="h-5 w-48 rounded bg-slate-200 dark:bg-slate-800" />
            <div v-for="r in 3" :key="r" class="h-16 rounded-xl bg-slate-100 dark:bg-slate-800/70" />
          </div>
        </div>
      </template>

      <template v-else>
        <!-- 4 Primary Executive Stat Cards Grid -->
        <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <MetricCard
            v-for="m in metrics"
            :key="m.id"
            :metric="m"
          />
        </div>

        <!-- Daily Financial Income & Profit Bar Chart -->
        <DailyFinancialBarChart :by-date="dailyFinancialRecords" />

        <!-- Income by Payment Channel Pie Chart -->
        <PaymentChannelPieChart
          :items="currentPaymentMethods"
          :period="selectedPeriod"
        />

        <!-- Revenue Forecast & Trend -->
        <ForecastTrendChart :items="dashboardData?.forecast_trend || []" />

        <!-- Operational Split Grid: Top Sales Packages & Low Stock Alerts -->
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-5 sm:gap-6 items-stretch">
          <TopSalesPackages :packages="dashboardData?.top_sales_packages || []" />
          <LowStockAlert :items="dashboardData?.low_stock_items || []" />
        </div>
      </template>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useLocalePath } from '#imports'
import { useAuthEngine } from '../features/auth/composables/useAuthEngine'
import { useDashboardEngine } from '../features/dashboard/composables/useDashboardEngine'
import { useBranchFilter, formatBranchLabel } from '../composables/useBranchFilter'
import type { DashboardPeriod } from '../features/dashboard/types'
import { useAppToast } from '../composables/useAppToast'
import MetricCard from '../features/dashboard/components/MetricCard.vue'
import DailyFinancialBarChart from '../features/dashboard/components/DailyFinancialBarChart.vue'
import PaymentChannelPieChart from '../features/dashboard/components/PaymentChannelPieChart.vue'
import ForecastTrendChart from '../features/dashboard/components/ForecastTrendChart.vue'
import TopSalesPackages from '../features/dashboard/components/TopSalesPackages.vue'
import LowStockAlert from '../features/dashboard/components/LowStockAlert.vue'

const { t, locale } = useI18n()
const localePath = useLocalePath()
const { user, session, company, activeTenant, isAdmin } = useAuthEngine()
const {
  branches,
  selectedBranchId,
  selectedBranch,
  canFilterBranches,
  isBranchAdmin,
  fetchBranches,
  setSelectedBranchId
} = useBranchFilter()
const {
  dashboardData,
  isLoading,
  errorMsg,
  lastUpdatedAt,
  selectedPeriod,
  metrics,
  dailyFinancialRecords,
  currentPaymentMethods,
  fetchDashboard
} = useDashboardEngine()
const { showError } = useAppToast()

const branchFilterOptions = computed(() => {
  const allLabel = branches.value.length > 0
    ? t('dashboard.all_branches_summary_count', { count: branches.value.length })
    : t('dashboard.all_branches_summary')

  return [
    { value: '', label: allLabel },
    ...branches.value.map(branch => ({
      value: branch.id,
      label: formatBranchLabel(branch, locale.value) + (branch.is_main ? ` (${t('dashboard.main_branch_tag')})` : '')
    }))
  ]
})

const activeBranchScopeLabel = computed(() => {
  if (selectedBranch.value) {
    return formatBranchLabel(selectedBranch.value, locale.value)
  }
  if (isBranchAdmin.value) {
    return t('dashboard.assigned_branch_scope')
  }
  return branches.value.length > 0
    ? t('dashboard.all_branches_summary_count', { count: branches.value.length })
    : t('dashboard.all_branches_summary')
})

const handleBranchChange = (val: any) => {
  const nextId = typeof val === 'object' && val !== null && 'value' in val ? String(val.value) : String(val ?? '')
  setSelectedBranchId(nextId)
  fetchDashboard(nextId)
}

const periodOptions = computed<Array<{ value: DashboardPeriod; label: string }>>(() => [
  { value: 'daily', label: t('dashboard.period_today') },
  { value: 'monthly', label: t('dashboard.period_this_month') },
  { value: 'yearly', label: t('dashboard.period_this_year') }
])

const formattedUpdatedAt = computed(() => {
  if (!lastUpdatedAt.value) return ''
  try {
    const d = new Date(lastUpdatedAt.value)
    if (isNaN(d.getTime())) return ''
    return d.toLocaleTimeString(locale.value === 'th' ? 'th-TH' : 'en-US', {
      hour: '2-digit',
      minute: '2-digit'
    })
  } catch {
    return ''
  }
})

// Explicitly call /api/v1/dashboard and /api/v1/branches only when user is Admin
if (import.meta.client) {
  onMounted(() => {
    if (isAdmin.value) {
      fetchBranches()
      fetchDashboard()
    }
  })
}

watch(errorMsg, (newVal) => {
  if (newVal) {
    showError(newVal)
  }
})

const handleImageError = (e: Event) => {
  const target = e.target as HTMLImageElement
  target.style.display = 'none'
}

const companyName = computed(() => {
  if (company.value) {
    return locale.value === 'th' ? company.value.name_th : company.value.name_en
  }
  return activeTenant.value?.name || 'Company Name'
})

const companyInitials = computed(() => {
  const name = companyName.value
  return name ? name.charAt(0).toUpperCase() : 'C'
})

const userName = computed(() => {
  if (user.value) {
    return locale.value === 'th'
      ? `${user.value.first_name_th} ${user.value.last_name_th}`
      : `${user.value.first_name_en} ${user.value.last_name_en}`
  }
  return session.value?.name || 'User'
})
</script>
