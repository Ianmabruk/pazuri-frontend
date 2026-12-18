import { useMemo, useState } from 'react'
import { CalendarDays, DollarSign, ShoppingBag } from 'lucide-react'
import {
  analyticsChartData,
  timeframeDescriptions,
  timeframeOptions,
  type AnalyticsMetric,
  type AnalyticsTimeframe,
} from './mockAnalyticsData'

type RevenueOverviewCardProps = {
  metric: AnalyticsMetric
  timeframe: AnalyticsTimeframe
  onMetricChange: (metric: AnalyticsMetric) => void
  onTimeframeChange: (timeframe: AnalyticsTimeframe) => void
  realChart?: Array<{ date: string; revenue: number }>
}

const chartBounds = { left: 58, top: 20, width: 680, height: 214 }

export default function RevenueOverviewCard({
  metric,
  timeframe,
  onMetricChange,
  onTimeframeChange,
  realChart,
}: RevenueOverviewCardProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null)
  const data = realChart !== undefined
    ? realChart.map((point) => ({ label: point.date, revenue: Number(point.revenue || 0), orders: 0 }))
    : analyticsChartData[timeframe]
  const maximum = metric === 'revenue' ? 20000 : 400
  const ticks = metric === 'revenue' ? [0, 5000, 10000, 15000, 20000] : [0, 100, 200, 300, 400]
  const tone = metric === 'revenue' ? 'orange' : 'blue'
  const Icon = metric === 'revenue' ? DollarSign : ShoppingBag
  const points = useMemo(() => data.map((item, index) => ({
    ...item,
    x: chartBounds.left + (index / Math.max(data.length - 1, 1)) * chartBounds.width,
    y: chartBounds.top + chartBounds.height - (item[metric] / maximum) * chartBounds.height,
  })), [data, maximum, metric])
  const linePath = points.reduce((path, point, index) => {
    if (index === 0) return `M ${point.x} ${point.y}`
    const previous = points[index - 1]
    const beforePrevious = points[index - 2] ?? previous
    const next = points[index + 1] ?? point
    const firstControlX = previous.x + (point.x - beforePrevious.x) / 6
    const firstControlY = previous.y + (point.y - beforePrevious.y) / 6
    const secondControlX = point.x - (next.x - previous.x) / 6
    const secondControlY = point.y - (next.y - previous.y) / 6
    return `${path} C ${firstControlX} ${firstControlY}, ${secondControlX} ${secondControlY}, ${point.x} ${point.y}`
  }, '')
  const areaPath = `${linePath} L ${chartBounds.left + chartBounds.width} ${chartBounds.top + chartBounds.height} L ${chartBounds.left} ${chartBounds.top + chartBounds.height} Z`
  const peakIndex = points.reduce((peak, point, index) => point[metric] > points[peak][metric] ? index : peak, 0)
  const peak = points[peakIndex]
  const active = points[activeIndex ?? peakIndex]
  const peakLabel = metric === 'revenue' ? `$${peak.revenue.toLocaleString()}` : peak.orders.toLocaleString()
  const activeLabel = metric === 'revenue' ? `$${active.revenue.toLocaleString()}` : `${active.orders.toLocaleString()} orders`
  const tickLabel = (tick: number) => metric === 'revenue'
    ? tick === 0 ? '$0' : `$${tick / 1000}K`
    : tick.toLocaleString()

  return (
    <section className="analytics-panel analytics-revenue-panel" aria-labelledby="analytics-revenue-title">
      <div className="analytics-panel-heading analytics-revenue-heading">
        <div className="analytics-panel-title-group">
          <span className={`analytics-panel-icon is-${tone}`}><Icon size={18} aria-hidden="true" /></span>
          <div>
            <h2 id="analytics-revenue-title">Revenue Overview</h2>
            <p>{metric === 'revenue' ? 'Total revenue' : 'Total orders'} from {timeframeDescriptions[timeframe]}</p>
          </div>
        </div>
        <div className="analytics-chart-controls">
          <div className="analytics-segmented-control" role="tablist" aria-label="Revenue chart metric">
            <button type="button" role="tab" aria-selected={metric === 'revenue'} className={metric === 'revenue' ? 'is-active' : ''} onClick={() => { onMetricChange('revenue'); setActiveIndex(null) }}>Revenue</button>
            <button type="button" role="tab" aria-selected={metric === 'orders'} className={metric === 'orders' ? 'is-active' : ''} onClick={() => { onMetricChange('orders'); setActiveIndex(null) }}>Orders</button>
          </div>
          <label className="analytics-chart-timeframe">
            <CalendarDays size={14} aria-hidden="true" />
            <select aria-label="Revenue chart timeframe" value={timeframe} onChange={(event) => onTimeframeChange(event.target.value as AnalyticsTimeframe)}>
              {timeframeOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
          </label>
        </div>
      </div>

      <div className="analytics-chart-wrap">
        <svg
          className={`analytics-revenue-chart is-${tone}`}
          viewBox="0 0 760 278"
          preserveAspectRatio="none"
          aria-label={`${metric === 'revenue' ? 'Revenue' : 'Orders'} trend chart`}
          onMouseLeave={() => setActiveIndex(null)}
        >
          <defs>
            <linearGradient id="analytics-chart-gradient" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor={metric === 'revenue' ? '#f97316' : '#1d4ed8'} stopOpacity="0.22" />
              <stop offset="100%" stopColor={metric === 'revenue' ? '#f97316' : '#1d4ed8'} stopOpacity="0.01" />
            </linearGradient>
          </defs>
          {ticks.map((tick) => {
            const y = chartBounds.top + chartBounds.height - (tick / maximum) * chartBounds.height
            return (
              <g key={tick}>
                <line x1={chartBounds.left} x2={chartBounds.left + chartBounds.width} y1={y} y2={y} className="analytics-chart-gridline" />
                <text x="0" y={y + 4} className="analytics-chart-axis-label">{tickLabel(tick)}</text>
              </g>
            )
          })}
          <path d={areaPath} fill="url(#analytics-chart-gradient)" />
          <path d={linePath} className="analytics-chart-line" />
          {points.map((point, index) => (
            <g key={`${point.label}-${index}`}>
              <circle
                cx={point.x}
                cy={point.y}
                r={activeIndex === index ? 7 : 4}
                className={`analytics-chart-point${activeIndex === index ? ' is-active' : ''}`}
                tabIndex={0}
                role="button"
                aria-label={`${point.label}: ${metric === 'revenue' ? `$${point.revenue.toLocaleString()}` : `${point.orders} orders`}`}
                onMouseEnter={() => setActiveIndex(index)}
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
              {(index === 0 || index === points.length - 1 || index % Math.ceil(points.length / 4) === 0) && (
                <text x={point.x} y="265" textAnchor="middle" className="analytics-chart-axis-label">{point.label}</text>
              )}
            </g>
          ))}
          <g className="analytics-chart-peak" transform={`translate(${Math.min(Math.max(peak.x - 42, chartBounds.left), chartBounds.left + chartBounds.width - 84)} ${Math.max(peak.y - 36, 0)})`}>
            <rect width="84" height="25" rx="7" />
            <text x="42" y="17" textAnchor="middle">{peakLabel}</text>
          </g>
        </svg>
        {activeIndex !== null && (
          <div
            className="analytics-chart-tooltip"
            style={{
              left: `${Math.min(Math.max((active.x / 760) * 100, 10), 88)}%`,
              top: `${Math.max((active.y / 278) * 100 - 8, 1)}%`,
            }}
            role="status"
          >
            <strong>{activeLabel}</strong>
            <span>{active.label}</span>
          </div>
        )}
      </div>
    </section>
  )
}
