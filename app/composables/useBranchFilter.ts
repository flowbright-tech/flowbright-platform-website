import { computed, watch } from 'vue'
import { useState } from '#imports'
import type { Branch } from '../features/auth/types'
import { useAuthEngine } from '../features/auth/composables/useAuthEngine'
import { useApiFetch } from './useApiFetch'

export const formatBranchLabel = (branch: Branch, locale: string = 'en'): string => {
  const name =
    locale === 'th'
      ? (branch.name_th || branch.name_en || '')
      : (branch.name_en || branch.name_th || '')
  const code = branch.code?.trim()
  return code ? `${code} · ${name}` : name
}

export const useBranchFilter = () => {
  const { session, isCompanyAdmin, isBranchAdmin, assignedBranch, assignedBranchId } = useAuthEngine()
  const { apiFetch } = useApiFetch()

  const branches = useState<Branch[]>('srp_company_branches', () => [])
  const isLoadingBranches = useState<boolean>('srp_company_branches_loading', () => false)
  // Empty string '' represents "All Branches" summary for company admins
  const selectedBranchId = useState<string>('srp_selected_branch_id', () => '')

  const effectiveBranchId = computed<string>(() => {
    if (isBranchAdmin.value) {
      return assignedBranchId.value || ''
    }
    if (isCompanyAdmin.value) {
      return selectedBranchId.value || ''
    }
    return assignedBranchId.value || ''
  })

  const selectedBranch = computed<Branch | null>(() => {
    if (isBranchAdmin.value) {
      if (assignedBranch.value) return assignedBranch.value
      const id = assignedBranchId.value
      return id ? branches.value.find(b => b.id === id) || null : null
    }
    if (!selectedBranchId.value) return null
    return branches.value.find(b => b.id === selectedBranchId.value) || null
  })

  const clearBranches = () => {
    branches.value = []
    selectedBranchId.value = ''
  }

  const setSelectedBranchId = (branchId: string) => {
    if (!isCompanyAdmin.value) return
    selectedBranchId.value = (branchId || '').trim()
  }

  const fetchBranches = async () => {
    const token = session.value?.token
    if (!token || (!isCompanyAdmin.value && !isBranchAdmin.value)) {
      branches.value = []
      return
    }

    isLoadingBranches.value = true
    try {
      const res = await apiFetch('/api/v1/branches?page=1&limit=100&is_active=true', {
        suppressToast: true
      })
      if (!res.ok) return

      const json = await res.json().catch(() => null)
      const list = Array.isArray(json?.data) ? (json.data as Branch[]) : []
      branches.value = list

      // Reset stale selection if the selected branch no longer exists in this tenant
      if (selectedBranchId.value && !list.some(b => b.id === selectedBranchId.value)) {
        selectedBranchId.value = ''
      }
    } catch {
      // Non-fatal: dashboard continues in all-branches or assigned-branch scope
    } finally {
      isLoadingBranches.value = false
    }
  }

  if (import.meta.client) {
    watch(() => session.value?.token, (newToken) => {
      if (!newToken) {
        clearBranches()
      }
    })
  }

  return {
    branches,
    isLoadingBranches,
    selectedBranchId,
    effectiveBranchId,
    selectedBranch,
    canFilterBranches: isCompanyAdmin,
    isBranchAdmin,
    fetchBranches,
    setSelectedBranchId,
    clearBranches
  }
}
