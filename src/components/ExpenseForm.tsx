import { useState } from 'react'
import type { FormEvent } from 'react'
import { createExpense, deleteExpense, updateExpense } from '../api'
import type { Category, ErrorHandler, Expense, ExpenseInput } from '../types'
import { amountForInput, defaultDate, formatMonth, lastDateOfMonth, parseAmount } from '../utils'

interface Props {
  month: string
  categories: Category[]
  expense?: Expense
  onSaved: (message: string) => void
  onCancel: () => void
  onError: ErrorHandler
}

export default function ExpenseForm({
  month,
  categories,
  expense,
  onSaved,
  onCancel,
  onError,
}: Props) {
  const [amount, setAmount] = useState(expense ? amountForInput(expense.amountCents) : '')
  const [categoryId, setCategoryId] = useState(expense?.categoryId ?? categories[0]?.id ?? '')
  const [date, setDate] = useState(expense?.date ?? defaultDate(month))
  const [note, setNote] = useState(expense?.note ?? '')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [recurring, setRecurring] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return
    setSaving(true)
    setError('')

    try {
      const cents = parseAmount(amount)
      if (cents === 0) throw new Error('L’importo della spesa deve essere maggiore di zero.')
      if (!note.trim()) throw new Error('Aggiungi una descrizione della spesa.')

      const input: ExpenseInput = {
        amountCents: cents,
        categoryId,
        date,
        note: note.trim(),
        recurring,
      }

      if (expense) {
        input.version = expense.version
        await updateExpense(expense.id, input)
      } else {
        await createExpense(input)
      }

      if (recurring) {
        onSaved('Spesa salvata: verrà riportata automaticamente anche nei mesi successivi.')
      } else {
        onSaved(expense ? 'Spesa aggiornata.' : 'Spesa aggiunta. I tuoi numeri sono aggiornati.')
      }
    } catch (error) {
      setError(onError(error))
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    if (!expense || saving) return
    setSaving(true)
    setError('')

    try {
      await deleteExpense(expense)
      onSaved('Spesa eliminata. L’importo è tornato nel disponibile.')
    } catch (error) {
      setError(onError(error))
    } finally {
      setSaving(false)
    }
  }

  if (confirmDelete) {
    return (
      <div className="form-stack">
        <p>
          Vuoi eliminare la spesa <strong>{expense?.note}</strong>?
        </p>
        <p className="muted">L’importo tornerà nel disponibile del mese.</p>
        {expense?.recurringExpenseId && (
          <p className="recurring-help">
            Elimini soltanto questa mensilità. Le successive restano ricorrenti e questa non verrà
            reinserita automaticamente.
          </p>
        )}
        {error && (
          <p className="error-message" role="alert">
            {error}
          </p>
        )}
        <div className="form-actions">
          <button
            type="button"
            className="button secondary"
            onClick={() => setConfirmDelete(false)}
            disabled={saving}
          >
            Torna indietro
          </button>
          <button type="button" className="button danger" onClick={handleDelete} disabled={saving}>
            {saving ? 'Eliminazione…' : 'Elimina spesa'}
          </button>
        </div>
      </div>
    )
  }

  return (
    <form className="form-stack" onSubmit={handleSubmit}>
      <p className="muted">Un piccolo acquisto, una visione più chiara.</p>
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
        Descrizione
        <input
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder="Per esempio: spesa per la settimana"
          required
          maxLength={100}
        />
      </label>
      <div className="field-row">
        <label className="field">
          Categoria
          <select
            value={categoryId}
            onChange={(event) => setCategoryId(event.target.value)}
            required
          >
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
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
      </div>
      {expense?.recurringExpenseId ? (
        <p className="recurring-help">
          Questa è una spesa ricorrente. Le modifiche qui valgono solo per {formatMonth(month)}. Per
          cambiare tutti i mesi successivi, apri “Gestisci ricorrenze” nelle tue spese.
        </p>
      ) : (
        <label className="choice-box">
          <input
            type="checkbox"
            checked={recurring}
            onChange={(event) => setRecurring(event.target.checked)}
          />
          <span>
            <strong>Ripeti questa spesa ogni mese</strong>
            <span>
              Stesso importo, categoria e giorno. La spesa di questo mese non verrà duplicata.
            </span>
          </span>
        </label>
      )}
      {error && (
        <p className="error-message" role="alert">
          {error}
        </p>
      )}
      <div className="form-actions">
        {expense && (
          <button
            type="button"
            className="text-button delete-link"
            onClick={() => setConfirmDelete(true)}
            disabled={saving}
          >
            Elimina
          </button>
        )}
        <button type="button" className="button secondary" onClick={onCancel} disabled={saving}>
          Annulla
        </button>
        <button className="button primary" disabled={saving}>
          {saving ? 'Salvataggio…' : expense ? 'Salva modifiche' : 'Aggiungi spesa'}
        </button>
      </div>
    </form>
  )
}
