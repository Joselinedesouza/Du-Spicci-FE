import { useState } from 'react'
import type { FormEvent } from 'react'
import { saveBudget } from '../api'
import type { BudgetInput, Category, ErrorHandler, MonthlyBudget } from '../types'
import { amountForInput, formatMonth, parseAmount } from '../utils'

interface Props {
  budget: MonthlyBudget
  categories: Category[]
  onSaved: (message: string) => void
  onCancel: () => void
  onError: ErrorHandler
}

export default function BudgetForm({ budget, categories, onSaved, onCancel, onError }: Props) {
  const [amount, setAmount] = useState(amountForInput(budget.amountCents))
  const [limits, setLimits] = useState<Record<string, string>>(() => {
    const values: Record<string, string> = {}

    for (const category of categories) {
      values[category.id] = amountForInput(budget.limits[category.id] ?? category.defaultLimitCents)
    }

    return values
  })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [applyToFutureMonths, setApplyToFutureMonths] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return
    setError('')
    setSaving(true)

    try {
      const parsedLimits: Record<string, number> = {}

      for (const category of categories) {
        parsedLimits[category.id] = parseAmount(limits[category.id])
      }

      const input: BudgetInput = {
        amountCents: parseAmount(amount),
        limits: parsedLimits,
        applyToFutureMonths,
      }

      if (budget.version !== null) input.version = budget.version
      if (applyToFutureMonths) {
        input.defaultStartMonth = budget.defaultStartMonth ?? undefined
        input.defaultVersion = budget.defaultVersion ?? undefined
      }

      await saveBudget(budget.month, input)
      onSaved(
        applyToFutureMonths
          ? `Budget abituale salvato da ${formatMonth(budget.month)} in poi.`
          : `Budget di ${formatMonth(budget.month)} aggiornato.`,
      )
    } catch (error) {
      setError(onError(error))
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="form-stack">
      <p className="muted">Il tuo punto di partenza per {formatMonth(budget.month)}.</p>
      {budget.inherited && (
        <p className="success-message">
          Questo mese usa il tuo budget abituale. Puoi personalizzarlo senza cambiare gli altri
          mesi.
        </p>
      )}
      <label className="field">
        Budget del mese (€)
        <input
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
          inputMode="decimal"
          required
          autoFocus
          maxLength={16}
        />
      </label>
      <label className="choice-box">
        <input
          type="checkbox"
          checked={applyToFutureMonths}
          onChange={(event) => setApplyToFutureMonths(event.target.checked)}
        />
        <span>
          <strong>Usa anche come budget abituale</strong>
          <span>
            Da {formatMonth(budget.month)} in poi, per i mesi senza un budget personalizzato. I mesi
            precedenti restano invariati.
          </span>
        </span>
      </label>
      <div>
        <h3>Un riferimento per ogni categoria</h3>
        <p className="muted small">
          Questi limiti non prenotano denaro e non modificano il budget.
        </p>
      </div>
      <div className="limit-fields">
        {categories.map((category) => (
          <label className="field" key={category.id}>
            {category.name} (€)
            <input
              value={limits[category.id]}
              inputMode="decimal"
              required
              maxLength={16}
              onChange={(event) => setLimits({ ...limits, [category.id]: event.target.value })}
            />
          </label>
        ))}
      </div>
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
          {saving ? 'Salvataggio…' : 'Salva budget'}
        </button>
      </div>
    </form>
  )
}
