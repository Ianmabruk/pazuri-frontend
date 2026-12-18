import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import CartPage from './CartPage'
import MenuDashboardPage from './MenuDashboardPage'

const posterFixtures = [
  {
    id: 11,
    title: 'Family Feast Poster',
    category: 'Promotions',
    image_url: 'https://res.cloudinary.com/pazuri-test/image/upload/family.webp',
    description: 'A complete family menu.',
    price: 1800,
    source_type: 'upload',
    source_featured_menu_id: null,
    is_published: true,
    display_order: 0,
  },
  {
    id: 12,
    title: 'Fresh Catch Poster',
    category: 'Raw Fish Butchery',
    image_url: 'https://res.cloudinary.com/pazuri-test/image/upload/catch.webp',
    description: 'Fresh fish selection.',
    price: 1200,
    source_type: 'featured_menu',
    source_featured_menu_id: 3,
    is_published: true,
    display_order: 1,
  },
]

function LocationOutput() {
  const location = useLocation()
  return <output data-testid="route-path">{location.pathname}</output>
}

describe('MenuDashboardPage', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.stubGlobal('fetch', vi.fn(async () => ({
      ok: true,
      json: async () => ({ posters: posterFixtures }),
    })))
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  it('filters poster artwork and adds the selected poster with its server reference to checkout', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/menu']}>
        <Routes>
          <Route path="/menu" element={<MenuDashboardPage />} />
          <Route path="/cart" element={<CartPage />} />
        </Routes>
        <LocationOutput />
      </MemoryRouter>,
    )

    expect(await screen.findByRole('heading', { name: 'Family Feast Poster' })).toBeInTheDocument()
    await user.type(screen.getByRole('searchbox', { name: 'Search menu posters' }), 'Fresh Catch')
    expect(screen.getByRole('heading', { name: 'Fresh Catch Poster' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Family Feast Poster' })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Increase poster quantity' }))
    expect(screen.getByText('KSh 2,400')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Buy Now' }))

    expect(screen.getByRole('heading', { name: 'Your Basket' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Fresh Catch Poster' })).toBeInTheDocument()
    expect(screen.getAllByText('KSh 2,400')).toHaveLength(2)
    expect(screen.getByTestId('route-path')).toHaveTextContent('/cart')
    expect(JSON.parse(localStorage.getItem('pazuri-cart-v1') || '[]')).toEqual([
      expect.objectContaining({
        id: -12,
        menu_poster_id: 12,
        name: 'Fresh Catch Poster',
        quantity: 2,
      }),
    ])
  })
})
