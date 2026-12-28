import { createApp, defineComponent, h } from 'vue'
import { describe, it, expect } from 'vitest'
import DailyFinancialBarChart from './DailyFinancialBarChart.vue'
import ForecastTrendChart from './ForecastTrendChart.vue'
import type { FinancialByDate, ForecastTrendItem } from '../types'

const mountChart = (component: any, props: Record<string, any>) => {
  const container = document.createElement('div')
  document.body.appendChild(container)

  const app = createApp(defineComponent({
    render: () => h(component, props)
  }))

  app.config.globalProperties.$t = (key: string) => key

  app.component('UCard', defineComponent({
    setup(_, { slots }) {
      return () => h('div', [slots.header?.(), slots.default?.()])
    }
  }))
  app.component('UIcon', defineComponent({ render: () => h('span') }))
  app.component('UBadge', defineComponent({
    setup(_, { slots }) {
      return () => h('span', slots.default?.())
    }
  }))

  app.mount(container)

  return {
    container,
    unmount: () => {
      app.unmount()
      container.remove()
    }
  }
}

describe('Dashboard Chart Always-Visible Number Labels', () => {
  it('renders all income and profit number labels on DailyFinancialBarChart without hovering even with >14 days', () => {
    const byDate: FinancialByDate[] = Array.from({ length: 20 }, (_, i) => ({
      date: `2026-11-${String(i + 1).padStart(2, '0')}`,
      net_revenue: (i + 1) * 1000,
      total_cost: (i + 1) * 400,
      total_profit: (i + 1) * 600,
      total_orders: i + 1
    }))

    const { container, unmount } = mountChart(DailyFinancialBarChart, { byDate })
    try {
      const textContents = Array.from(container.querySelectorAll('svg text')).map(el => el.textContent?.trim())
      expect(textContents).toContain('1.0k')
      expect(textContents).toContain('600')
      expect(textContents).toContain('20.0k')
      expect(textContents).toContain('12.0k')
      // Default desktop fallback width (960px) fits 20 days without unnecessary horizontal scroll
      expect(container.querySelector('.overflow-x-auto')).toBeNull()
      expect(container.querySelector('.overflow-x-hidden')).not.toBeNull()
    } finally {
      unmount()
    }
  })

  it('renders all actual and forecast number labels on ForecastTrendChart without hovering even with >10 periods', () => {
    const items: ForecastTrendItem[] = Array.from({ length: 12 }, (_, i) => ({
      period: `2026-${String(i + 1).padStart(2, '0')}`,
      actual_revenue: i < 10 ? (i + 1) * 5000 : 0,
      forecast_revenue: (i + 1) * 6000
    }))

    const { container, unmount } = mountChart(ForecastTrendChart, { items })
    try {
      const textContents = Array.from(container.querySelectorAll('svg text')).map(el => el.textContent?.trim())
      expect(textContents).toContain('5.0k')
      expect(textContents).toContain('6.0k')
      expect(textContents).toContain('50.0k')
      expect(textContents).toContain('72.0k')
      // Default desktop fallback width (960px) fits 12 periods without unnecessary horizontal scroll
      expect(container.querySelector('.overflow-x-auto')).toBeNull()
      expect(container.querySelector('.overflow-x-hidden')).not.toBeNull()
    } finally {
      unmount()
    }
  })
})
