import { ref } from 'vue'
import { vi, describe, it, expect, beforeEach } from 'vitest'
import { formatBranchLabel, useBranchFilter } from './useBranchFilter'
import { useAuthEngine } from '../features/auth/composables/useAuthEngine'
import type { Branch } from '../features/auth/types'

vi.mock('#imports', async (importOriginal) => {
  const actual = await importOriginal() as any
  const activeRefs = new Map()
  return {
    ...actual,
    useState: (key: string, init: () => any) => {
      if (!activeRefs.has(key)) {
        activeRefs.set(key, ref(init()))
      }
      return activeRefs.get(key)
    },
    useRuntimeConfig: () => ({
      public: {
        apiDomain: 'https://flowbright-platform-api.onrender.com'
      }
    }),
    useToast: () => ({
      add: vi.fn()
    }),
    useI18n: () => ({
      t: (key: string) => key,
      te: () => false
    })
  }
})

const mockFetch = vi.fn()
vi.stubGlobal('fetch', mockFetch)

const sampleBranches: Branch[] = [
  {
    id: 'branch-01',
    company_id: 'comp-01',
    code: 'HQ',
    name_th: 'สาขาหลัก กรุงเทพ',
    name_en: 'Bangkok HQ',
    is_main: true,
    is_active: true
  },
  {
    id: 'branch-02',
    company_id: 'comp-01',
    code: 'CNX',
    name_th: 'สาขาเชียงใหม่',
    name_en: 'Chiang Mai',
    is_main: false,
    is_active: true
  }
]

describe('useBranchFilter Composable', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const { clearSession } = useAuthEngine()
    clearSession()
    const { clearBranches } = useBranchFilter()
    clearBranches()
  })

  it('formats branch labels cleanly in EN and TH with optional code', () => {
    expect(formatBranchLabel(sampleBranches[0]!, 'en')).toBe('HQ · Bangkok HQ')
    expect(formatBranchLabel(sampleBranches[0]!, 'th')).toBe('HQ · สาขาหลัก กรุงเทพ')
    expect(formatBranchLabel({ ...sampleBranches[1]!, code: null }, 'en')).toBe('Chiang Mai')
  })

  it('allows company admin to fetch branches, filter by branch, and return to all-branches summary', async () => {
    const { login, setUserRole } = useAuthEngine()
    login('admin@flowbright.co', 'jwt-admin', 'comp-01')
    setUserRole('admin')

    mockFetch.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        success: true,
        statusCode: 200,
        data: sampleBranches
      })
    })

    const filter = useBranchFilter()
    await filter.fetchBranches()

    expect(filter.branches.value).toHaveLength(2)
    expect(filter.canFilterBranches.value).toBe(true)
    expect(filter.effectiveBranchId.value).toBe('')

    filter.setSelectedBranchId('branch-02')
    expect(filter.effectiveBranchId.value).toBe('branch-02')
    expect(filter.selectedBranch.value?.code).toBe('CNX')

    // Empty string returns to All Branches Summary
    filter.setSelectedBranchId('')
    expect(filter.effectiveBranchId.value).toBe('')
    expect(filter.selectedBranch.value).toBeNull()
  })

  it('locks branchadmin to their assigned branch and ignores attempts to switch', () => {
    const { loginWithProfile } = useAuthEngine()
    const company = {
      id: 'comp-01',
      name_th: 'บริษัท ทดสอบ',
      name_en: 'Test Co',
      tax_id: '1234567890123',
      phone: '02-000-0000',
      email: 'info@test.co',
      address_th: 'BKK',
      address_en: 'BKK',
      plan: 'pro',
      status: 'active',
      image_url: '',
      created_at: '2026-01-01T00:00:00Z',
      updated_at: '2026-01-01T00:00:00Z'
    }
    loginWithProfile(
      'jwt-branchadmin',
      {
        id: 'usr-ba',
        company_id: 'comp-01',
        branch_id: 'branch-02',
        branch: sampleBranches[1]!,
        first_name_th: 'ผู้จัดการ',
        last_name_th: 'สาขา',
        first_name_en: 'Branch',
        last_name_en: 'Admin',
        role: 'branchadmin',
        phone: '081-111-1111',
        is_active: true,
        prefix_th: 'คุณ',
        prefix_en: 'Mr.',
        gender: 'male',
        email: 'ba@test.co',
        created_at: '2026-01-01T00:00:00Z',
        updated_at: '2026-01-01T00:00:00Z',
        company
      },
      company,
      'refresh-token-ba'
    )

    const filter = useBranchFilter()
    expect(filter.canFilterBranches.value).toBe(false)
    expect(filter.effectiveBranchId.value).toBe('branch-02')
    expect(filter.selectedBranch.value?.id).toBe('branch-02')

    filter.setSelectedBranchId('branch-01')
    expect(filter.effectiveBranchId.value).toBe('branch-02')
  })
})
