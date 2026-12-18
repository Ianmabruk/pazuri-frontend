export type AnalyticsTimeframe = 'this_month' | 'last_7_days' | 'last_90_days' | 'this_year'
export type AnalyticsMetric = 'revenue' | 'orders'

export type AnalyticsPoint = {
  label: string
  revenue: number
  orders: number
}

export const timeframeOptions: Array<{ value: AnalyticsTimeframe; label: string }> = [
  { value: 'this_month', label: 'This month' },
  { value: 'last_7_days', label: 'Last 7 days' },
  { value: 'last_90_days', label: 'Last 90 days' },
  { value: 'this_year', label: 'This year' },
]

export const timeframeDescriptions: Record<AnalyticsTimeframe, string> = {
  this_month: '01 Dec - 31 Dec 2023',
  last_7_days: '25 Dec - 31 Dec 2023',
  last_90_days: '03 Oct - 31 Dec 2023',
  this_year: '01 Jan - 31 Dec 2023',
}

export const analyticsChartData: Record<AnalyticsTimeframe, AnalyticsPoint[]> = {
  this_month: [
    { label: 'Dec 1', revenue: 6200, orders: 148 },
    { label: 'Dec 4', revenue: 6800, orders: 164 },
    { label: 'Dec 7', revenue: 5900, orders: 152 },
    { label: 'Dec 10', revenue: 7600, orders: 181 },
    { label: 'Dec 13', revenue: 8200, orders: 190 },
    { label: 'Dec 16', revenue: 9000, orders: 204 },
    { label: 'Dec 19', revenue: 8400, orders: 198 },
    { label: 'Dec 22', revenue: 10000, orders: 228 },
    { label: 'Dec 25', revenue: 11200, orders: 245 },
    { label: 'Dec 28', revenue: 12200, orders: 268 },
    { label: 'Dec 30', revenue: 10800, orders: 279 },
    { label: 'Dec 31', revenue: 14220, orders: 310 },
  ],
  last_7_days: [
    { label: 'Dec 25', revenue: 7600, orders: 182 },
    { label: 'Dec 26', revenue: 8200, orders: 196 },
    { label: 'Dec 27', revenue: 7900, orders: 188 },
    { label: 'Dec 28', revenue: 10100, orders: 228 },
    { label: 'Dec 29', revenue: 11300, orders: 252 },
    { label: 'Dec 30', revenue: 10800, orders: 279 },
    { label: 'Dec 31', revenue: 14220, orders: 310 },
  ],
  last_90_days: [
    { label: 'Oct 3', revenue: 5100, orders: 122 },
    { label: 'Oct 15', revenue: 6200, orders: 141 },
    { label: 'Oct 27', revenue: 5900, orders: 138 },
    { label: 'Nov 8', revenue: 8100, orders: 179 },
    { label: 'Nov 20', revenue: 7900, orders: 183 },
    { label: 'Dec 2', revenue: 9400, orders: 209 },
    { label: 'Dec 14', revenue: 11200, orders: 246 },
    { label: 'Dec 31', revenue: 14220, orders: 310 },
  ],
  this_year: [
    { label: 'Jan', revenue: 4800, orders: 98 },
    { label: 'Feb', revenue: 5300, orders: 112 },
    { label: 'Mar', revenue: 6200, orders: 128 },
    { label: 'Apr', revenue: 7100, orders: 144 },
    { label: 'May', revenue: 6800, orders: 151 },
    { label: 'Jun', revenue: 8300, orders: 176 },
    { label: 'Jul', revenue: 9200, orders: 194 },
    { label: 'Aug', revenue: 9800, orders: 210 },
    { label: 'Sep', revenue: 10400, orders: 223 },
    { label: 'Oct', revenue: 11200, orders: 246 },
    { label: 'Nov', revenue: 12600, orders: 278 },
    { label: 'Dec', revenue: 14220, orders: 310 },
  ],
}

export const kpiMetrics = [
  {
    label: 'Total Revenue',
    value: '$84,320',
    change: '12.5%',
    direction: 'up' as const,
    tone: 'orange' as const,
    icon: 'revenue' as const,
    sparkline: [3, 5, 4, 7, 6, 8, 7, 10, 9, 12],
  },
  {
    label: 'Total Orders',
    value: '2,568',
    change: '8.4%',
    direction: 'up' as const,
    tone: 'blue' as const,
    icon: 'orders' as const,
    sparkline: [4, 3, 6, 5, 7, 6, 8, 7, 10, 11],
  },
  {
    label: 'New Customers',
    value: '1,245',
    change: '16.2%',
    direction: 'up' as const,
    tone: 'orange' as const,
    icon: 'customers' as const,
    sparkline: [2, 4, 3, 6, 5, 8, 7, 9, 11, 12],
  },
  {
    label: 'Conversion Rate',
    value: '3.6%',
    change: '0.8%',
    direction: 'down' as const,
    tone: 'blue' as const,
    icon: 'conversion' as const,
    sparkline: [10, 11, 9, 10, 8, 9, 7, 8, 6, 5],
  },
]

export const salesCategories = [
  { name: 'Electronics', percentage: 38, revenue: '$32,042', color: '#f97316' },
  { name: 'Fashion', percentage: 24, revenue: '$20,237', color: '#1d4ed8' },
  { name: 'Home & Living', percentage: 18, revenue: '$15,178', color: '#1e293b' },
  { name: 'Beauty', percentage: 12, revenue: '$10,118', color: '#fdba74' },
  { name: 'Others', percentage: 8, revenue: '$6,745', color: '#93c5fd' },
]

export const topSellingProducts = [
  { name: 'Wireless Headphones', orders: '1,245', revenue: '$24,900', growth: '12%', tone: 'orange' },
  { name: 'Smart Watch', orders: '980', revenue: '$19,600', growth: '8%', tone: 'blue' },
  { name: 'Running Shoes', orders: '764', revenue: '$15,280', growth: '5%', tone: 'green' },
  { name: 'Sunglasses', orders: '620', revenue: '$12,400', growth: '3%', tone: 'orange' },
]

export const recentOrders = [
  { name: 'John Doe', initials: 'JD', id: '12345', amount: '$120.00', status: 'Completed' as const },
  { name: 'Sarah Miller', initials: 'SM', id: '12344', amount: '$89.00', status: 'Processing' as const },
  { name: 'Robert Lee', initials: 'RL', id: '12343', amount: '$250.00', status: 'Completed' as const },
  { name: 'Emma Parker', initials: 'EP', id: '12342', amount: '$65.00', status: 'Pending' as const },
]

export const customerLocations = [
  { name: 'Kenya', customers: '0', x: 56, y: 55, tone: 'orange' as const },
]
