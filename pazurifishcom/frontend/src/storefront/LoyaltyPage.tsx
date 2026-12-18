import React, { useEffect, useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import {
  Gift, EyeOff, Plus, LogOut, Shield, TrendingUp, CreditCard, Eye as EyeIcon, Wallet, UserRound,
  AlertCircle, ArrowLeft, ChevronRight,
} from 'lucide-react'
import { customerApi, loyaltyApi, formatKsh, type LoyaltyAccount, type LoyaltySettings, type LoyaltyTransaction, type LoyaltyRewardProduct } from './shared'
import { formatKenyanPhone } from '../lib/phone'

type LoyaltyReward = LoyaltyRewardProduct & { eligible: boolean }
import { Button, Input, Badge, Modal, LoadingState, EmptyState, PageHeader, Card, Section, Table } from '../components/SharedComponents'
import PazuriBrand from '../components/PazuriBrand/PazuriBrand.jsx'
import './LoyaltyPage.css'
import './AccountPage.css'

interface LoyaltyMetricCardProps {
  icon: React.ReactNode
  label: string
  value: string
  detail: string
  tone: 'blue' | 'orange'
}

function LoyaltyMetricCard({ icon, label, value, detail, tone }: LoyaltyMetricCardProps) {
  return (
    <article className={`loyalty-metric-card loyalty-metric-card--${tone}`}>
      <span className="loyalty-metric-card__icon" aria-hidden="true">{icon}</span>
      <div className="loyalty-metric-card__content">
        <p className="loyalty-metric-card__label">{label}</p>
        <strong className="loyalty-metric-card__value numeric-text">{value}</strong>
        <span className="loyalty-metric-card__detail">{detail}</span>
      </div>
    </article>
  )
}

export default function LoyaltyPage() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('pazuri-loyalty-token'))
  const [customer, setCustomer] = useState<any>(null)
  const [loyaltyAccount, setLoyaltyAccount] = useState<LoyaltyAccount | null>(null)
  const [loyaltySettings, setLoyaltySettings] = useState<LoyaltySettings | null>(null)
  const [rewards, setRewards] = useState<LoyaltyReward[]>([])
  const [transactions, setTransactions] = useState<LoyaltyTransaction[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [showPinModal, setShowPinModal] = useState(false)
  const [pinMode, setPinMode] = useState<'login' | 'register'>('login')
  const [pinForm, setPinForm] = useState({ fullName: '', email: '', phone: '', pin: '', confirmPin: '' })
  const [showPin, setShowPin] = useState(false)
  const [privacyAccepted, setPrivacyAccepted] = useState(false)
  const [balanceVisible, setBalanceVisible] = useState(true)
  const [redeeming, setRedeeming] = useState<Set<number>>(new Set())

  useEffect(() => {
    const t = localStorage.getItem('pazuri-loyalty-token')
    setToken(t)
    if (t) {
      loadAccount()
    }
  }, [])

  const loadAccount = async () => {
    if (!token) return
    setLoading(true)
    setError('')
    try {
      const [meRes, rewardsRes, settingsRes] = await Promise.allSettled([
        customerApi.me(token),
        loyaltyApi.rewards(token),
        loyaltyApi.settings.get(),
      ])
      if (meRes.status === 'fulfilled') {
        setCustomer(meRes.value.customer)
        setLoyaltyAccount(meRes.value.loyalty || null)
      }
      if (rewardsRes.status === 'fulfilled') {
        setRewards((rewardsRes.value.rewards || []).filter((r: any) => r.is_active !== false) as LoyaltyReward[])
        if (rewardsRes.value.account) setLoyaltyAccount(rewardsRes.value.account)
        if (rewardsRes.value.settings) setLoyaltySettings(rewardsRes.value.settings)
      }
      if (settingsRes.status === 'fulfilled') {
        setLoyaltySettings(settingsRes.value.settings)
      }
      loadTransactions()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load your rewards.')
    } finally {
      setLoading(false)
    }
  }

  const loadTransactions = async () => {
    if (!token) return
    try {
      const res = await loyaltyApi.transactions(token, 1, 8)
      setTransactions(Array.isArray(res.transactions) ? res.transactions : [])
    } catch (err) {
      console.error('Failed to load loyalty transactions:', err)
    }
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const { token: newToken, customer: customerData, loyalty } = await customerApi.login(pinForm.phone, pinForm.pin)
      localStorage.setItem('pazuri-loyalty-token', newToken)
      setToken(newToken)
      setCustomer(customerData)
      setLoyaltyAccount(loyalty || null)
      setShowPinModal(false)
      setPinForm({ fullName: '', email: '', phone: '', pin: '', confirmPin: '' })
      await loadAccount()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      if (!privacyAccepted) {
        throw new Error('Accept the Privacy Policy before creating an account.')
      }
      const { token: newToken, customer: customerData, loyalty } = await customerApi.register(
        pinForm.fullName,
        pinForm.phone,
        pinForm.pin,
        pinForm.confirmPin,
        '',
        privacyAccepted,
        pinForm.email,
      )
      localStorage.setItem('pazuri-loyalty-token', newToken)
      setToken(newToken)
      setCustomer(customerData)
      setLoyaltyAccount(loyalty || null)
      setShowPinModal(false)
      setPinForm({ fullName: '', email: '', phone: '', pin: '', confirmPin: '' })
      setPrivacyAccepted(false)
      await loadAccount()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed')
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = () => {
    if (token) {
      customerApi.logout(token).catch(() => {})
    }
    localStorage.removeItem('pazuri-loyalty-token')
    setToken(null)
    setCustomer(null)
    setLoyaltyAccount(null)
    setRewards([])
    setTransactions([])
    setError('')
  }

  const redeem = async (reward: LoyaltyReward) => {
    if (!token) return
    if (redeeming.has(reward.id)) return
    setRedeeming((prev) => new Set([...prev, reward.id]))
    try {
      const res = await loyaltyApi.createRedemptionRequest(token, reward.id)
      setError(res.message || 'Redemption request submitted.')
      setRewards((current) => current.map((r) => (r.id === reward.id ? { ...r, eligible: false } : r)))
      await loadAccount()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit redemption request.')
    } finally {
      setRedeeming((prev) => { const next = new Set(prev); next.delete(reward.id); return next })
    }
  }

  const pointValueKes = Number(loyaltySettings?.point_value_kes || 0)
  const pointsPerKes = Number(loyaltySettings?.points_per_kes || 0)
  const availablePoints = loyaltyAccount?.available_points ?? 0
  const monetaryValue = availablePoints * pointValueKes
  const earningsRule = pointsPerKes > 0
    ? pointsPerKes < 1
      ? `Earn 1 point for every ${formatKsh(1 / pointsPerKes)} spent on eligible orders.`
      : `Earn ${pointsPerKes} point${pointsPerKes === 1 ? '' : 's'} for every KSh 1 spent on eligible orders.`
    : 'Points are awarded according to the current rewards programme rules.'

  const initials = customer?.full_name
    ? customer.full_name.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2) || 'U'
    : 'U'

  return (
    <div className="loyalty-page account-page" id="account">
      <header className="account-topbar loyalty-account-topbar">
        <button type="button" className="account-back" onClick={() => navigate(-1)} aria-label="Back">
          <ArrowLeft size={20} />
        </button>
        <div className="account-brand"><PazuriBrand iconSize={40} /></div>
        {token ? (
          <button type="button" className="account-logout" onClick={handleLogout} aria-label="Log out">
            <LogOut size={20} />
          </button>
        ) : (
          <button type="button" className="account-logout" onClick={() => { setPinMode('login'); setShowPinModal(true) }} aria-label="Sign in">
            <UserRound size={20} />
          </button>
        )}
      </header>

      <main className="loyalty-main">
        {!token ? (
          <section className="loyalty-landing">
            <div className="loyalty-hero">
              <div className="loyalty-hero-icon"><Gift size={48} /></div>
              <p className="loyalty-eyebrow">PAZURI FISH CUSTOMER REWARDS</p>
              <h1 className="loyalty-hero-title">Pazuri Rewards</h1>
              <p className="loyalty-hero-subtitle">
                Earn points on your orders and use them as discounts at checkout. Sign in to see your balance and redeem rewards.
              </p>
              <div className="loyalty-benefits">
                <div className="loyalty-benefit card">
                  <div className="loyalty-benefit__icon loyalty-benefit__icon--blue"><Gift size={28} /></div>
                  <p className="loyalty-benefit__title">Earn on Every Purchase</p>
                  <p className="loyalty-benefit__description">{earningsRule}</p>
                </div>
                <div className="loyalty-benefit card">
                  <div className="loyalty-benefit__icon loyalty-benefit__icon--orange"><Shield size={28} /></div>
                  <p className="loyalty-benefit__title">Points Value</p>
                  <p className="loyalty-benefit__description">Each point is worth {formatKsh(pointValueKes)}. Points are applied as a discount on future orders.</p>
                </div>
                <div className="loyalty-benefit card">
                  <div className="loyalty-benefit__icon loyalty-benefit__icon--blue"><Wallet size={28} /></div>
                  <p className="loyalty-benefit__title">Redeem Rewards</p>
                  <p className="loyalty-benefit__description">Exchange your points for menu items and discounts.</p>
                </div>
              </div>
              <div className="loyalty-cta-buttons">
                <Button variant="primary" size="lg" onClick={() => { setPinMode('login'); setShowPinModal(true); }}>
                  <UserRound size={20} /> Sign in
                </Button>
                <Button variant="secondary" size="lg" onClick={() => { setPinMode('register'); setShowPinModal(true); }}>
                  <Plus size={20} /> Create account
                </Button>
              </div>
            </div>
          </section>
        ) : (
          <div className="account-main loyalty-rewards-dashboard">
            {error && <p className="account-inline-error" role="alert"><AlertCircle size={16} /> {error}</p>}

            <section className="account-profile-card">
              <div className="account-avatar" aria-label={`${initials} customer avatar`}>{initials}</div>
              <div className="account-profile-copy">
                <p className="account-eyebrow">WELCOME BACK · PAZURI REWARDS</p>
                <h1>{customer?.full_name || 'Customer'}</h1>
                <p className="account-phone">{formatKenyanPhone(customer?.phone || '')}</p>
              </div>
              <span className="account-points-pill"><Gift size={14} /> {availablePoints.toLocaleString()} points</span>
            </section>

            <section className="account-section loyalty-rewards-overview" aria-labelledby="rewards-title">
              <p className="account-section-eyebrow">REWARD BALANCE</p>
              <h2 id="rewards-title">Your rewards</h2>
              <p className="account-section-subtitle">Use your points as a discount on eligible future orders</p>

              <div className="account-wallet-card loyalty-points-card">
                <div className="account-wallet-top">
                  <div>
                    <p>Available points</p>
                    <div className="loyalty-points-value numeric-text">
                      <strong>{availablePoints.toLocaleString()}</strong>
                      <span>points</span>
                    </div>
                  </div>
                  <button type="button" className="account-recharge-button" onClick={() => navigate('/shop/raw-fish-butchery')}>
                    Shop &amp; Earn
                  </button>
                </div>
                <p className="account-wallet-helper">Use your points as a discount on a future order at checkout.</p>
                <div className="account-wallet-stats">
                  <span>Estimated value <strong className="numeric-text">{formatKsh(monetaryValue)}</strong></span>
                  <span>Per point <strong className="numeric-text">{formatKsh(pointValueKes)}</strong></span>
                </div>
              </div>

              <div className="loyalty-metrics-grid">
                <LoyaltyMetricCard
                  icon={<TrendingUp size={23} />}
                  label="Points earned"
                  value={loyaltyAccount?.total_earned.toLocaleString() || '0'}
                  detail="Earned from eligible purchases"
                  tone="blue"
                />
                <LoyaltyMetricCard
                  icon={<CreditCard size={23} />}
                  label="Points redeemed"
                  value={loyaltyAccount?.total_redeemed.toLocaleString() || '0'}
                  detail={formatKsh((loyaltyAccount?.total_redeemed ?? 0) * pointValueKes) + ' redeemed at checkout'}
                  tone="orange"
                />
              </div>
            </section>

            <section className="account-section" aria-labelledby="shop-redeem-title">
              <p className="account-section-eyebrow">REWARDS</p>
              <h2 id="shop-redeem-title">Shop &amp; Redeem</h2>
              <p className="account-section-subtitle">Exchange your points for available rewards</p>
              {rewards.length === 0 ? (
                <div className="account-activity-card">
                  <div className="account-empty-state">
                    <span className="account-empty-icon"><Gift size={28} /></span>
                    <strong>No rewards available</strong>
                    <p>Check back soon for new rewards to redeem.</p>
                  </div>
                </div>
              ) : (
                <div className="loyalty-rewards-grid">
                  {rewards.map((reward) => {
                    const eligible = reward.eligible !== false && availablePoints >= reward.points_required
                    const canRedeem = eligible && !redeeming.has(reward.id)
                    return (
                      <article key={reward.id} className={`loyalty-reward-card${!eligible ? ' loyalty-reward-card--ineligible' : ''}`}>
                        <div className="loyalty-reward-card__image">
                          {reward.image_url ? <img src={reward.image_url} alt={reward.name} className="loyalty-reward-image" loading="lazy" /> : <div className="loyalty-reward-image placeholder"><Gift size={34} /></div>}
                        </div>
                        <div className="loyalty-reward-card__body">
                          <h3 className="loyalty-reward-card__name">{reward.name}</h3>
                          <p className="loyalty-reward-card__desc">{reward.description}</p>
                          <div className="loyalty-reward-card__meta">
                            <span className="loyalty-reward-card__points">{reward.points_required} pts</span>
                            <span className="loyalty-reward-card__category">{reward.category}</span>
                          </div>
                          <button type="button" className="loyalty-redeem-button" onClick={() => redeem(reward)} disabled={!canRedeem}>
                            {redeeming.has(reward.id) ? 'Submitting…' : canRedeem ? 'Redeem' : 'Insufficient points'}
                          </button>
                        </div>
                      </article>
                    )
                  })}
                </div>
              )}
            </section>

            <section className="account-section" aria-labelledby="points-activity-title">
              <p className="account-section-eyebrow">ACTIVITY</p>
              <h2 id="points-activity-title">Recent points activity</h2>
              <p className="account-section-subtitle">Your latest loyalty transactions</p>
              <div className="account-orders-card loyalty-activity-card">
                {transactions.length === 0 ? (
                  <div className="account-empty-state account-empty-state--orders">
                    <strong>No transactions yet</strong>
                    <p>Your points activity will appear here.</p>
                  </div>
                ) : (
                  <>
                    <div className="loyalty-activity-head" aria-hidden="true">
                      <span>DATE</span><span>TYPE</span><span>POINTS</span><span>BALANCE</span>
                    </div>
                    {transactions.map((transaction) => (
                      <div className="loyalty-activity-row" key={transaction.id}>
                        <span>{new Date(transaction.created_at).toLocaleString()}</span>
                        <b className={`loyalty-activity-type loyalty-activity-type--${transaction.transaction_type}`}>
                          {transaction.transaction_type}
                        </b>
                        <strong className={transaction.points > 0 ? 'is-credit' : 'is-debit'}>
                          {transaction.points > 0 ? '+' : ''}{transaction.points.toLocaleString()}
                        </strong>
                        <span className="numeric-text">{transaction.balance_after.toLocaleString()}</span>
                      </div>
                    ))}
                  </>
                )}
              </div>
            </section>
          </div>
        )}
      </main>

      <Modal
        isOpen={showPinModal}
        onClose={() => {
          setShowPinModal(false)
          setPinForm({ fullName: '', email: '', phone: '', pin: '', confirmPin: '' })
          setError('')
          setPinMode('login')
        }}
        title={pinMode === 'register' ? 'Create your account' : 'Welcome back'}
        size="md"
      >
        <div className="loyalty-pin-modal">
          {error && (
            <div className="alert alert-error" role="alert" aria-live="assertive" aria-atomic="true" style={{
              display: 'flex', alignItems: 'center', gap: 'var(--space-3)', padding: 'var(--space-4)',
              borderRadius: 'var(--radius-lg)', marginBottom: 'var(--space-6)', background: 'var(--color-error-light)',
              border: '1px solid var(--color-error)', color: 'var(--color-error)'
            }}>
              <AlertCircle size={20} />
              <span>{error}</span>
            </div>
          )}
          {pinMode === 'login' && (
            <form onSubmit={handleLogin} className="loyalty-pin-form">
              <div className="form-group">
                <label className="form-label" htmlFor="loyalty-login-phone">Phone Number</label>
                <div className="loyalty-phone-entry">
                  <span className="loyalty-phone-prefix" aria-hidden="true">🇰🇪 +254</span>
                  <Input id="loyalty-login-phone" type="tel" name="phone" placeholder="7XX XXX XXX"
                    value={pinForm.phone} onChange={(e) => setPinForm({ ...pinForm, phone: e.target.value })}
                    required inputMode="numeric" autoComplete="tel" />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="loyalty-login-pin">4-Digit PIN</label>
                <div className="relative">
                  <Input id="loyalty-login-pin" type={showPin ? 'text' : 'password'} name="pin" placeholder="••••"
                    value={pinForm.pin} onChange={(e) => setPinForm({ ...pinForm, pin: e.target.value.replace(/\D/g, '').slice(0, 4) })}
                    required inputMode="numeric" autoComplete="one-time-code" maxLength={4}
                    style={{ letterSpacing: '0.5em', textAlign: 'center' }} />
                  <button type="button" onClick={() => setShowPin(!showPin)} aria-label={showPin ? 'Hide PIN' : 'Show PIN'} className="pin-toggle loyalty-pin-toggle">
                    {showPin ? <EyeIcon size={20} /> : <EyeOff size={20} />}
                  </button>
                </div>
              </div>
              <Button type="submit" className="w-full mt-4" size="lg" loading={loading}>
                <Gift size={20} /> Log in
              </Button>
              <p className="loyalty-auth-help-link"><Link to="#" onClick={(e) => { e.preventDefault(); setPinMode('register'); }}>Create an account</Link></p>
            </form>
          )}
          {pinMode === 'register' && (
            <form onSubmit={handleRegister} className="loyalty-pin-form">
              <div className="form-group">
                <label className="form-label" htmlFor="loyalty-register-name">Full Name</label>
                <Input id="loyalty-register-name" type="text" name="fullName" placeholder="Enter your full name"
                  value={pinForm.fullName} onChange={(e) => setPinForm({ ...pinForm, fullName: e.target.value })}
                  required autoComplete="name" />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="loyalty-register-email">Email Address (optional)</label>
                <Input id="loyalty-register-email" type="email" name="email" placeholder="you@example.com"
                  value={pinForm.email} onChange={(e) => setPinForm({ ...pinForm, email: e.target.value })} autoComplete="email" />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="loyalty-register-phone">Phone Number</label>
                <div className="loyalty-phone-entry">
                  <span className="loyalty-phone-prefix" aria-hidden="true">🇰🇪 +254</span>
                  <Input id="loyalty-register-phone" type="tel" name="phone" placeholder="7XX XXX XXX"
                    value={pinForm.phone} onChange={(e) => setPinForm({ ...pinForm, phone: e.target.value })}
                    required inputMode="numeric" autoComplete="tel" />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="loyalty-register-pin">Create 4-Digit PIN</label>
                <div className="relative">
                  <Input id="loyalty-register-pin" type={showPin ? 'text' : 'password'} name="pin" placeholder="••••"
                    value={pinForm.pin} onChange={(e) => setPinForm({ ...pinForm, pin: e.target.value.replace(/\D/g, '').slice(0, 4) })}
                    required inputMode="numeric" autoComplete="new-password" maxLength={4}
                    style={{ letterSpacing: '0.5em', textAlign: 'center' }} />
                  <button type="button" onClick={() => setShowPin(!showPin)} aria-label={showPin ? 'Hide PIN' : 'Show PIN'} className="pin-toggle loyalty-pin-toggle">
                    {showPin ? <EyeIcon size={20} /> : <EyeOff size={20} />}
                  </button>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="loyalty-register-confirm-pin">Confirm PIN</label>
                <div className="relative">
                  <Input id="loyalty-register-confirm-pin" type={showPin ? 'text' : 'password'} name="confirmPin" placeholder="••••"
                    value={pinForm.confirmPin} onChange={(e) => setPinForm({ ...pinForm, confirmPin: e.target.value.replace(/\D/g, '').slice(0, 4) })}
                    required inputMode="numeric" autoComplete="new-password" maxLength={4}
                    style={{ letterSpacing: '0.5em', textAlign: 'center' }} />
                </div>
              </div>
              <label className="loyalty-privacy-consent">
                <input type="checkbox" required checked={privacyAccepted} onChange={(event) => setPrivacyAccepted(event.target.checked)} />
                <span>By registering, I agree to the <Link to="/terms-and-conditions">Terms &amp; Conditions</Link> and <Link to="/privacy-policy">Privacy Policy</Link>.</span>
              </label>
              <Button type="submit" className="w-full mt-4" size="lg" loading={loading}>
                <Plus size={20} /> Create Account
              </Button>
            </form>
          )}
        </div>
      </Modal>
    </div>
  )
}
