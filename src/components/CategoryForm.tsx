import { useState } from 'react'
import type { FormEvent } from 'react'
import { createCategory, updateCategory } from '../api'
import type { Category, CategoryInput, ErrorHandler } from '../types'
import { amountForInput, parseAmount } from '../utils'

interface Props {
  category?: Category
  onSaved: (message: string) => void
  onCancel: () => void
  onError: ErrorHandler
}

export default function CategoryForm({ category, onSaved, onCancel, onError }: Props) {
  const [name, setName] = useState(category?.name ?? '')
  const [limit, setLimit] = useState(category ? amountForInput(category.defaultLimitCents) : '0')
  const [color, setColor] = useState(category?.color ?? '#759186')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return
    setError('')
    setSaving(true)
    try {
      if (!name.trim()) throw new Error('Inserisci un nome per la categoria.')
      const input: CategoryInput = {
        name: name.trim(),
        defaultLimitCents: parseAmount(limit),
        color,
      }
      if (category) {
        input.version = category.version
        await updateCategory(category.id, input)
      } else {
        await createCategory(input)
      }
      onSaved(
        category ? 'Categoria aggiornata.' : 'Categoria aggiunta. Puoi già usarla nelle tue spese.',
      )
    } catch (error) {
      setError(onError(error))
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="form-stack category-form" onSubmit={handleSubmit}>
      <label className="field">
        Nome categoria
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={80}
          required
          autoFocus
          disabled={saving}
          placeholder="Per esempio: Casa"
        />
      </label>
      <label className="field">
        Limite abituale mensile (€)
        <input
          value={limit}
          onChange={(event) => setLimit(event.target.value)}
          inputMode="decimal"
          maxLength={16}
          required
          disabled={saving}
        />
        <span className="field-hint">
          È il valore di partenza. I limiti già personalizzati nel budget restano invariati.
        </span>
      </label>
      <label className="field">
        Colore
        <input
          className="category-color-input"
          type="color"
          value={color}
          onChange={(event) => setColor(event.target.value)}
          disabled={saving}
        />
      </label>
      <div className="category-preview" aria-label="Anteprima categoria">
        <span
          className="category-color-dot"
          style={{ backgroundColor: color }}
          aria-hidden="true"
        />
        <strong>{name.trim() || 'La tua categoria'}</strong>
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
          {saving ? 'Salvataggio…' : 'Salva categoria'}
        </button>
      </div>
    </form>
  )
}
