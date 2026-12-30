import { computed } from 'vue'
import { useLocalePath } from '#imports'
import { useAuthEngine } from '../features/auth/composables/useAuthEngine'

export interface NavItem {
  key: string
  labelKey: string
  icon: string
  to?: string
  children?: NavItem[]
}

export const useNavigation = () => {
  const localePath = useLocalePath()
  const { isLab, isAdmin, isBomEnabled, isLogistic, isPos, isLinebot, isSimplifiedCompany } = useAuthEngine()

  const navItems = computed<NavItem[]>(() => {
    const items: NavItem[] = [
      {
        key: 'dashboard',
        labelKey: 'nav.dashboard',
        icon: 'i-heroicons-squares-2x2',
        to: localePath('/')
      }
    ]

    // Admin only: Insight Dashboard (Month/Year Income & Profit Comparison)
    if (isAdmin.value) {
      items.push({
        key: 'insight_dashboard',
        labelKey: 'nav.insight_dashboard',
        icon: 'i-heroicons-presentation-chart-bar',
        to: localePath('/insight-dashboard')
      })
    }

    // Customer management is hidden for logistic, pos, and linebot company types
    if (!isSimplifiedCompany.value) {
      items.push({
        key: 'customers',
        labelKey: 'nav.customers',
        icon: 'i-heroicons-user-group',
        to: localePath('/customers')
      })
    }

    // Requirement 3: Vendor management is not required for lab company type, required for other types
    if (!isLab.value) {
      items.push({
        key: 'vendors',
        labelKey: 'nav.vendors',
        icon: 'i-heroicons-building-storefront',
        to: localePath('/vendors')
      })
    }

    // Requirement 4: Only admin can view/manage products/tests master
    if (isAdmin.value) {
      const productMasterChildren: NavItem[] = [
        {
          key: 'categories',
          labelKey: isLab.value ? 'nav.test_categories' : 'nav.categories',
          icon: 'i-heroicons-tag',
          to: localePath('/categories')
        },
        {
          key: 'products',
          labelKey: isLab.value ? 'nav.tests' : 'nav.products',
          icon: isLab.value ? 'i-heroicons-beaker' : 'i-heroicons-shopping-bag',
          to: localePath('/products')
        }
      ]

      // Hide BOM menu when company bom_flg is false
      if (isBomEnabled.value) {
        productMasterChildren.push({
          key: 'boms',
          labelKey: 'nav.boms',
          icon: 'i-heroicons-cog-8-tooth',
          to: localePath('/boms')
        })
      }

      productMasterChildren.push({
        key: 'packages',
        labelKey: 'nav.packages',
        icon: 'i-heroicons-gift',
        to: localePath('/packages')
      })

      items.push({
        key: 'product_master',
        labelKey: isLab.value ? 'nav.test_master' : 'nav.product_master',
        icon: isLab.value ? 'i-heroicons-beaker' : 'i-heroicons-shopping-bag',
        children: productMasterChildren
      })
    }

    items.push({
      key: 'orders',
      labelKey: 'nav.orders',
      icon: 'i-heroicons-clipboard-document-check',
      to: localePath('/orders')
    })

    // Admin only: Reports
    if (isAdmin.value) {
      items.push({
        key: 'reports',
        labelKey: 'nav.reports',
        icon: 'i-heroicons-document-chart-bar',
        to: localePath('/reports')
      })
    }

    // Admin only: AI Business Insight
    if (isAdmin.value) {
      items.push({
        key: 'ai_insights',
        labelKey: 'nav.ai_insights',
        icon: 'i-heroicons-sparkles',
        to: localePath('/ai-insights')
      })
    }

    // Admin only: Audit Logs
    if (isAdmin.value) {
      items.push({
        key: 'audit_logs',
        labelKey: 'nav.audit_logs',
        icon: 'i-heroicons-shield-check',
        to: localePath('/audit-logs')
      })
    }

    return items
  })

  return {
    navItems,
    isLab,
    isLogistic,
    isPos,
    isLinebot,
    isSimplifiedCompany,
    isAdmin,
    isBomEnabled
  }
}
