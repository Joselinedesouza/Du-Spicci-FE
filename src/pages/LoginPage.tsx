import { useState } from 'react'
import type { FormEvent } from 'react'
import { forgotPassword, login, register, resetPassword } from '../api'
import type { User } from '../types'
import { errorMessage } from '../utils'
import Brand from '../components/Brand'
import Icon from '../components/Icon'
import PasswordInput from '../components/PasswordInput'

interface Props {
  onLogin: (user: User) => void
  initialMessage: string
  resetToken: string
  onLeaveReset: (message?: string) => void
}

export default function LoginPage({ onLogin, initialMessage, resetToken, onLeaveReset }: Props) {
  const [mode, setMode] = useState<'login' | 'register' | 'forgot' | 'reset'>(
    resetToken ? 'reset' : 'login',
  )
  const isRegistration = mode === 'register'
  const isForgot = mode === 'forgot'
  const isReset = mode === 'reset'
  const isRecovery = isForgot || isReset
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [nickname, setNickname] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState(initialMessage)
  const [busy, setBusy] = useState(false)

  function changeMode(nextMode: typeof mode) {
    if (isReset) onLeaveReset()
    setMode(nextMode)
    setPassword('')
    setConfirmation('')
    setError('')
    setMessage('')
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    setError('')
    setMessage('')
    setBusy(true)

    try {
      if (isForgot) {
        const result = await forgotPassword(email.trim())
        setMessage(result.message)
        return
      }
      if (new TextEncoder().encode(password).length > 72) {
        throw new Error(
          'La password è troppo lunga: usa al massimo 72 byte, contando anche i caratteri speciali.',
        )
      }

      if (isRegistration || isReset) {
        if (password !== confirmation) throw new Error('Le due password non coincidono.')
      }

      if (isReset) {
        const result = await resetPassword(resetToken, password)
        onLeaveReset(result.message)
        setMode('login')
        setPassword('')
        setConfirmation('')
        setMessage(result.message)
      } else if (isRegistration) {
        if (!displayName.trim()) throw new Error('Inserisci il tuo nome.')

        await register(email.trim(), password, displayName.trim(), nickname.trim())
        setMode('login')
        setPassword('')
        setConfirmation('')
        setMessage('Account creato. Ora puoi accedere con la tua email e password.')
      } else {
        const user = await login(email.trim(), password)
        onLogin(user)
      }
    } catch (error) {
      setError(errorMessage(error))
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-story">
        <Brand />
        <div className="auth-story-content">
          <span className="eyebrow">IL TUO BUDGET, CON CALMA</span>
          <h1>
            Fai spazio
            <br />
            ai tuoi progetti.
          </h1>
          <p>
            Spese, piccoli risparmi e desideri.
            <br />
            Un passo alla volta, tutti al loro posto.
          </p>
          <div className="auth-illustration">
            <img src="/brand-pig.svg" alt="Il salvadanaio DU’ SPICCI" />
          </div>
          <div className="auth-note">
            <Icon name="shield" />
            <span>
              Nessun conto bancario collegato.
              <br />
              Solo tu e i tuoi numeri.
            </span>
          </div>
        </div>
        <span className="small">Fatto di piccoli passi ✳</span>
      </section>

      <section className="auth-form-panel" aria-labelledby="auth-title">
        <div className="auth-form-wrap">
          <span className="eyebrow">IL TUO SPAZIO PERSONALE</span>
          <h2 id="auth-title">
            {isForgot
              ? 'Ritroviamo il tuo spazio.'
              : isReset
                ? 'Scegli una nuova password.'
                : isRegistration
                  ? 'Cominciamo da un piccolo passo.'
                  : 'Bentornato, con calma.'}
          </h2>
          <p className="muted">
            {isForgot
              ? 'Inserisci la tua email: ti invieremo un link valido per 30 minuti.'
              : isReset
                ? 'Dopo il cambio potrai accedere con la nuova password.'
                : isRegistration
                  ? 'Crea il tuo account e dai un posto ai tuoi numeri.'
                  : 'Ritrova il tuo budget, le tue abitudini e i tuoi progetti.'}
          </p>
          {!isRecovery && (
            <div className="auth-tabs" aria-label="Scegli come accedere">
              <button
                type="button"
                className={!isRegistration ? 'active' : ''}
                onClick={() => changeMode('login')}
                disabled={busy}
                aria-pressed={!isRegistration}
              >
                Accedi
              </button>
              <button
                type="button"
                className={isRegistration ? 'active' : ''}
                onClick={() => changeMode('register')}
                disabled={busy}
                aria-pressed={isRegistration}
              >
                Crea account
              </button>
            </div>
          )}

          <form className="form-stack" onSubmit={handleSubmit}>
            {isRegistration && (
              <label className="field">
                Come ti chiami?
                <input
                  value={displayName}
                  onChange={(event) => setDisplayName(event.target.value)}
                  autoComplete="name"
                  maxLength={80}
                  required
                />
              </label>
            )}
            {isRegistration && (
              <label className="field">
                Nickname
                <input
                  value={nickname}
                  onChange={(event) => setNickname(event.target.value)}
                  pattern="[a-zA-Z][a-zA-Z0-9_]{2,39}"
                  minLength={3}
                  maxLength={40}
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  required
                  placeholder="Per esempio: joseline_99"
                />
                <span className="field-hint">
                  Da 3 a 40 caratteri: lettere, numeri e _. Inizia con una lettera. Serve agli altri
                  utenti per invitarti.
                </span>
              </label>
            )}
            {!isReset && (
              <label className="field">
                Email
                <input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  autoComplete="username"
                  maxLength={254}
                  required
                  placeholder="nome@esempio.it"
                />
              </label>
            )}
            {!isForgot && (
              <PasswordInput
                key={`password-${mode}`}
                label={isReset ? 'Nuova password' : 'Password'}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete={isRegistration || isReset ? 'new-password' : 'current-password'}
                minLength={isRegistration || isReset ? 12 : undefined}
                maxLength={72}
                required
                disabled={busy}
                hint={
                  isRegistration || isReset
                    ? 'Almeno 12 caratteri. Scegli una password personale.'
                    : undefined
                }
              />
            )}
            {(isRegistration || isReset) && (
              <PasswordInput
                key={`confirmation-${mode}`}
                label="Ripeti la password"
                value={confirmation}
                onChange={(event) => setConfirmation(event.target.value)}
                autoComplete="new-password"
                maxLength={72}
                required
                disabled={busy}
              />
            )}
            {mode === 'login' && (
              <button
                type="button"
                className="text-button forgot-password"
                disabled={busy}
                onClick={() => changeMode('forgot')}
              >
                Hai dimenticato la password?
              </button>
            )}
            {error && (
              <p className="error-message" role="alert">
                {error}
              </p>
            )}
            {message && (
              <p className="success-message" role="status">
                {message}
              </p>
            )}
            <button className="button primary full-width" disabled={busy}>
              {busy
                ? 'Un momento…'
                : isForgot
                  ? 'Invia link di recupero'
                  : isReset
                    ? 'Salva nuova password'
                    : isRegistration
                      ? 'Crea il tuo spazio'
                      : 'Entra nel tuo spazio'}
            </button>
          </form>
          {isRecovery && (
            <button
              type="button"
              className="text-button recovery-back"
              disabled={busy}
              onClick={() => changeMode('login')}
            >
              Torna all’accesso
            </button>
          )}
          <p className="auth-footnote">
            Il tuo budget viene salvato nel tuo account.
            <br />
            Puoi uscire in qualsiasi momento.
          </p>
        </div>
      </section>
    </main>
  )
}
