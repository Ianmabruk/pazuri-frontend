import { useEffect, useState, type FormEvent } from 'react'
import { ArrowRight, FilePlus2, X } from 'lucide-react'
import CustomersByLocationCard from './CustomersByLocationCard'
import KpiCard from './KpiCard'
import RecentOrdersCard from './RecentOrdersCard'
import RevenueOverviewCard from './RevenueOverviewCard'
import SalesByCategoryDonut from './SalesByCategoryDonut'
import TopSellingProductsCard from './TopSellingProductsCard'
import {
  kpiMetrics,
  timeframeOptions,
  type AnalyticsMetric,
  type AnalyticsTimeframe,
} from './mockAnalyticsData'
import './AnalyticsDashboardPage.css'
import { apiUrl } from '../../lib/api'

export default function AnalyticsDashboardPage() {
  const [timeframe, setTimeframe] = useState<AnalyticsTimeframe>('this_month')
  const [metric, setMetric] = useState<AnalyticsMetric>('revenue')
  const [createReportOpen, setCreateReportOpen] = useState(false)
  const [reportName, setReportName] = useState('')
  const [notice, setNotice] = useState('')
  const [overview, setOverview] = useState<any>(null)
  const [visitorCount, setVisitorCount] = useState(0)

  useEffect(() => {
    const token = localStorage.getItem('pazuri-admin-token') || ''
    void fetch(apiUrl('admin/analytics/report'), {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    })
      .then((response) => response.ok ? response.json() : null)
      .then((payload) => {
        if (payload?.overview) setOverview(payload.overview)
        if (payload?.visitor_analytics) setVisitorCount(payload.visitor_analytics.unique_visitors || 0)
      })
      .catch(() => setOverview(null))
  }, [])

  const showNotice = (message: string) => {
    setNotice(message)
    window.setTimeout(() => setNotice(''), 3200)
  }

  const handleCreateReport = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!reportName.trim()) return
    showNotice(`"${reportName.trim()}" report created from mock data.`)
    setReportName('')
    setCreateReportOpen(false)
  }

  return (
    <div className="analytics-dashboard-content">
          <div className="analytics-page-heading">
            <div>
              <span className="analytics-eyebrow">OVERVIEW</span>
              <h1>Analytics Dashboard</h1>
              <p>Track your business performance and growth in real time.</p>
            </div>
            <button type="button" className="analytics-create-button" onClick={() => setCreateReportOpen(true)}>
              <FilePlus2 size={17} aria-hidden="true" />
              Create Report
            </button>
          </div>

          <section className="analytics-kpi-grid" aria-label="Key performance indicators">
            {[
              { ...kpiMetrics[0], value: `KSh ${Number(overview?.total_revenue || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` },
              { ...kpiMetrics[1], value: Number(overview?.total_orders || 0).toLocaleString() },
              { ...kpiMetrics[2], value: Number(overview?.total_customers || 0).toLocaleString() },
              { ...kpiMetrics[3], value: '0%' },
            ].map((metricItem) => (
              <KpiCard key={metricItem.label} {...metricItem} onAction={showNotice} />
            ))}
          </section>

          <div className="analytics-main-grid">
            <RevenueOverviewCard
              metric={metric}
              timeframe={timeframe}
              onMetricChange={setMetric}
              onTimeframeChange={setTimeframe}
              realChart={overview ? overview.sales_chart || [] : undefined}
            />
            <SalesByCategoryDonut
              timeframe={timeframe}
              onTimeframeChange={setTimeframe}
              categorySales={overview ? overview.category_sales || [] : undefined}
            />
          </div>

          <div className="analytics-operational-grid">
            <TopSellingProductsCard
              onViewAll={() => showNotice('Showing verified top-selling products.')}
              products={overview ? overview.top_selling_products || [] : undefined}
            />
            <RecentOrdersCard
              onViewAll={() => showNotice('Showing verified recent orders.')}
              orders={overview ? overview.recent_orders || [] : undefined}
            />
            <CustomersByLocationCard timeframe={timeframe} onTimeframeChange={setTimeframe} visitorCount={visitorCount} />
          </div>
          <footer className="analytics-page-footer">
            <span>Analytics preview · Sample data</span>
            <button type="button" onClick={() => showNotice(`Date range: ${timeframeOptions.find((option) => option.value === timeframe)?.label ?? 'This month'}`)}>
              View report details <ArrowRight size={13} aria-hidden="true" />
            </button>
          </footer>

      {createReportOpen && (
        <div className="analytics-modal-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setCreateReportOpen(false)
        }}>
          <section className="analytics-report-modal" role="dialog" aria-modal="true" aria-labelledby="analytics-report-title">
            <div className="analytics-modal-heading">
              <div>
                <span className="analytics-modal-icon"><FilePlus2 size={19} /></span>
                <h2 id="analytics-report-title">Create a report</h2>
              </div>
              <button type="button" aria-label="Close create report dialog" onClick={() => setCreateReportOpen(false)}><X size={19} /></button>
            </div>
            <p>Create a report from this dashboard’s sample analytics data.</p>
            <form onSubmit={handleCreateReport}>
              <label htmlFor="analytics-report-name">Report name</label>
              <input
                id="analytics-report-name"
                autoFocus
                value={reportName}
                onChange={(event) => setReportName(event.target.value)}
                placeholder="e.g. December sales summary"
                required
              />
              <label htmlFor="analytics-report-period">Date range</label>
              <select id="analytics-report-period" value={timeframe} onChange={(event) => setTimeframe(event.target.value as AnalyticsTimeframe)}>
                {timeframeOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
              <div className="analytics-modal-actions">
                <button type="button" className="analytics-modal-cancel" onClick={() => setCreateReportOpen(false)}>Cancel</button>
                <button type="submit" className="analytics-create-button">Create Report</button>
              </div>
            </form>
          </section>
        </div>
      )}

      {notice && <div className="analytics-toast" role="status">{notice}</div>}
    </div>
  )
}
