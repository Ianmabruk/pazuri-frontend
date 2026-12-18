import { useEffect, useState } from 'react'
import { ArrowLeft, Minus, Plus, ShoppingCart, X } from 'lucide-react'
import { useNavigate, useLocation } from 'react-router-dom'
import PazuriBrand from '../components/PazuriBrand/PazuriBrand.jsx'
import { StorefrontImage, type Product, type CartItem, getProductPricing, formatKsh, CART_STORAGE_KEY, readCartItems, writeCartItems } from './shared'
import './CartPage.css'

export default function CartPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [cart, setCart] = useState<CartItem[]>(() => readCartItems())
  const [error, setError] = useState('')

  useEffect(() => {
    const syncCart = (event: StorageEvent) => {
      if (event.key === CART_STORAGE_KEY || event.key === null) setCart(readCartItems())
    }
    window.addEventListener('storage', syncCart)
    return () => window.removeEventListener('storage', syncCart)
  }, [])

  const cartCount = cart.reduce((total, item) => total + Number(item.quantity || 0), 0)
  const subtotal = cart.reduce((sum, item) => sum + getProductPricing(item).price * Number(item.quantity || 0), 0)

  const updateQuantity = (productId: number, delta: number) => {
    setCart((current) => {
      const next = current.map((item) => {
        if (item.id !== productId) return item
        const nextQuantity = Math.max(0, Number(item.quantity || 0) + delta)
        return nextQuantity <= 0 ? null : { ...item, quantity: nextQuantity }
      }).filter(Boolean) as CartItem[]
      writeCartItems(next)
      return next
    })
  }

  const removeFromCart = (productId: number) => {
    setCart((current) => {
      const next = current.filter((item) => item.id !== productId)
      writeCartItems(next)
      return next
    })
  }

  const clearCart = () => { setCart([]); writeCartItems([]) }

  const goCheckout = () => {
    if (cart.length === 0) return
    setError('')
    navigate('/', { state: { openCheckout: true } })
  }

  return (
    <div className="cart-page">
      <header className="cart-topbar">
        <button type="button" className="cart-back" onClick={() => navigate('/')} aria-label="Back to store homepage">
          <ArrowLeft size={20} strokeWidth={2} />
        </button>
        <div className="cart-brand"><PazuriBrand iconSize={40} /></div>
        <div className="cart-actions">
          <button type="button" className="cart-close" onClick={() => navigate('/')} aria-label="Close cart">
            <X size={18} strokeWidth={2} />
          </button>
        </div>
      </header>

      <main className="cart-main">
        <div className="cart-heading">
          <ShoppingCart size={22} strokeWidth={2} aria-hidden="true" />
          <div>
            <span className="cart-kicker">SHOPPING CART</span>
            <h1 className="cart-title">Your Basket</h1>
          </div>
        </div>

        {cart.length === 0 ? (
          <div className="cart-empty">
            <p>Your basket is empty.</p>
            <button type="button" className="cart-continue" onClick={() => navigate('/')}>Continue Shopping</button>
          </div>
        ) : (
          <>
            <div className="cart-items">
              {cart.map((item) => (
                <div key={item.id} className="cart-item">
                  <StorefrontImage
                    source={item.image_url || item.image}
                    alt={item.name}
                    className="cart-item-image"
                    sizes="72px"
                    loading="eager"
                  />
                  <div className="cart-item-copy">
                    <h4 className="cart-item-name">{item.name}</h4>
                    <p className="cart-item-unit">
                      <span className="numeric">{formatKsh(getProductPricing(item).price)}</span>
                      {item.unit ? ` · ${item.unit}` : ''}
                    </p>
                    <div className="cart-controls">
                      <button
                        type="button"
                        className="cart-qty-btn cart-qty-decrease"
                        onClick={() => updateQuantity(item.id, -1)}
                        aria-label={`Decrease quantity for ${item.name}`}
                      >
                        <Minus size={14} />
                      </button>
                      <span className="cart-qty-value">{item.quantity}</span>
                      <button
                        type="button"
                        className="cart-qty-btn cart-qty-increase"
                        onClick={() => updateQuantity(item.id, 1)}
                        aria-label={`Increase quantity for ${item.name}`}
                      >
                        <Plus size={14} />
                      </button>
                      <button
                        type="button"
                        className="cart-remove"
                        onClick={() => removeFromCart(item.id)}
                        aria-label={`Remove ${item.name} from basket`}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                  <strong className="cart-item-subtotal numeric">
                    {formatKsh(getProductPricing(item).price * Number(item.quantity || 0))}
                  </strong>
                </div>
              ))}
            </div>

            <div className="cart-summary">
              <div className="cart-summary-row">
                <span>Subtotal ({cartCount} item{cartCount === 1 ? '' : 's'})</span>
                <strong className="numeric">{formatKsh(subtotal)}</strong>
              </div>
              <button type="button" className="cart-clear" onClick={clearCart}>Remove all</button>
              <button type="button" className="cart-checkout" onClick={goCheckout}>
                CHECKOUT
              </button>
              <button type="button" className="cart-continue" onClick={() => navigate('/')}>Continue shopping</button>
            </div>
          </>
        )}
      </main>

      {location.state?.openCheckout && (
        <div className="cart-checkout-nudge" role="status" aria-live="polite">
          Opening checkout on the storefront…
        </div>
      )}
    </div>
  )
}
