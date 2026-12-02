import { useState } from 'react'
import type { FormEvent } from 'react'
import { createSettlement } from '../api'
import type { Connection, ErrorHandler } from '../types'
import { amountForInput, defaultDate, formatMoney, parseAmount } from '../utils'

interface Props {
  connection: Connection
  debtCents: number
  month: string
  onSaved: (message: string) => void
  onCancel: () => void
  onError: ErrorHandler
}

export default function SettlementForm({
  connection,
  debtCents,
  month,
  onSaved,
  onCancel,
  onError,
}: Props) {
  const [amount, setAmount] = useState(amountForInput(debtCents))
  const [date, setDate] = useState(defaultDate(month))
  const [note, setNote] = useState('Rimborso spese condivise')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    setBusy(true)
    setError('')
    try {
      const cents = parseAmount(amount)
      if (cents === 0 || cents > debtCents)
        throw new Error('Inserisci un importo maggiore di zero che non superi il debito.')
      await createSettlement(connection.id, cents, date, note.trim())
      onSaved('Rimborso registrato. Saldo e budget aggiornati per entrambi.')
    } catch (error) {
      setError(onError(error))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="form-stack shared-form" onSubmit={submit}>
      <p>
        Devi ancora <strong>{formatMoney(debtCents)}</strong> a @{connection.otherNickname}.
      </p>
      <p className="recurring-help">
        Registra un rimborso già effettuato, anche parziale. L’app tiene il conto e non trasferisce
        denaro.
      </p>
      <label className="field">
        Importo rimborsato (€)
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
        Data rimborso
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
      <label className="field">
        Descrizione
        <input
          value={note}
          onChange={(event) => setNote(event.target.value)}
          maxLength={100}
          required
          disabled={busy}
        />
      </label>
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
          {busy ? 'Salvataggio…' : 'Registra rimborso'}
        </button>
      </div>
    </form>
  )
}
