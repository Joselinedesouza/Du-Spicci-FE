import { useState } from 'react'
import type { Category, ErrorHandler } from '../types'
import { formatMoney } from '../utils'
import Icon from '../components/Icon'
import Dialog from '../components/Dialog'
import CategoryForm from '../components/CategoryForm'
import DeleteCategoryForm from '../components/DeleteCategoryForm'

interface Props {
  categories: Category[]
  onSaved: (message: string) => void
  onError: ErrorHandler
}

type CategoryDialog = { type: 'create' } | { type: 'edit' | 'delete'; category: Category } | null

export default function CategoriesPage({ categories, onSaved, onError }: Props) {
  const [dialog, setDialog] = useState<CategoryDialog>(null)

  return (
    <div className="page-sections categories-page">
      <section className="card padded-card">
        <div className="section-heading">
          <div>
            <h2>Le tue categorie</h2>
            <p className="muted">
              Scegli i nomi, i colori e i limiti che hanno senso per te. Anche la categoria di
              esempio si può modificare o eliminare.
            </p>
          </div>
          <button
            type="button"
            className="button primary"
            onClick={() => setDialog({ type: 'create' })}
          >
            <Icon name="plus" size={18} /> Aggiungi categoria
          </button>
        </div>
        {categories.length === 0 ? (
          <div className="categories-empty">
            <Icon name="tag" size={32} />
            <h3>Il tuo spazio, le tue categorie.</h3>
            <p className="muted">Aggiungi la prima categoria per iniziare a inserire le spese.</p>
          </div>
        ) : (
          <ul className="category-settings-list">
            {categories.map((category) => (
              <li key={category.id}>
                <span
                  className="category-color-dot"
                  style={{ backgroundColor: category.color }}
                  aria-hidden="true"
                />
                <div className="category-settings-name">
                  <strong>{category.name}</strong>
                  <span className="muted">
                    Limite abituale: {formatMoney(category.defaultLimitCents)} / mese
                  </span>
                </div>
                <div className="category-settings-actions">
                  <button
                    type="button"
                    className="button secondary"
                    aria-label={`Modifica ${category.name}`}
                    onClick={() => setDialog({ type: 'edit', category })}
                  >
                    Modifica
                  </button>
                  <button
                    type="button"
                    className="text-button"
                    aria-label={`Elimina ${category.name}`}
                    onClick={() => setDialog({ type: 'delete', category })}
                  >
                    Elimina
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
      {dialog?.type === 'create' && (
        <Dialog title="Nuova categoria" onClose={() => setDialog(null)}>
          <CategoryForm onSaved={onSaved} onCancel={() => setDialog(null)} onError={onError} />
        </Dialog>
      )}
      {dialog?.type === 'edit' && (
        <Dialog title="Modifica categoria" onClose={() => setDialog(null)}>
          <CategoryForm
            category={dialog.category}
            onSaved={onSaved}
            onCancel={() => setDialog(null)}
            onError={onError}
          />
        </Dialog>
      )}
      {dialog?.type === 'delete' && (
        <Dialog title="Elimina categoria" onClose={() => setDialog(null)}>
          <DeleteCategoryForm
            category={dialog.category}
            categories={categories}
            onSaved={onSaved}
            onCancel={() => setDialog(null)}
            onError={onError}
          />
        </Dialog>
      )}
    </div>
  )
}
