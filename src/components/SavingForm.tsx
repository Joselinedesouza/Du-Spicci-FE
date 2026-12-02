import { useState } from 'react'
import type { FormEvent } from 'react'
import { createSaving } from '../api'
import type { ErrorHandler, SavingType } from '../types'
import { defaultDate, formatMoney, lastDateOfMonth, parseAmount } from '../utils'

interface Props {
  month: string
  type: SavingType
  availableCents: number
  balanceCents: number
  onSaved: (message: string) => void
  onCancel: () => void
  onError: ErrorHandler
}

export default function SavingForm({
  month,
  type,
  availableCents,
  balanceCents,
  onSaved,
  onCancel,
  onError,
}: Props) {
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(defaultDate(month))
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const isDeposit = type === 'DEPOSIT'
  const maximum = isDeposit ? Math.max(0, availableCents) : balanceCents

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return
    setError('')
    setSaving(true)

    try {
      const cents = parseAmount(amount)
      if (cents === 0) throw new Error('Inserisci un importo maggiore di zero.')
      if (cents > maximum)
        throw new Error(
          `Puoi ${isDeposit ? 'accantonare' : 'riprendere'} al massimo ${formatMoney(maximum)}.`,
        )

      await createSaving({ type, amountCents: cents, date, note: note.trim() })
      onSaved(
        isDeposit
          ? 'Un piccolo passo in più nel tuo salvadanaio.'
          : 'Importo riportato nel disponibile del mese.',
      )
    } catch (error) {
      setError(onError(error))
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="form-stack" onSubmit={handleSubmit}>
      <p className="muted">
        {isDeposit ? 'Disponibile da mettere da parte' : 'Puoi riprendere dal salvadanaio'}:{' '}
        <strong>{formatMoney(maximum)}</strong>.
      </p>
      <label className="field">
        Importo (€)
        <input
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
          inputMode="decimal"
          placeholder="0,00"
          required
          autoFocus
          maxLength={16}
        />
      </label>
      <label className="field">
        Data
        <input
          type="date"
          value={date}
          onChange={(event) => setDate(event.target.value)}
          min={`${month}-01`}
          max={lastDateOfMonth(month)}
          required
        />
      </label>
      <label className="field">
        Un pensiero (facoltativo)
        <input
          value={note}
          onChange={(event) => setNote(event.target.value)}
          maxLength={100}
          placeholder="Per un viaggio, o semplicemente per me"
        />
      </label>
      <p className="muted small">
        {isDeposit
          ? 'Il versamento riduce il disponibile di questo mese, senza contarlo come spesa.'
          : 'Il prelievo aumenta il disponibile di questo mese.'}
      </p>
      {error && (
        <p className="error-message" role="alert">
          {error}
        </p>
      )}
      <div className="form-actions">
        <button type="button" className="button secondary" onClick={onCancel} disabled={saving}>
          Annulla
        </button>
        <button className="button primary" disabled={saving}>
          {saving ? 'Salvataggio…' : isDeposit ? 'Metti da parte' : 'Riprendi importo'}
        </button>
      </div>
    </form>
  )
}
