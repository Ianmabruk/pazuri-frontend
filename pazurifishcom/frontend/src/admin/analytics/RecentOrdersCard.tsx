import { useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { recentOrders } from './mockAnalyticsData'

type RecentOrdersCardProps = {
  onViewAll: () => void
  orders?: Array<{ order_number: string; customer_name: string; total: number; order_status: string; payment_status: string; created_at: string | null }>
}

export default function RecentOrdersCard({ onViewAll, orders }: RecentOrdersCardProps) {
  const [showAll, setShowAll] = useState(false)

  return (
    <section className="analytics-panel analytics-orders-panel" aria-labelledby="analytics-orders-title">
      <div className="analytics-panel-heading">
        <div>
          <h2 id="analytics-orders-title">Recent Orders</h2>
          <p>Latest customer transactions</p>
        </div>
        <button type="button" className="analytics-text-link" aria-label="View all recent orders" onClick={() => { setShowAll(true); onViewAll() }}>
          View All <ArrowRight size={14} aria-hidden="true" />
        </button>
      </div>
      <div className="analytics-order-list">
        {(orders !== undefined
          ? orders.map((order, index) => ({
            name: order.customer_name,
            initials: order.customer_name.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase(),
            id: order.order_number,
            amount: `KSh ${Number(order.total || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
            status: String(order.payment_status || '').toUpperCase() === 'PAID' ? 'Completed' : 'Pending',
          }))
          : recentOrders).map((order, index) => (
          <article className="analytics-order-row" key={order.id}>
            <span className={`analytics-order-avatar tone-${index % 2}`}>{order.initials}</span>
            <div className="analytics-order-customer">
              <strong>{order.name}</strong>
              <span>#{order.id}</span>
            </div>
            <div className="analytics-order-meta">
              <strong>{order.amount}</strong>
              <span className={`analytics-status is-${order.status.toLocaleLowerCase()}`}>{order.status}</span>
            </div>
          </article>
        ))}
      </div>
      {showAll && <p className="analytics-table-note" role="status">All 4 sample orders are shown.</p>}
    </section>
  )
}
