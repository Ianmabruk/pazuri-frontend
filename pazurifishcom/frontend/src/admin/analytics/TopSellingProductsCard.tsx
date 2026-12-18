import { useState } from 'react'
import { ArrowRight, Package } from 'lucide-react'
import { topSellingProducts } from './mockAnalyticsData'

type TopSellingProductsCardProps = {
  onViewAll: () => void
  products?: Array<{ product_name: string; quantity_sold: number }>
}

export default function TopSellingProductsCard({ onViewAll, products }: TopSellingProductsCardProps) {
  const [showAll, setShowAll] = useState(false)

  return (
    <section className="analytics-panel analytics-table-panel" aria-labelledby="analytics-products-title">
      <div className="analytics-panel-heading">
        <div>
          <h2 id="analytics-products-title">Top Selling Products</h2>
          <p>Best performing products this month</p>
        </div>
        <button type="button" className="analytics-text-link" aria-label="View all top selling products" onClick={() => { setShowAll(true); onViewAll() }}>
          View All <ArrowRight size={14} aria-hidden="true" />
        </button>
      </div>
      <div className="analytics-table-scroll">
        <table className="analytics-data-table">
          <thead>
            <tr>
              <th scope="col">Product</th>
              <th scope="col">Orders</th>
              <th scope="col">Revenue</th>
              <th scope="col">Growth</th>
            </tr>
          </thead>
          <tbody>
            {(products !== undefined
              ? products.map((product, index) => ({
                name: product.product_name,
                orders: product.quantity_sold.toLocaleString(),
                revenue: 'KSh 0',
                growth: '0%',
                tone: index % 2 === 0 ? 'orange' : 'blue',
              }))
              : topSellingProducts).map((product, index) => (
              <tr key={product.name}>
                <td>
                  <div className="analytics-product-cell">
                    <span className={`analytics-product-thumbnail tone-${index}`}><Package size={17} aria-hidden="true" /></span>
                    <strong>{product.name}</strong>
                  </div>
                </td>
                <td className="analytics-number-cell">{product.orders}</td>
                <td className="analytics-number-cell">{product.revenue}</td>
                <td><span className={`analytics-growth tone-${product.tone}`}>↑ {product.growth}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {showAll && <p className="analytics-table-note" role="status">All 4 sample products are shown.</p>}
    </section>
  )
}
