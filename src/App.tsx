import { useCallback, useEffect, useState } from 'react'
import { getCurrentUser } from './api'
import type { User } from './types'
import { errorMessage } from './utils'
import Brand from './components/Brand'
import LoginPage from './pages/LoginPage'
import BudgetApp from './pages/BudgetApp'

function readResetToken() {
  return new URLSearchParams(window.location.hash.slice(1)).get('reset-password') ?? ''
}

export default function App() {
  const [resetToken, setResetToken] = useState(readResetToken)
  const [user, setUser] = useState<User | null>(null)
  const [checkingSession, setCheckingSession] = useState(true)
  const [connectionError, setConnectionError] = useState('')
  const [loginMessage, setLoginMessage] = useState('')
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    const handleHashChange = () => setResetToken(readResetToken())
    window.addEventListener('hashchange', handleHashChange)
    return () => window.removeEventListener('hashchange', handleHashChange)
  }, [])

  useEffect(() => {
    let cancelled = false
    setCheckingSession(true)
    setConnectionError('')

    getCurrentUser()
      .then((user) => {
        if (!cancelled) setUser(user)
      })
      .catch((error) => {
        if (!cancelled) setConnectionError(errorMessage(error))
      })
      .finally(() => {
        if (!cancelled) setCheckingSession(false)
      })

    return () => {
      cancelled = true
    }
  }, [retry])

  const handleSessionExpired = useCallback(() => {
    setUser(null)
    setLoginMessage('La sessione è scaduta. Accedi di nuovo per ritrovare il tuo budget.')
  }, [])

  if (checkingSession || connectionError) {
    return (
      <main className="connection-screen">
        <Brand />
        {checkingSession ? (
          <p role="status">Un momento, apriamo il tuo spazio…</p>
        ) : (
          <>
            <h1>Ritroviamo il collegamento.</h1>
            <p className="error-message" role="alert">
              {connectionError}
            </p>
            <button type="button" className="button primary" onClick={() => setRetry(retry + 1)}>
              Riprova
            </button>
          </>
        )}
      </main>
    )
  }

  if (!user || resetToken) {
    return (
      <LoginPage
        key={resetToken || 'login'}
        onLogin={setUser}
        initialMessage={loginMessage}
        resetToken={resetToken}
        onLeaveReset={(message = '') => {
          setUser(null)
          setResetToken('')
          setLoginMessage(message)
          window.history.replaceState(null, '', window.location.pathname + window.location.search)
        }}
      />
    )
  }

  return (
    <BudgetApp
      key={user.id}
      user={user}
      onUserUpdated={setUser}
      onSessionExpired={handleSessionExpired}
      onLogout={() => {
        setUser(null)
        setLoginMessage('Hai effettuato l’uscita. A presto!')
      }}
    />
  )
}
