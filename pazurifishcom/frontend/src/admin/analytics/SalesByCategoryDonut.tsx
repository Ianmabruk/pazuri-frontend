import { useState } from 'react'
import { CalendarDays } from 'lucide-react'
import { salesCategories, timeframeOptions, type AnalyticsTimeframe } from './mockAnalyticsData'

type SalesByCategoryDonutProps = {
  timeframe: AnalyticsTimeframe
  onTimeframeChange: (timeframe: AnalyticsTimeframe) => void
  categorySales?: Array<{ category: string; units: number; revenue: number }>
}

const radius = 72
const circumference = 2 * Math.PI * radius

export default function SalesByCategoryDonut({ timeframe, onTimeframeChange, categorySales }: SalesByCategoryDonutProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null)
  const palette = ['#f97316', '#1d4ed8', '#1e293b', '#fdba74']
  const categories = categorySales !== undefined
    ? (() => {
      const totalRevenue = categorySales.reduce((sum, item) => sum + Number(item.revenue || 0), 0)
      return categorySales.map((item, index) => ({
        name: item.category,
        percentage: totalRevenue > 0 ? Math.round(Number(item.revenue || 0) / totalRevenue * 100) : 0,
        revenue: `KSh ${Number(item.revenue || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        color: palette[index % palette.length],
      }))
    })()
    : salesCategories
  const activeCategory = activeIndex === null ? null : categories[activeIndex]
  let offset = 0

  return (
    <section className="analytics-panel analytics-category-panel" aria-labelledby="analytics-category-title">
      <div className="analytics-panel-heading">
        <div>
          <h2 id="analytics-category-title">Sales by Category</h2>
          <p>Revenue contribution by category</p>
        </div>
        <label className="analytics-chart-timeframe">
          <CalendarDays size={14} aria-hidden="true" />
          <select aria-label="Category chart timeframe" value={timeframe} onChange={(event) => onTimeframeChange(event.target.value as AnalyticsTimeframe)}>
            {timeframeOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        </label>
      </div>

      <div className="analytics-donut-layout">
        <div className="analytics-donut-visual">
          <svg viewBox="0 0 200 200" className="analytics-donut-chart" aria-label="Sales by category donut chart">
            <circle cx="100" cy="100" r={radius} fill="none" stroke="#f0f2f6" strokeWidth="22" />
            {categories.map((category, index) => {
              const segment = circumference * category.percentage / 100
              const startOffset = offset
              offset += segment
              return (
                <circle
                  key={category.name}
                  cx="100"
                  cy="100"
                  r={radius}
                  fill="none"
                  stroke={category.color}
                  strokeWidth={activeIndex === index ? 27 : 22}
                  strokeDasharray={`${Math.max(segment - 3, 0)} ${circumference}`}
                  strokeDashoffset={-startOffset}
                  transform="rotate(-90 100 100)"
                  className={activeIndex !== null && activeIndex !== index ? 'is-dimmed' : ''}
                  tabIndex={0}
                  role="button"
                  aria-label={`${category.name}, ${category.percentage}%`}
                  onMouseEnter={() => setActiveIndex(index)}
                  onMouseLeave={() => setActiveIndex(null)}
                  onFocus={() => setActiveIndex(index)}
                  onBlur={() => setActiveIndex(null)}
                  onClick={() => setActiveIndex(index)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault()
                      setActiveIndex(index)
                    }
                  }}
                />
              )
            })}
          </svg>
          <div className="analytics-donut-center" aria-live="polite">
            <strong>{activeCategory?.revenue ?? '$84.3K'}</strong>
            <span>{activeCategory?.name ?? 'Total Sales'}</span>
          </div>
        </div>
        <div className="analytics-category-legend">
          {categories.map((category, index) => (
            <button
              type="button"
              key={category.name}
              className={activeIndex !== null && activeIndex !== index ? 'is-dimmed' : ''}
              onMouseEnter={() => setActiveIndex(index)}
              onMouseLeave={() => setActiveIndex(null)}
              onFocus={() => setActiveIndex(index)}
              onBlur={() => setActiveIndex(null)}
              onClick={() => setActiveIndex(index)}
              aria-pressed={activeIndex === index}
              aria-label={`${category.name}, ${category.percentage}%`}
            >
              <span className="analytics-legend-color" style={{ backgroundColor: category.color }} />
              <span className="analytics-legend-name">{category.name}</span>
              <strong>{category.percentage}%</strong>
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}
