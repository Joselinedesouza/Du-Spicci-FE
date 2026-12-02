import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { getExpenses } from '../api'
import type { Category, ErrorHandler, Expense, PageResult, Summary } from '../types'
import CategoryCards from '../components/CategoryCards'
import PageNavigation from '../components/PageNavigation'
import Transactions from '../components/Transactions'
import Icon from '../components/Icon'

interface Props {
  month: string
  categories: Category[]
  summary: Summary
  refreshKey: number
  initialCategory: string
  onAdd: () => void
  onEdit: (expense: Expense) => void
  onEditCategory: (category: Category) => void
  onManageRecurring: () => void
  onError: ErrorHandler
}

export default function ExpensesPage({
  month,
  categories,
  summary,
  refreshKey,
  initialCategory,
  onAdd,
  onEdit,
  onEditCategory,
  onManageRecurring,
  onError,
}: Props) {
  const [categoryId, setCategoryId] = useState(initialCategory)
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const [data, setData] = useState<PageResult<Expense> | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError('')
    setData(null)

    getExpenses(month, page, search, categoryId)
      .then((result) => {
        if (cancelled) return

        // Dopo l'eliminazione dell'ultima spesa torniamo alla pagina precedente.
        if (result.items.length === 0 && page > 0) {
          setPage(page - 1)
        } else {
          setData(result)
        }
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
  }, [month, page, search, categoryId, refreshKey, retry, onError])

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPage(0)
    setSearch(searchInput)
  }

  function changeCategory(id: string) {
    setPage(0)
    setCategoryId(id)
  }

  return (
    <div className="page-sections">
      {(summary.sharedPaidCents > 0 || summary.sharedReceivedCents > 0) && (
        <p className="recurring-help">
          Il budget include anche i pagamenti e i rimborsi del registro “Spese condivise”. Qui trovi
          soltanto le spese personali.
        </p>
      )}
      <section className="recurring-banner">
        <div>
          <h2>Le spese che ritornano</h2>
          <p>Affitto, palestra, abbonamenti: inseriscili una volta e ritrovali ogni mese.</p>
        </div>
        <button type="button" className="button secondary" onClick={onManageRecurring}>
          Gestisci ricorrenze
        </button>
      </section>
      <section>
        <div className="section-heading">
          <h2>Le tue categorie</h2>
          <button type="button" className="button primary" onClick={onAdd}>
            <Icon name="plus" size={16} />
            Aggiungi spesa
          </button>
        </div>
        <CategoryCards
          categories={categories}
          summary={summary}
          onSelect={(category) => changeCategory(category.id)}
          onEdit={onEditCategory}
        />
      </section>

      <section className="card padded-card" aria-busy={loading}>
        <div className="section-heading">
          <h2>Tutte le spese</h2>
          {data && <span className="muted small">{data.totalElements} movimenti</span>}
        </div>
        <form className="expense-filters" onSubmit={handleSearch}>
          <label className="field">
            Cerca una spesa
            <input
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              maxLength={100}
              placeholder="Descrizione della spesa…"
            />
          </label>
          <label className="field">
            Categoria
            <select value={categoryId} onChange={(event) => changeCategory(event.target.value)}>
              <option value="">Tutte le categorie</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </label>
          <button className="button secondary">Cerca</button>
        </form>
        {loading && (
          <p className="loading-state" role="status">
            Caricamento delle spese…
          </p>
        )}
        {error && (
          <div className="error-message" role="alert">
            {error}{' '}
            <button type="button" className="text-button" onClick={() => setRetry(retry + 1)}>
              Riprova
            </button>
          </div>
        )}
        {data && (
          <>
            <Transactions expenses={data.items} categories={categories} onEdit={onEdit} />
            <PageNavigation
              page={page}
              totalPages={data.totalPages}
              loading={loading}
              onChange={setPage}
            />
          </>
        )}
      </section>
    </div>
  )
}
