import { useEffect, useState } from 'react'
import { getRecurringExpenses, updateRecurringExpense } from '../api'
import type { Category, ErrorHandler, RecurringExpense } from '../types'
import { formatMoney, formatMonth } from '../utils'
import RecurringRuleForm from './RecurringRuleForm'

interface Props {
  month: string
  categories: Category[]
  onSaved: (message: string) => void
  onError: ErrorHandler
}

export default function RecurringManager({ month, categories, onSaved, onError }: Props) {
  const [rules, setRules] = useState<RecurringExpense[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<RecurringExpense | null>(null)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError('')

    getRecurringExpenses(month)
      .then((rules) => {
        if (!cancelled) setRules(rules)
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
  }, [month, onError, retry])

  async function toggleRule(rule: RecurringExpense) {
    if (saving) return
    setSaving(true)
    setError('')

    try {
      await updateRecurringExpense(rule.id, {
        effectiveMonth: month,
        categoryId: rule.categoryId,
        amountCents: rule.amountCents,
        note: rule.note,
        dayOfMonth: rule.dayOfMonth,
        active: !rule.active,
        version: rule.version,
      })
      onSaved(
        `Ricorrenza ${rule.active ? 'interrotta' : 'riattivata'} da ${formatMonth(month)} in poi.`,
      )
    } catch (error) {
      setError(onError(error))
    } finally {
      setSaving(false)
    }
  }

  if (showForm) {
    return (
      <RecurringRuleForm
        month={month}
        categories={categories}
        rule={editing ?? undefined}
        onSaved={onSaved}
        onError={onError}
        onBack={() => setShowForm(false)}
      />
    )
  }

  return (
    <div className="form-stack">
      <p className="recurring-help">
        Le impostazioni qui valgono da <strong>{formatMonth(month)}</strong> in poi. Una correzione
        fatta dalla normale lista delle spese riguarda invece solo quel mese.
      </p>
      {loading && <p role="status">Caricamento delle ricorrenze…</p>}
      {error && (
        <div className="error-message" role="alert">
          {error}{' '}
          <button className="text-button" type="button" onClick={() => setRetry(retry + 1)}>
            Ricarica
          </button>
        </div>
      )}
      {!loading && rules.length === 0 && (
        <div className="empty-state">
          Affitto, abbonamenti, palestra…
          <br />
          Aggiungili una volta e ritrovali ogni mese.
        </div>
      )}
      <ul className="recurring-list">
        {rules.map((rule) => (
          <li key={rule.id} className="recurring-item">
            <div className="recurring-item-heading">
              <strong>{rule.note}</strong>
              <strong>{formatMoney(rule.amountCents)}</strong>
            </div>
            <p>
              {categories.find((category) => category.id === rule.categoryId)?.name} · Giorno{' '}
              {rule.dayOfMonth}
            </p>
            <span className="recurring-badge">{rule.active ? 'Attiva' : 'Interrotta'}</span>
            <div className="inline-actions">
              <button
                type="button"
                className="button secondary"
                disabled={saving}
                onClick={() => {
                  setEditing(rule)
                  setShowForm(true)
                }}
              >
                Modifica ricorrenza
              </button>
              <button
                type="button"
                className="text-button"
                disabled={saving}
                onClick={() => toggleRule(rule)}
              >
                {rule.active ? 'Interrompi da questo mese' : 'Riattiva da questo mese'}
              </button>
            </div>
          </li>
        ))}
      </ul>
      <button
        className="button primary"
        type="button"
        disabled={loading || saving || categories.length === 0}
        onClick={() => {
          setEditing(null)
          setShowForm(true)
        }}
      >
        Aggiungi spesa ricorrente
      </button>
      {categories.length === 0 && (
        <p className="recurring-help">Prima aggiungi una categoria nella sezione Categorie.</p>
      )}
    </div>
  )
}
