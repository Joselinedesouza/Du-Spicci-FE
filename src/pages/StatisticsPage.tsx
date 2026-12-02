import type { Category, Summary } from '../types'
import SummaryCards from '../components/SummaryCards'
import SpendingChart from '../components/SpendingChart'
import CategoryCards from '../components/CategoryCards'

interface Props {
  summary: Summary
  categories: Category[]
  onEditBudget: () => void
  onSelectCategory: (category: Category) => void
  onEditCategory: (category: Category) => void
}

export default function StatisticsPage({
  summary,
  categories,
  onEditBudget,
  onSelectCategory,
  onEditCategory,
}: Props) {
  return (
    <div className="page-sections">
      <SummaryCards summary={summary} onEditBudget={onEditBudget} />
      <SpendingChart summary={summary} />
      <section>
        {summary.sharedPaidCents > 0 && (
          <p className="recurring-help">
            Il totale e il grafico includono i pagamenti condivisi. Le categorie qui sotto
            riepilogano solo le spese personali.
          </p>
        )}
        <div className="section-heading">
          <h2>Una categoria alla volta</h2>
          <button type="button" className="text-button" onClick={onEditBudget}>
            Modifica i limiti ↗
          </button>
        </div>
        <CategoryCards
          categories={categories}
          summary={summary}
          onSelect={onSelectCategory}
          onEdit={onEditCategory}
        />
      </section>
    </div>
  )
}
