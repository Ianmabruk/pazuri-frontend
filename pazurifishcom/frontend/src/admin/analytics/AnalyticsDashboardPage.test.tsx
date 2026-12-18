import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import AnalyticsDashboardPage from './AnalyticsDashboardPage'

describe('AnalyticsDashboardPage', () => {
  it('switches chart metric and timeframe using sample data', async () => {
    const user = userEvent.setup()
    render(<AnalyticsDashboardPage />)

    expect(screen.getByRole('heading', { name: 'Analytics Dashboard' })).toBeInTheDocument()
    expect(screen.getByText('Total Revenue')).toBeInTheDocument()
    await user.click(screen.getByRole('tab', { name: 'Orders' }))
    expect(screen.getByLabelText('Orders trend chart')).toBeInTheDocument()
    expect(screen.getByText('Total orders from 01 Dec - 31 Dec 2023')).toBeInTheDocument()

    await user.selectOptions(screen.getByRole('combobox', { name: 'Revenue chart timeframe' }), 'last_7_days')
    expect(screen.getByText('Total orders from 25 Dec - 31 Dec 2023')).toBeInTheDocument()
  })

  it('updates the donut readout and map callout when a sample region is selected', async () => {
    const user = userEvent.setup()
    render(<AnalyticsDashboardPage />)

    const categoryLegend = screen.getByText('Electronics').closest('button')
    expect(categoryLegend).not.toBeNull()
    await user.click(categoryLegend!)
    expect(screen.getAllByText('Electronics')).toHaveLength(2)
    expect(screen.getByText('$32,042')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Kenya: 0 customers' }))
    const locationPanel = screen.getByRole('region', { name: /Customers by Location/ })
    expect(within(locationPanel).getAllByText('Kenya')).toHaveLength(2)
    expect(within(locationPanel).getByText('0 customers')).toBeInTheDocument()
  })

  it('creates a report from mock data and announces the result', async () => {
    const user = userEvent.setup()
    render(<AnalyticsDashboardPage />)

    await user.click(screen.getByRole('button', { name: 'Create Report' }))
    const dialog = screen.getByRole('dialog', { name: 'Create a report' })
    await user.type(within(dialog).getByLabelText('Report name'), 'December overview')
    fireEvent.submit(within(dialog).getByRole('button', { name: 'Create Report' }).closest('form')!)

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('"December overview" report created from mock data.')
  })
})
