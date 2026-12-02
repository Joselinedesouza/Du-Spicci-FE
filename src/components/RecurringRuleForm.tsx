import { useState } from 'react'
import type { FormEvent } from 'react'
import { createRecurringExpense, updateRecurringExpense } from '../api'
import type { Category, ErrorHandler, RecurringExpense, RecurringInput } from '../types'
import { amountForInput, formatMonth, parseAmount } from '../utils'

interface Props {
  month: string
  categories: Category[]
  rule?: RecurringExpense
  onSaved: (message: string) => void
  onBack: () => void
  onError: ErrorHandler
}

export default function RecurringRuleForm({
  month,
  categories,
  rule,
  onSaved,
  onBack,
  onError,
}: Props) {
  const [amount, setAmount] = useState(rule ? amountForInput(rule.amountCents) : '')
  const [note, setNote] = useState(rule?.note ?? '')
  const [categoryId, setCategoryId] = useState(rule?.categoryId ?? categories[0]?.id ?? '')
  const [day, setDay] = useState(rule?.dayOfMonth ?? 1)
  const [active, setActive] = useState(rule?.active ?? true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return
    setSaving(true)
    setError('')

    try {
      const cents = parseAmount(amount)
      if (cents === 0) throw new Error('Inserisci un importo maggiore di zero.')
      if (!note.trim()) throw new Error('Inserisci una descrizione.')

      const input: RecurringInput = {
        effectiveMonth: month,
        categoryId,
        amountCents: cents,
        note: note.trim(),
        dayOfMonth: day,
        active,
      }

      if (rule) {
        input.version = rule.version
        await updateRecurringExpense(rule.id, input)
      } else {
        await createRecurringExpense(input)
      }

      onSaved(`Ricorrenza salvata da ${formatMonth(month)} in poi.`)
    } catch (error) {
      setError(onError(error))
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="form-stack" onSubmit={handleSubmit}>
      <p className="recurring-help">
        {rule ? 'Le modifiche valgono' : 'La spesa si ripete'} da{' '}
        <strong>{formatMonth(month)}</strong> in poi. I mesi precedenti e le eccezioni
        personalizzate restano invariati.
      </p>
      {!rule && (
        <p className="muted small">
          Hai già inserito questa spesa? Torna alla lista, apri “Modifica” e seleziona “Ripeti
          questa spesa ogni mese” per evitare di inserirla due volte.
        </p>
      )}
      <label className="field">
        Descrizione
        <input
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder="Per esempio: affitto"
          required
          maxLength={100}
          autoFocus
        />
      </label>
      <label className="field">
        Importo mensile (€)
        <input
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
          inputMode="decimal"
          placeholder="0,00"
          maxLength={16}
          required
        />
      </label>
      <div className="field-row">
        <label className="field">
          Categoria
          <select value={categoryId} onChange={(event) => setCategoryId(event.target.value)}>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          Giorno del mese
          <input
            type="number"
            min={1}
            max={31}
            step={1}
            value={day}
            onChange={(event) => setDay(Number(event.target.value))}
            required
          />
        </label>
      </div>
      <p className="muted small">
        Se il giorno non esiste, viene usato l’ultimo giorno del mese: per esempio, il 31 diventa il
        28 o 29 a febbraio.
      </p>
      <label className="choice-box">
        <input
          type="checkbox"
          checked={active}
          onChange={(event) => setActive(event.target.checked)}
        />
        <span>
          <strong>Ricorrenza attiva</strong>
          <span>Disattivala per interrompere la spesa dal mese selezionato.</span>
        </span>
      </label>
      {error && (
        <p className="error-message" role="alert">
          {error}
        </p>
      )}
      <div className="form-actions">
        <button type="button" className="button secondary" onClick={onBack} disabled={saving}>
          Indietro
        </button>
        <button className="button primary" disabled={saving}>
          {saving ? 'Salvataggio…' : 'Salva ricorrenza'}
        </button>
      </div>
    </form>
  )
}
