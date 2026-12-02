import { useState } from 'react'
import type { FormEvent } from 'react'
import { saveSharedExpense } from '../api'
import type { Connection, ErrorHandler, SharedEntry, SharedExpenseInput } from '../types'
import { amountForInput, defaultDate, formatMoney, parseAmount } from '../utils'

interface Props {
  userId: string
  connection: Connection
  month: string
  entry?: SharedEntry
  onSaved: (message: string) => void
  onCancel: () => void
  onError: ErrorHandler
}

export default function SharedExpenseForm({
  userId,
  connection,
  month,
  entry,
  onSaved,
  onCancel,
  onError,
}: Props) {
  const [amount, setAmount] = useState(entry ? amountForInput(entry.amountCents) : '')
  const [mine, setMine] = useState(entry ? amountForInput(entry.myShareCents) : '')
  const [custom, setCustom] = useState(Boolean(entry))
  const [payer, setPayer] = useState(entry?.payerId ?? userId)
  const [date, setDate] = useState(entry?.date ?? defaultDate(month))
  const [note, setNote] = useState(entry?.note ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  let totalCents = 0
  let mineCents = 0
  try {
    totalCents = amount ? parseAmount(amount) : 0
    mineCents = custom ? (mine ? parseAmount(mine) : 0) : Math.floor(totalCents / 2)
  } catch {
    /* La validazione completa avviene al salvataggio. */
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    setBusy(true)
    setError('')
    try {
      const total = parseAmount(amount)
      const myShare = custom ? parseAmount(mine) : Math.floor(total / 2)
      if (total === 0 || myShare > total)
        throw new Error('Controlla totale e quote: la tua quota non può superare il totale.')
      if (!note.trim()) throw new Error('Inserisci una descrizione.')
      const input: SharedExpenseInput = {
        payerId: payer,
        amountCents: total,
        myShareCents: myShare,
        date,
        note: note.trim(),
      }
      if (entry) input.version = entry.version
      await saveSharedExpense(connection.id, input, entry?.id)
      onSaved('Spesa condivisa salvata. Saldo e budget aggiornati.')
    } catch (error) {
      setError(onError(error))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="form-stack shared-form" onSubmit={submit}>
      <label className="field">
        Descrizione
        <input
          value={note}
          onChange={(event) => setNote(event.target.value)}
          maxLength={100}
          required
          autoFocus
          disabled={busy}
        />
      </label>
      <label className="field">
        Totale spesa (€)
        <input
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
          inputMode="decimal"
          maxLength={16}
          required
          disabled={busy}
        />
      </label>
      <label className="field">
        Chi ha pagato?
        <select value={payer} onChange={(event) => setPayer(event.target.value)} disabled={busy}>
          <option value={userId}>Io</option>
          <option value={connection.otherUserId}>@{connection.otherNickname}</option>
        </select>
      </label>
      <label className="choice-field">
        <input
          type="checkbox"
          checked={custom}
          onChange={(event) => {
            setCustom(event.target.checked)
            setMine(amountForInput(Math.floor(totalCents / 2)))
          }}
          disabled={busy}
        />
        <span>
          Personalizza le quote
          <small>
            Se disattivato, dividiamo a metà. L’eventuale centesimo dispari va all’altra quota.
          </small>
        </span>
      </label>
      {custom && (
        <label className="field">
          La mia quota (€)
          <input
            value={mine}
            onChange={(event) => setMine(event.target.value)}
            inputMode="decimal"
            maxLength={16}
            required
            disabled={busy}
          />
        </label>
      )}
      <div className="shared-split-preview">
        <span>
          La mia quota <strong>{formatMoney(mineCents)}</strong>
        </span>
        <span>
          Quota di @{connection.otherNickname}{' '}
          <strong>{formatMoney(Math.max(0, totalCents - mineCents))}</strong>
        </span>
      </div>
      <label className="field">
        Data pagamento
        <input
          type="date"
          value={date}
          onChange={(event) => setDate(event.target.value)}
          min="1900-01-01"
          max="9999-12-31"
          required
          disabled={busy}
        />
      </label>
      <p className="recurring-help">
        Il totale esce dal budget di chi ha pagato, nella data indicata. L’altro utente vedrà il
        debito e aggiornerà il proprio budget quando registrerà il rimborso. Non inserire di nuovo
        questa spesa tra quelle personali.
      </p>
      {error && (
        <p className="error-message" role="alert">
          {error}
        </p>
      )}
      <div className="form-actions">
        <button type="button" className="button secondary" onClick={onCancel} disabled={busy}>
          Annulla
        </button>
        <button className="button primary" disabled={busy}>
          {busy ? 'Salvataggio…' : 'Salva spesa condivisa'}
        </button>
      </div>
    </form>
  )
}
