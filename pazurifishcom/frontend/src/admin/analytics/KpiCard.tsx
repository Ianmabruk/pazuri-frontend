import { useState } from 'react'
import {
  ArrowDownRight,
  ArrowUpRight,
  DollarSign,
  MoreHorizontal,
  ShoppingBag,
  TrendingUp,
  Users,
} from 'lucide-react'

type KpiCardProps = {
  label: string
  value: string
  change: string
  direction: 'up' | 'down'
  tone: 'orange' | 'blue'
  icon: 'revenue' | 'orders' | 'customers' | 'conversion'
  sparkline: number[]
  onAction: (message: string) => void
}

const icons = {
  revenue: DollarSign,
  orders: ShoppingBag,
  customers: Users,
  conversion: TrendingUp,
}

function Sparkline({ values, tone }: { values: number[]; tone: 'orange' | 'blue' }) {
  const maximum = Math.max(...values)
  const minimum = Math.min(...values)
  const points = values.map((value, index) => {
    const x = (index / (values.length - 1)) * 100
    const y = 31 - ((value - minimum) / Math.max(maximum - minimum, 1)) * 25
    return `${x},${y}`
  }).join(' ')
  return (
    <svg className={`analytics-sparkline is-${tone}`} viewBox="0 0 100 36" role="img" aria-label={`${tone} trend sparkline`}>
      <polyline points={points} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export default function KpiCard({ label, value, change, direction, tone, icon, sparkline, onAction }: KpiCardProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const Icon = icons[icon]
  const TrendIcon = direction === 'up' ? ArrowUpRight : ArrowDownRight

  return (
    <article className="analytics-kpi-card">
      <div className="analytics-kpi-heading">
        <span className={`analytics-kpi-icon is-${tone}`}><Icon size={19} aria-hidden="true" /></span>
        <span className="analytics-kpi-label">{label}</span>
        <div className="analytics-kpi-menu-anchor">
          <button
            type="button"
            className="analytics-kpi-menu-button"
            aria-label={`${label} actions`}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <MoreHorizontal size={19} />
          </button>
          {menuOpen && (
            <div className="analytics-kpi-menu" role="menu">
              {['Export CSV', 'View breakdown'].map((action) => (
                <button
                  type="button"
                  role="menuitem"
                  key={action}
                  onClick={() => {
                    onAction(`${action} for ${label}`)
                    setMenuOpen(false)
                  }}
                >
                  {action}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
      <div className="analytics-kpi-value">{value}</div>
      <div className="analytics-kpi-bottom">
        <span className={`analytics-kpi-change is-${direction}`}>
          <TrendIcon size={14} aria-hidden="true" />
          <strong>{change}</strong>
          <span>from last month</span>
        </span>
        <Sparkline values={sparkline} tone={tone} />
      </div>
    </article>
  )
}
