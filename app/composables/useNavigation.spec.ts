import { describe, it, expect, beforeEach } from 'vitest'
import { useNavigation } from './useNavigation'
import { useAuthEngine } from '../features/auth/composables/useAuthEngine'
import { MOCK_TENANTS } from '../features/auth/types'

describe('useNavigation Composable', () => {
  const { setCompanyType, setUserRole, login } = useAuthEngine()

  beforeEach(() => {
    login('admin@flowbright.co', 'mock-token', MOCK_TENANTS[0].id)
    setUserRole('admin')
  })

  it('should hide customer navigation item for logistic company type', () => {
    setCompanyType('logistic')
    const { navItems } = useNavigation()
    const customerItem = navItems.value.find(item => item.key === 'customers')
    expect(customerItem).toBeUndefined()
  })

  it('should hide customer navigation item for pos company type', () => {
    setCompanyType('pos')
    const { navItems } = useNavigation()
    const customerItem = navItems.value.find(item => item.key === 'customers')
    expect(customerItem).toBeUndefined()
  })

  it('should hide customer navigation item for linebot company type', () => {
    setCompanyType('linebot')
    const { navItems } = useNavigation()
    const customerItem = navItems.value.find(item => item.key === 'customers')
    expect(customerItem).toBeUndefined()
  })

  it('should show customer navigation item for standard company type', () => {
    setCompanyType('standard')
    const { navItems } = useNavigation()
    const customerItem = navItems.value.find(item => item.key === 'customers')
    expect(customerItem).toBeDefined()
    expect(customerItem?.to).toBe('/customers')
  })

  it('should show customer navigation item for lab company type', () => {
    setCompanyType('lab')
    const { navItems } = useNavigation()
    const customerItem = navItems.value.find(item => item.key === 'customers')
    expect(customerItem).toBeDefined()
    expect(customerItem?.to).toBe('/customers')
  })

  it('should show customer navigation item for store company type', () => {
    setCompanyType('store')
    const { navItems } = useNavigation()
    const customerItem = navItems.value.find(item => item.key === 'customers')
    expect(customerItem).toBeDefined()
    expect(customerItem?.to).toBe('/customers')
  })

  it('should display reports navigation item for admin role', () => {
    setUserRole('admin')
    const { navItems } = useNavigation()
    const reportItem = navItems.value.find(item => item.key === 'reports')
    expect(reportItem).toBeDefined()
    expect(reportItem?.to).toBe('/reports')
    expect(reportItem?.labelKey).toBe('nav.reports')
  })

  it('should hide reports navigation item for non-admin user role', () => {
    setUserRole('user')
    const { navItems } = useNavigation()
    const reportItem = navItems.value.find(item => item.key === 'reports')
    expect(reportItem).toBeUndefined()
  })

  it('should display AI Business Insight navigation item for admin role', () => {
    setUserRole('admin')
    const { navItems } = useNavigation()
    const aiItem = navItems.value.find(item => item.key === 'ai_insights')
    expect(aiItem).toBeDefined()
    expect(aiItem?.to).toBe('/ai-insights')
    expect(aiItem?.labelKey).toBe('nav.ai_insights')
  })

  it('should hide AI Business Insight navigation item for non-admin user role', () => {
    setUserRole('user')
    const { navItems } = useNavigation()
    const aiItem = navItems.value.find(item => item.key === 'ai_insights')
    expect(aiItem).toBeUndefined()
  })

  it('should display Insight Dashboard navigation item for admin role', () => {
    setUserRole('admin')
    const { navItems } = useNavigation()
    const insightItem = navItems.value.find(item => item.key === 'insight_dashboard')
    expect(insightItem).toBeDefined()
    expect(insightItem?.to).toBe('/insight-dashboard')
    expect(insightItem?.labelKey).toBe('nav.insight_dashboard')
  })

  it('should hide Insight Dashboard navigation item for non-admin user role', () => {
    setUserRole('user')
    const { navItems } = useNavigation()
    const insightItem = navItems.value.find(item => item.key === 'insight_dashboard')
    expect(insightItem).toBeUndefined()
  })

  it('should show boms submenu item when bom_flg is true or omitted', () => {
    const { setBomFlg } = useAuthEngine()
    setUserRole('admin')
    setBomFlg(true)
    const { navItems } = useNavigation()
    const productMaster = navItems.value.find(item => item.key === 'product_master')
    const bomItem = productMaster?.children?.find(child => child.key === 'boms')
    expect(bomItem).toBeDefined()
    expect(bomItem?.to).toBe('/boms')
  })

  it('should hide boms submenu item when bom_flg is false', () => {
    const { setBomFlg } = useAuthEngine()
    setUserRole('admin')
    setBomFlg(false)
    const { navItems } = useNavigation()
    const productMaster = navItems.value.find(item => item.key === 'product_master')
    const bomItem = productMaster?.children?.find(child => child.key === 'boms')
    expect(bomItem).toBeUndefined()
    // Other product master items remain visible
    expect(productMaster?.children?.find(child => child.key === 'categories')).toBeDefined()
    expect(productMaster?.children?.find(child => child.key === 'products')).toBeDefined()
    expect(productMaster?.children?.find(child => child.key === 'packages')).toBeDefined()
  })
})
