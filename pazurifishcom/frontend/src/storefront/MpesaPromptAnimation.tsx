import { useEffect, useState } from 'react'
import { Check, Loader2, Smartphone, X, Shield, Clock } from 'lucide-react'

type MpesaPromptAnimationProps = {
  amount: number
  phone: string
  status: 'pending' | 'processing' | 'completed' | 'awaiting_verification' | 'verified_and_credited' | 'failed' | 'cancelled'
  resendCooldown: number
  onResend: () => void
  onCancel: () => void
  formatPhone: (phone: string) => string
  formatAmount: (amount: number) => string
}

export default function MpesaPromptAnimation({
  amount,
  phone,
  status,
  resendCooldown,
  onResend,
  onCancel,
  formatPhone,
  formatAmount,
}: MpesaPromptAnimationProps) {
  const [activeStep, setActiveStep] = useState(1)

  useEffect(() => {
    if (status === 'completed' || status === 'verified_and_credited') setActiveStep(3)
    else if (status === 'awaiting_verification') setActiveStep(3)
    else if (status === 'processing') setActiveStep(2)
    else setActiveStep(1)
  }, [status])

  const completed = status === 'completed' || status === 'verified_and_credited'
  const awaitingVerification = status === 'awaiting_verification'
  const failed = status === 'failed' || status === 'cancelled'

  return (
    <div className="wallet-prompt" role="status" aria-live="polite">
      <div className={`wallet-prompt-rings${failed ? ' is-failed' : ''}${awaitingVerification ? ' is-awaiting' : ''}`} aria-hidden="true">
        <span />
        <span />
        <div className="wallet-prompt-phone">
          {completed ? <Check size={28} /> : awaitingVerification ? <Shield size={28} /> : <Smartphone size={28} />}
        </div>
      </div>

      <h3>
        {completed ? 'Payment confirmed' : awaitingVerification ? 'Payment received — awaiting verification' : failed ? 'M-Pesa prompt stopped' : 'Check your phone for M-Pesa PIN'}
      </h3>
      <p>
        {completed
          ? `Your wallet has been recharged with ${formatAmount(amount)}.`
          : awaitingVerification
            ? `Your payment of ${formatAmount(amount)} was received and is awaiting administrator verification. Your wallet balance will update once verified.`
            : failed
              ? 'No payment was completed. You can close this sheet and try again.'
              : `An STK Push prompt for ${formatAmount(amount)} was sent to ${formatPhone(phone)} (your login number).`}
      </p>

      <div className="wallet-prompt-progress" aria-label="Payment progress">
        {['Request sent', 'Awaiting PIN', awaitingVerification ? 'Awaiting verification' : 'Confirming payment'].map((label, index) => {
          const step = index + 1
          return (
            <div className={`wallet-prompt-step${step <= activeStep ? ' is-active' : ''}${step < activeStep ? ' is-complete' : ''}`} key={label}>
              <span>{step < activeStep ? <Check size={12} /> : step === activeStep && (status === 'pending' || status === 'processing') ? <Loader2 size={12} className="wallet-prompt-spinner" /> : awaitingVerification ? <Clock size={12} className="wallet-prompt-clock" /> : step}</span>
              <small>{label}</small>
            </div>
          )
        })}
      </div>

      {status === 'pending' || status === 'processing' ? (
        <div className="wallet-prompt-actions">
          <button type="button" className="wallet-prompt-secondary" disabled={resendCooldown > 0} onClick={onResend}>
            {resendCooldown > 0 ? `Resend prompt (${resendCooldown}s)` : 'Resend prompt'}
          </button>
          <button type="button" className="wallet-prompt-cancel" onClick={onCancel}>
            <X size={16} /> Cancel
          </button>
        </div>
      ) : (
        <button type="button" className="wallet-prompt-primary" onClick={onCancel}>Done</button>
      )}
    </div>
  )
}
