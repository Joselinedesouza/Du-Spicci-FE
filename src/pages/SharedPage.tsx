import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { cancelInvite, getConnections, inviteUser, respondToInvite, updateNickname } from '../api'
import type { Connection, ErrorHandler, SharedInbox, User } from '../types'
import SharedLedger from '../components/SharedLedger'

interface Props {
  user: User
  month: string
  onBudgetChanged: () => void
  onError: ErrorHandler
  onUserUpdated: (user: User) => void
  inbox: SharedInbox
  onNotificationsSeen: (throughId: number) => Promise<void>
}

export default function SharedPage({
  user,
  month,
  onBudgetChanged,
  onError,
  onUserUpdated,
  inbox,
  onNotificationsSeen,
}: Props) {
  const [profile, setProfile] = useState(user)
  const [nickname, setNickname] = useState(user.nickname)
  const [inviteNickname, setInviteNickname] = useState('')
  const [connections, setConnections] = useState<Connection[]>([])
  const [selected, setSelected] = useState('')
  const [refresh, setRefresh] = useState(0)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    let cancelled = false
    getConnections()
      .then((items) => {
        if (cancelled) return
        setConnections(items)
        if (inbox.unreadCount > 0) void onNotificationsSeen(inbox.latestId)
        setSelected((current) =>
          items.some((item) => item.id === current && item.status === 'ACCEPTED')
            ? current
            : (items.find((item) => item.status === 'ACCEPTED')?.id ?? ''),
        )
        setError('')
      })
      .catch((error) => {
        if (!cancelled) setError(onError(error))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [refresh, onError, inbox.latestId, onNotificationsSeen])

  async function action(operation: () => Promise<unknown>, message: string) {
    if (busy) return
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await operation()
      setNotice(message)
      setRefresh((value) => value + 1)
    } catch (error) {
      setError(onError(error))
    } finally {
      setBusy(false)
    }
  }

  function saveNickname(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void action(async () => {
      const result = await updateNickname(nickname.trim())
      setProfile(result)
      setNickname(result.nickname)
      onUserUpdated(result)
    }, 'Nickname aggiornato. Condividilo con chi vuoi invitare.')
  }

  function sendInvite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void action(async () => {
      await inviteUser(inviteNickname.trim())
      setInviteNickname('')
    }, 'Invito inviato. Il registro sarà disponibile quando verrà accettato.')
  }

  const accepted = connections.filter((item) => item.status === 'ACCEPTED')
  const pending = connections.filter((item) => item.status === 'PENDING')
  const connection = accepted.find((item) => item.id === selected)

  return (
    <div className="page-sections shared-page">
      <section className="card padded-card">
        <div className="section-heading">
          <div>
            <h2>
              Il tuo nickname: <span className="shared-nickname">@{profile.nickname}</span>
            </h2>
            <p className="muted">
              Condividilo per ricevere inviti. Gli altri vedono solo i movimenti del vostro registro
              condiviso.
            </p>
          </div>
          <button
            type="button"
            className="button secondary"
            onClick={() => {
              setLoading(true)
              setNotice('')
              setRefresh((value) => value + 1)
            }}
            disabled={loading || busy}
          >
            Aggiorna inviti
          </button>
        </div>
        <div className="shared-settings-grid">
          <form className="form-stack shared-form" onSubmit={saveNickname}>
            <label className="field">
              Il mio nickname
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
                disabled={busy}
              />
            </label>
            <span className="field-hint">
              Da 3 a 40 caratteri: lettere, numeri e _. Inizia con una lettera.
            </span>
            <button className="button secondary" disabled={busy}>
              Salva nickname
            </button>
          </form>
          <form className="form-stack shared-form" onSubmit={sendInvite}>
            <label className="field">
              Invita tramite nickname
              <input
                value={inviteNickname}
                onChange={(event) => setInviteNickname(event.target.value)}
                pattern="[a-zA-Z][a-zA-Z0-9_]{2,39}"
                minLength={3}
                maxLength={40}
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                required
                disabled={busy}
                placeholder="Nickname dell’altra persona, senza @"
              />
            </label>
            <span className="field-hint">
              La persona deve avere già un account DuSpicci e accettare l’invito nell’app.
            </span>
            <button className="button primary" disabled={busy}>
              Invia invito
            </button>
          </form>
        </div>
        {notice && (
          <p className="success-message" role="status">
            {notice}
          </p>
        )}
        {error && (
          <p className="error-message" role="alert">
            {error}
          </p>
        )}
        {loading && <p role="status">Caricamento dei collegamenti…</p>}
        {pending.length > 0 && (
          <>
            <h3>Inviti in attesa</h3>
            <ul className="shared-invite-list">
              {pending.map((item) => (
                <li key={item.id}>
                  <div>
                    <strong>@{item.otherNickname}</strong>
                    <p className="muted">
                      {item.incoming
                        ? 'Ti ha invitato a condividere le spese.'
                        : 'Invito inviato: in attesa di accettazione.'}
                    </p>
                  </div>
                  <div className="inline-actions">
                    {item.incoming ? (
                      <>
                        <button
                          type="button"
                          className="button primary"
                          disabled={busy}
                          onClick={() =>
                            void action(
                              () => respondToInvite(item, true),
                              'Invito accettato. Potete iniziare a condividere le spese.',
                            )
                          }
                        >
                          Accetta invito
                        </button>
                        <button
                          type="button"
                          className="button secondary"
                          disabled={busy}
                          onClick={() =>
                            void action(() => respondToInvite(item, false), 'Invito rifiutato.')
                          }
                        >
                          Rifiuta
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        className="button secondary"
                        disabled={busy}
                        onClick={() => void action(() => cancelInvite(item), 'Invito annullato.')}
                      >
                        Annulla invito
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
      {inbox.items.length > 0 && (
        <section
          className="card padded-card shared-notifications"
          aria-label="Notifiche delle spese condivise"
        >
          <h2>Ultimi aggiornamenti</h2>
          <ul>
            {inbox.items.slice(0, 10).map((item) => (
              <li key={item.id}>
                {accepted.some((connection) => connection.id === item.connectionId) ? (
                  <button
                    type="button"
                    className="text-button"
                    onClick={() => setSelected(item.connectionId)}
                  >
                    {item.message}
                  </button>
                ) : (
                  <span>{item.message}</span>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
      {accepted.length > 0 ? (
        <>
          <label className="field shared-contact-select">
            Con chi condividi le spese?
            <select value={selected} onChange={(event) => setSelected(event.target.value)}>
              {accepted.map((item) => (
                <option key={item.id} value={item.id}>
                  @{item.otherNickname} · {item.otherDisplayName}
                </option>
              ))}
            </select>
          </label>
          {connection && (
            <SharedLedger
              key={connection.id}
              userId={user.id}
              connection={connection}
              month={month}
              revision={inbox.latestId}
              onBudgetChanged={onBudgetChanged}
              onError={onError}
            />
          )}
        </>
      ) : (
        !loading && (
          <section className="card padded-card categories-empty">
            <h2>Iniziate con un invito.</h2>
            <p className="muted">
              Dopo l’accettazione potrete registrare spese, scegliere le quote e tenere il saldo tra
              voi.
            </p>
          </section>
        )
      )}
    </div>
  )
}
