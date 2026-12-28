<template>
  <div class="space-y-6">
    <!-- Disabled / Restricted Banner -->
    <div v-if="!isAdmin || !isBomEnabled" class="p-8 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-center space-y-4 shadow-sm max-w-7xl mx-auto">
      <UIcon name="i-heroicons-lock-closed" class="w-12 h-12 text-amber-500 mx-auto" />
      <h2 class="text-xl font-bold text-slate-900 dark:text-white">
        {{ !isBomEnabled
          ? (locale === 'th' ? 'ไม่เปิดใช้งานเมนูสูตรประกอบ (BOM)' : 'BOM Module Disabled')
          : (locale === 'th' ? 'ไม่มีสิทธิ์เข้าถึงส่วนนี้' : 'Access Restricted') }}
      </h2>
      <p class="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
        {{ !isBomEnabled
          ? (locale === 'th' ? 'ฟีเจอร์การจัดการสูตรประกอบ (BOM) ถูกปิดใช้งานสำหรับองค์กรนี้' : 'Bill of Materials (BOM) management is disabled for this organization.')
          : (locale === 'th' ? 'การจัดการสูตรประกอบ/BOM สงวนสิทธิ์เฉพาะผู้ใช้งานระดับ Admin เท่านั้น' : 'BOM management is restricted to Admin users only.') }}
      </p>
      <UButton color="neutral" variant="outline" :to="localePath('/')" class="font-bold">
        {{ locale === 'th' ? 'กลับไปยังหน้าแรก' : 'Return to Dashboard' }}
      </UButton>
    </div>

    <template v-else>
    <!-- Breadcrumb / Header -->
    <div class="flex items-center gap-2 text-xs font-semibold text-slate-500">
      <NuxtLink :to="localePath('/boms')" class="hover:text-primary-600 transition-colors">
        {{ $t('boms.title') || 'Bill of Materials' }}
      </NuxtLink>
      <UIcon name="i-heroicons-chevron-right" class="w-3.5 h-3.5" />
      <span class="text-slate-900 dark:text-white">{{ $t('boms.form_title_new') || 'Add New BOM' }}</span>
    </div>

    <!-- Header -->
    <div class="pb-2 border-b border-slate-200/60 dark:border-slate-800/80">
      <h1 class="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
        <UIcon name="i-heroicons-cog-8-tooth" class="w-7 h-7 text-emerald-500" />
        {{ $t('boms.form_title_new') || 'Add New BOM' }}
      </h1>
      <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">
        {{ $t('boms.form_subtitle_new') || 'Register a new Bill of Materials recipe' }}
      </p>
    </div>


    <!-- BOM Form -->
    <BomForm
      :is-loading="isLoading"
      @save="handleSave"
      @cancel="handleCancel"
    />
    </template>
  </div>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useLocalePath } from '#imports'
import { useAuthEngine } from '../../features/auth/composables/useAuthEngine'
import { useBomEngine } from '../../features/bom/composables/useBomEngine'
import { useAppToast } from '../../composables/useAppToast'
import BomForm from '../../features/bom/components/BomForm.vue'
import type { BomFormData } from '../../features/bom/types'

const router = useRouter()
const localePath = useLocalePath()
const { locale } = useI18n()
const { isAdmin, isBomEnabled } = useAuthEngine()
const { addBom, isLoading, errorMsg } = useBomEngine()
const { showSuccess, showError } = useAppToast()

const handleSave = async (data: BomFormData) => {
  try {
    await addBom(data)
    showSuccess('create', 'BOM')
    router.push(localePath('/boms'))
  } catch (e) {
    showError(e)
  }
}

const handleCancel = () => {
  router.push(localePath('/boms'))
}
</script>
