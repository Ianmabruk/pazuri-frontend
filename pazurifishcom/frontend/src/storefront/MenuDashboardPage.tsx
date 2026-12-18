import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, Check, ChevronLeft, ChevronRight, Minus, Plus, Search, ShoppingCart, Utensils, X } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import PazuriBrand from '../components/PazuriBrand/PazuriBrand.jsx'
import { apiUrl } from '../lib/api'
import {
  CART_STORAGE_KEY,
  formatKsh,
  readCartItems,
  StorefrontImage,
  writeCartItems,
  type CartItem,
} from './shared'
import './MenuDashboardPage.css'

export type MenuPoster = {
  id: number
  title: string
  category: string
  image_url: string
  description: string
  price: number
  source_type: 'upload' | 'featured_menu'
  source_featured_menu_id: number | null
  is_published: boolean
  display_order: number
}

type GalleryView = 'gallery' | 'spotlight'

const isMenuPoster = (value: unknown): value is MenuPoster => {
  if (!value || typeof value !== 'object') return false
  const poster = value as MenuPoster
  return Number.isInteger(poster.id)
    && typeof poster.title === 'string'
    && typeof poster.category === 'string'
    && typeof poster.image_url === 'string'
    && typeof poster.description === 'string'
    && Number.isFinite(poster.price)
    && (poster.source_type === 'upload' || poster.source_type === 'featured_menu')
    && (poster.source_featured_menu_id === null || Number.isInteger(poster.source_featured_menu_id))
    && typeof poster.is_published === 'boolean'
    && Number.isInteger(poster.display_order)
}

const posterImageUrl = (source: string, width: number) => source.includes('/image/upload/')
  ? source.replace('/image/upload/', `/image/upload/f_auto,q_auto,w_${width},c_limit/`)
  : source

export default function MenuDashboardPage() {
  const navigate = useNavigate()
  const [posters, setPosters] = useState<MenuPoster[]>([])
  const [cart, setCart] = useState<CartItem[]>(() => readCartItems())
  const [selectedPosterId, setSelectedPosterId] = useState<number | null>(null)
  const [previewPoster, setPreviewPoster] = useState<MenuPoster | null>(null)
  const [quantity, setQuantity] = useState(1)
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All categories')
  const [view, setView] = useState<GalleryView>('gallery')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [retryCount, setRetryCount] = useState(0)

  useEffect(() => {
    let active = true
    const loadPosters = async () => {
      setLoading(true)
      setError('')
      try {
        const response = await fetch(apiUrl('menu/posters'))
        const payload: { posters?: unknown; error?: string } = await response.json()
        if (!response.ok) throw new Error(payload.error || 'Unable to load menu posters.')
        const rawPosters = payload.posters
        if (!Array.isArray(rawPosters)) {
          throw new Error('The menu service returned invalid poster data.')
        }
        const items = rawPosters.filter((poster: unknown): poster is MenuPoster => isMenuPoster(poster))
        if (items.length !== rawPosters.length) {
          throw new Error('The menu service returned invalid poster data.')
        }
        if (active) {
          setPosters(items)
          setSelectedPosterId((current) => items.some((poster) => poster.id === current)
            ? current
            : items[0]?.id ?? null)
        }
      } catch (loadError) {
        if (active) setError(loadError instanceof Error ? loadError.message : 'Unable to load menu posters.')
      } finally {
        if (active) setLoading(false)
      }
    }
    void loadPosters()
    return () => { active = false }
  }, [retryCount])

  useEffect(() => {
    const syncCart = (event: StorageEvent) => {
      if (event.key === CART_STORAGE_KEY || event.key === null) setCart(readCartItems())
    }
    window.addEventListener('storage', syncCart)
    return () => window.removeEventListener('storage', syncCart)
  }, [])

  const categories = useMemo(
    () => ['All categories', ...new Set(posters.map((poster) => poster.category).filter(Boolean))],
    [posters],
  )
  const filteredPosters = useMemo(() => {
    const query = search.trim().toLocaleLowerCase()
    return posters.filter((poster) => {
      const matchesCategory = category === 'All categories' || poster.category === category
      const matchesSearch = !query || `${poster.title} ${poster.category} ${poster.description}`.toLocaleLowerCase().includes(query)
      return matchesCategory && matchesSearch
    })
  }, [category, posters, search])

  useEffect(() => {
    if (filteredPosters.length === 0) {
      if (selectedPosterId !== null) setSelectedPosterId(null)
      return
    }
    if (!filteredPosters.some((poster) => poster.id === selectedPosterId)) {
      setSelectedPosterId(filteredPosters[0].id)
      setQuantity(1)
    }
  }, [filteredPosters, selectedPosterId])

  const selectedPoster = posters.find((poster) => poster.id === selectedPosterId) ?? null
  const cartCount = cart.reduce((total, item) => total + Number(item.quantity || 0), 0)
  const selectedIndex = selectedPoster ? filteredPosters.findIndex((poster) => poster.id === selectedPoster.id) : -1

  const selectPoster = (poster: MenuPoster) => {
    setSelectedPosterId(poster.id)
    setQuantity(1)
  }

  const addPosterToCart = (poster: MenuPoster, units: number) => {
    const posterCartId = -poster.id
    const existing = cart.find((item) => item.menu_poster_id === poster.id)
    const next = existing
      ? cart.map((item) => item.menu_poster_id === poster.id
        ? { ...item, quantity: item.quantity + units }
        : item)
      : [...cart, {
        id: posterCartId,
        menu_poster_id: poster.id,
        name: poster.title,
        category: poster.category,
        description: poster.description,
        price: poster.price,
        selling_price: poster.price,
        unit: 'menu poster',
        image: poster.image_url,
        image_url: poster.image_url,
        stock_quantity: Number.MAX_SAFE_INTEGER,
        is_available: true,
        quantity: units,
      }]
    setCart(writeCartItems(next))
    navigate('/cart')
  }

  const stepSelection = (direction: -1 | 1) => {
    if (filteredPosters.length === 0) return
    const nextIndex = selectedIndex < 0
      ? 0
      : (selectedIndex + direction + filteredPosters.length) % filteredPosters.length
    selectPoster(filteredPosters[nextIndex])
  }

  const renderPosterImage = (poster: MenuPoster, className: string, width = 900, fullSize = false) => (
    <StorefrontImage
      source={fullSize ? poster.image_url : posterImageUrl(poster.image_url, width)}
      alt={`${poster.title} menu poster`}
      className={className}
      sizes="(max-width: 700px) 100vw, (max-width: 1100px) 50vw, 33vw"
      loading={fullSize ? 'eager' : 'lazy'}
    />
  )

  return (
    <div className="menu-dashboard-page">
      <header className="menu-topbar">
        <button type="button" className="menu-back" onClick={() => navigate('/')} aria-label="Back to homepage">
          <ArrowLeft size={20} strokeWidth={2} />
        </button>
        <div className="menu-brand"><PazuriBrand iconSize={40} /></div>
        <div className="menu-actions">
          <button type="button" className="menu-cart" onClick={() => navigate('/cart')} aria-label={`Shopping cart (${cartCount} items)`}>
            <ShoppingCart size={20} strokeWidth={2} aria-hidden="true" />
            {cartCount > 0 && <span className="menu-cart-count">{cartCount}</span>}
          </button>
        </div>
      </header>

      <main className="menu-main">
        <div className="menu-heading">
          <Utensils size={30} aria-hidden="true" className="menu-icon" />
          <div>
            <p className="menu-kicker">Pazuri Fish Menu</p>
            <h1 className="menu-title">Today's Menu</h1>
            <p className="menu-subtitle">Explore our latest menus, meals, combos, and seasonal offers.</p>
          </div>
        </div>

        <section className="menu-gallery-controls" aria-label="Menu poster controls">
          <label className="menu-search">
            <Search size={18} aria-hidden="true" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search menus"
              aria-label="Search menu posters"
            />
          </label>
          <label className="menu-category-filter">
            <span>Category</span>
            <select value={category} onChange={(event) => setCategory(event.target.value)} aria-label="Filter menu posters by category">
              {categories.map((option) => <option key={option} value={option}>{option}</option>)}
            </select>
          </label>
          <div className="menu-view-toggle" role="group" aria-label="Menu poster view">
            <button type="button" className={view === 'gallery' ? 'active' : ''} aria-pressed={view === 'gallery'} onClick={() => setView('gallery')}>
              Gallery
            </button>
            <button type="button" className={view === 'spotlight' ? 'active' : ''} aria-pressed={view === 'spotlight'} onClick={() => setView('spotlight')}>
              Spotlight
            </button>
          </div>
        </section>

        {selectedPoster && (
          <section className="menu-purchase-bar" aria-label="Selected menu poster purchase">
            <button type="button" className="menu-purchase-step" onClick={() => stepSelection(-1)} aria-label="Select previous poster" disabled={filteredPosters.length < 2}>
              <ChevronLeft size={18} />
            </button>
            <button type="button" className="menu-purchase-poster" onClick={() => setPreviewPoster(selectedPoster)} aria-label={`Preview ${selectedPoster.title}`}>
              {renderPosterImage(selectedPoster, 'menu-purchase-thumb', 180)}
            </button>
            <div className="menu-purchase-copy">
              <strong>{selectedPoster.title}</strong>
              <span>{selectedPoster.category}</span>
            </div>
            <strong className="menu-purchase-price">{formatKsh(selectedPoster.price)}</strong>
            <div className="menu-quantity" aria-label="Quantity">
              <button type="button" onClick={() => setQuantity((current) => Math.max(1, current - 1))} aria-label="Decrease poster quantity">
                <Minus size={15} />
              </button>
              <span aria-live="polite">{quantity}</span>
              <button type="button" onClick={() => setQuantity((current) => current + 1)} aria-label="Increase poster quantity">
                <Plus size={15} />
              </button>
            </div>
            <span className="menu-purchase-subtotal">Subtotal <strong>{formatKsh(selectedPoster.price * quantity)}</strong></span>
            <button type="button" className="menu-buy-button" onClick={() => addPosterToCart(selectedPoster, quantity)}>
              Buy Now
            </button>
            <button type="button" className="menu-purchase-step menu-purchase-next" onClick={() => stepSelection(1)} aria-label="Select next poster" disabled={filteredPosters.length < 2}>
              <ChevronRight size={18} />
            </button>
          </section>
        )}

        {loading ? (
          <div className="menu-poster-loading" role="status" aria-label="Loading menu posters">
            {Array.from({ length: 3 }, (_, index) => <div className="menu-poster-skeleton" key={index} />)}
          </div>
        ) : error ? (
          <div className="menu-poster-empty" role="alert">
            <h2>Menu posters couldn't be loaded</h2>
            <p>{error}</p>
            <button type="button" className="menu-buy-button" onClick={() => setRetryCount((count) => count + 1)}>Try again</button>
          </div>
        ) : filteredPosters.length === 0 ? (
          <div className="menu-poster-empty">
            <h2>{posters.length ? 'No matching posters' : 'Our menu is being refreshed'}</h2>
            <p>{posters.length ? 'Try another search or category.' : 'Check back soon for our latest menu posters.'}</p>
          </div>
        ) : view === 'spotlight' ? (
          <section className="menu-spotlight" aria-label="Spotlight menu posters">
            <article className="menu-spotlight-main">
              {renderPosterImage(selectedPoster ?? filteredPosters[0], 'menu-spotlight-image', 1100)}
              <div className="menu-spotlight-details">
                <span className="menu-poster-category">{(selectedPoster ?? filteredPosters[0]).category}</span>
                <h2>{(selectedPoster ?? filteredPosters[0]).title}</h2>
                <p>{(selectedPoster ?? filteredPosters[0]).description}</p>
                <strong>{formatKsh((selectedPoster ?? filteredPosters[0]).price)}</strong>
                <button type="button" className="menu-buy-button" onClick={() => setPreviewPoster(selectedPoster ?? filteredPosters[0])}>
                  Inspect poster
                </button>
              </div>
            </article>
            <div className="menu-spotlight-list" aria-label="Other posters">
              {filteredPosters.map((poster) => (
                <button
                  type="button"
                  key={poster.id}
                  className={poster.id === selectedPosterId ? 'menu-spotlight-choice active' : 'menu-spotlight-choice'}
                  onClick={() => selectPoster(poster)}
                  aria-pressed={poster.id === selectedPosterId}
                >
                  {renderPosterImage(poster, 'menu-spotlight-choice-image', 220)}
                  <span>{poster.title}</span>
                </button>
              ))}
            </div>
          </section>
        ) : (
          <section className="menu-poster-grid" aria-label="Menu poster gallery">
            {filteredPosters.map((poster) => (
              <article className={poster.id === selectedPosterId ? 'menu-poster-card selected' : 'menu-poster-card'} key={poster.id}>
                <button type="button" className="menu-poster-artwork" onClick={() => { selectPoster(poster); setPreviewPoster(poster) }} aria-label={`Preview ${poster.title}`}>
                  {renderPosterImage(poster, 'menu-poster-image', 850)}
                  {poster.id === selectedPosterId && <span className="menu-poster-selected"><Check size={16} aria-hidden="true" /> Selected</span>}
                </button>
                <div className="menu-poster-info">
                  <span className="menu-poster-category">{poster.category}</span>
                  <h2>{poster.title}</h2>
                  {poster.description && <p>{poster.description}</p>}
                  <div className="menu-poster-card-footer">
                    <strong>{formatKsh(poster.price)}</strong>
                    <button type="button" onClick={() => selectPoster(poster)} aria-pressed={poster.id === selectedPosterId}>
                      {poster.id === selectedPosterId ? 'Selected' : 'Select menu'}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </section>
        )}
      </main>

      {previewPoster && (
        <div className="menu-poster-dialog-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setPreviewPoster(null)
        }}>
          <section className="menu-poster-dialog" role="dialog" aria-modal="true" aria-labelledby="menu-poster-dialog-title">
            <button type="button" className="menu-poster-dialog-close" onClick={() => setPreviewPoster(null)} aria-label="Close poster preview">
              <X size={20} />
            </button>
            {renderPosterImage(previewPoster, 'menu-poster-dialog-image', 1600, true)}
            <div className="menu-poster-dialog-details">
              <span className="menu-poster-category">{previewPoster.category}</span>
              <h2 id="menu-poster-dialog-title">{previewPoster.title}</h2>
              {previewPoster.description && <p>{previewPoster.description}</p>}
              <strong>{formatKsh(previewPoster.price)}</strong>
              <button type="button" className="menu-buy-button" onClick={() => addPosterToCart(previewPoster, quantity)}>
                Buy Now
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  )
}
