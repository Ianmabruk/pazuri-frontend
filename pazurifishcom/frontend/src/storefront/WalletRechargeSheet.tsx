import { useEffect, useMemo, useState } from 'react'
import { LockKeyhole, Smartphone, X } from 'lucide-react'
import MpesaPromptAnimation from './MpesaPromptAnimation'

type WalletRechargeSheetProps = {
  open: boolean
  phone: string
  onClose: () => void
  onSubmit: (amount: number) => Promise<{
    rechargeId: number
    paymentStatus: 'pending' | 'processing' | 'completed' | 'awaiting_verification' | 'verified_and_credited' | 'failed' | 'cancelled'
  } | void>
  onStatusPoll: (rechargeId: number) => Promise<'pending' | 'processing' | 'completed' | 'awaiting_verification' | 'verified_and_credited' | 'failed' | 'cancelled'>
  onResend: (rechargeId: number) => Promise<unknown>
  onSuccess: () => Promise<void>
  formatPhone: (phone: string) => string
  formatAmount: (amount: number) => string
}

export default function WalletRechargeSheet({
  open,
  phone,
  onClose,
  onSubmit,
  onStatusPoll,
  onResend,
  onSuccess,
  formatPhone,
  formatAmount,
}: WalletRechargeSheetProps) {
  const [amount, setAmount] = useState(2500)
  const [stage, setStage] = useState<'form' | 'prompt'>('form')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [rechargeId, setRechargeId] = useState<number | null>(null)
  const [paymentStatus, setPaymentStatus] = useState<'pending' | 'processing' | 'completed' | 'awaiting_verification' | 'verified_and_credited' | 'failed' | 'cancelled'>('pending')
  const [resendCooldown, setResendCooldown] = useState(0)

  const isValidAmount = useMemo(() => Number.isFinite(amount) && amount >= 1, [amount])

  useEffect(() => {
    if (!open) return
    setStage('form')
    setAmount(2500)
    setError('')
    setRechargeId(null)
    setPaymentStatus('pending')
  }, [open])

  useEffect(() => {
    if (resendCooldown <= 0) return
    const timer = window.setTimeout(() => setResendCooldown((value) => Math.max(0, value - 1)), 1000)
    return () => window.clearTimeout(timer)
  }, [resendCooldown])

  useEffect(() => {
    if (stage !== 'prompt' || rechargeId === null || paymentStatus === 'completed' || paymentStatus === 'awaiting_verification' || paymentStatus === 'verified_and_credited' || paymentStatus === 'failed' || paymentStatus === 'cancelled') return
    const timer = window.setInterval(() => {
      void onStatusPoll(rechargeId).then((status) => {
        setPaymentStatus(status)
        if (status === 'completed' || status === 'verified_and_credited') void onSuccess()
      }).catch((pollError) => {
        setError(pollError instanceof Error ? pollError.message : 'Unable to confirm payment.')
      })
    }, 3000)
    return () => window.clearInterval(timer)
  }, [onStatusPoll, onSuccess, paymentStatus, rechargeId, stage])

  if (!open) return null

  const submit = async () => {
    if (!isValidAmount) {
      setError('Enter an amount of at least KSh 1.')
      return
    }
    setSubmitting(true)
    setError('')
    try {
      const result = await onSubmit(amount)
      if (result?.rechargeId) setRechargeId(result.rechargeId)
      setPaymentStatus(result?.paymentStatus || 'pending')
      setStage('prompt')
      setResendCooldown(30)
    } catch (submissionError) {
      setError(submissionError instanceof Error ? submissionError.message : 'Unable to start M-Pesa recharge.')
    } finally {
      setSubmitting(false)
    }
  }

  const resend = async () => {
    if (resendCooldown > 0 || rechargeId === null || paymentStatus !== 'pending') return
    setError('')
    try {
      await onResend(rechargeId)
      setResendCooldown(30)
    } catch (resendError) {
      setError(resendError instanceof Error ? resendError.message : 'Unable to resend prompt.')
    }
  }

  const cancel = () => {
    setStage('form')
    setRechargeId(null)
    setPaymentStatus('pending')
    onClose()
  }

  return (
    <div className="wallet-sheet-backdrop" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget) cancel()
    }}>
      <section className="wallet-sheet" role="dialog" aria-modal="true" aria-labelledby="wallet-recharge-title">
        <div className="wallet-sheet-grip" aria-hidden="true" />
        {stage === 'form' ? (
          <>
            <div className="wallet-sheet-header">
              <div>
                <h2 id="wallet-recharge-title">Recharge Wallet</h2>
                <p>Add funds to your prepaid wallet for fast checkout</p>
              </div>
              <button type="button" className="wallet-sheet-close" aria-label="Close recharge wallet" onClick={cancel}>
                <X size={20} />
              </button>
            </div>

            {error && <p className="wallet-sheet-error" role="alert">{error}</p>}

            <label className="wallet-amount-label" htmlFor="wallet-recharge-amount">Amount</label>
            <div className="wallet-amount-input">
              <span>KSh</span>
              <input
                id="wallet-recharge-amount"
                type="number"
                min="1"
                inputMode="numeric"
                value={amount}
                onChange={(event) => setAmount(Math.max(0, Number(event.target.value || 0)))}
              />
            </div>
            <div className="wallet-quick-amounts" aria-label="Quick recharge amounts">
              {[500, 1000, 2500, 5000].map((quickAmount) => (
                <button type="button" key={quickAmount} onClick={() => setAmount((current) => current + quickAmount)}>
                  + KSh {quickAmount.toLocaleString()}
                </button>
              ))}
            </div>

            <p className="wallet-method-label">Payment method</p>
            <div className="wallet-mpesa-method" aria-label="M-Pesa Express selected">
              <span className="wallet-mpesa-icon"><Smartphone size={20} /></span>
              <div>
                <strong>M-Pesa Express</strong>
                <small>{formatPhone(phone)}</small>
              </div>
              <span className="wallet-method-lock"><LockKeyhole size={15} /> Selected</span>
            </div>

            <button type="button" className="wallet-recharge-submit" disabled={!isValidAmount || submitting} onClick={() => void submit()}>
              {submitting ? 'Starting M-Pesa…' : `Recharge ${formatAmount(amount)}`}
            </button>
            <p className="wallet-secure-caption"><LockKeyhole size={13} /> Secure checkout powered by M-Pesa</p>
          </>
        ) : (
          <>
            {error && <p className="wallet-sheet-error" role="alert">{error}</p>}
            <MpesaPromptAnimation
              amount={amount}
              phone={phone}
              status={paymentStatus}
              resendCooldown={resendCooldown}
              onResend={() => void resend()}
              onCancel={cancel}
              formatPhone={formatPhone}
              formatAmount={formatAmount}
            />
          </>
        )}
      </section>
    </div>
  )
}
