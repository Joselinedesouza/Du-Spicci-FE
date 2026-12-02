import { useState } from 'react'
import type { FormEvent } from 'react'
import { deleteCategory } from '../api'
import type { Category, ErrorHandler } from '../types'

interface Props {
  category: Category
  categories: Category[]
  onSaved: (message: string) => void
  onCancel: () => void
  onError: ErrorHandler
}

export default function DeleteCategoryForm({
  category,
  categories,
  onSaved,
  onCancel,
  onError,
}: Props) {
  const [replacementId, setReplacementId] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const alternatives = categories.filter((item) => item.id !== category.id)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return
    setSaving(true)
    setError('')
    try {
      await deleteCategory(category, replacementId)
      onSaved(
        replacementId
          ? 'Categoria eliminata. Spese, ricorrenze e limiti trasferiti.'
          : 'Categoria eliminata.',
      )
    } catch (error) {
      setError(onError(error))
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="form-stack category-form" onSubmit={handleSubmit}>
      <p>
        Vuoi eliminare <strong>{category.name}</strong>?
      </p>
      <p className="muted">
        Se contiene spese o ricorrenze, scegli un’altra categoria a cui trasferirle. Gli importi e
        le date restano uguali. I limiti dei budget vengono sommati nella categoria di destinazione.
      </p>
      {alternatives.length > 0 ? (
        <label className="field">
          Trasferisci a
          <select
            value={replacementId}
            onChange={(event) => setReplacementId(event.target.value)}
            disabled={saving}
          >
            <option value="">Nessun trasferimento: solo se non usata</option>
            {alternatives.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
      ) : (
        <p className="recurring-help">
          Per trasferire eventuali spese, crea prima un’altra categoria. Puoi eliminare l’ultima
          categoria se non è usata.
        </p>
      )}
      <p className="field-hint">
        Senza trasferimento, gli eventuali limiti di questa categoria vengono rimossi dai budget.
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
        <button className="button danger" disabled={saving}>
          {saving ? 'Eliminazione…' : 'Elimina categoria'}
        </button>
      </div>
    </form>
  )
}
