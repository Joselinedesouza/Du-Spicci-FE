import type { Category, Expense, Summary } from '../types'
import { formatMoney } from '../utils'
import CategoryCards from '../components/CategoryCards'
import Icon from '../components/Icon'
import SpendingChart from '../components/SpendingChart'
import SummaryCards from '../components/SummaryCards'
import Transactions from '../components/Transactions'

interface Props {
  summary: Summary
  categories: Category[]
  recentExpenses: Expense[]
  onEditBudget: () => void
  onAddExpense: () => void
  onEditExpense: (expense: Expense) => void
  onSelectCategory: (category: Category) => void
  onEditCategory: (category: Category) => void
  onShowAllExpenses: () => void
  onDeposit: () => void
  onManageCategories: () => void
}

export default function OverviewPage({
  summary,
  categories,
  recentExpenses,
  onEditBudget,
  onAddExpense,
  onEditExpense,
  onSelectCategory,
  onEditCategory,
  onShowAllExpenses,
  onDeposit,
  onManageCategories,
}: Props) {
  let insightTitle = 'Stai costruendo buone abitudini.'
  let insightText = `Hai ancora ${formatMoney(summary.availableCents)} a disposizione. Guarda le categorie per distribuire i prossimi passi.`

  if (summary.budgetCents === 0) {
    insightTitle = 'Il tuo mese prende forma.'
    insightText =
      'Imposta il budget iniziale e aggiungi la prima spesa. Un piccolo passo è già un inizio.'
  } else if (summary.availableCents < 0) {
    insightTitle = 'Un momento per fare il punto.'
    insightText = `Hai superato il disponibile di ${formatMoney(-summary.availableCents)}. Rivedi le categorie e le prossime spese.`
  }

  return (
    <div className="page-sections">
      <SummaryCards summary={summary} onEditBudget={onEditBudget} />
      <div className="chart-insight-grid">
        <SpendingChart summary={summary} />
        <section className="insight-card">
          <Icon name="spark" size={26} />
          <h2>{insightTitle}</h2>
          <p>{insightText}</p>
          <button type="button" className="text-button" onClick={onEditBudget}>
            Rivedi il budget ↗
          </button>
        </section>
      </div>
      <div className="overview-bottom-grid">
        <section>
          <div className="section-heading">
            <h2>Dove vanno i tuoi soldi</h2>
            <button type="button" className="button primary" onClick={onAddExpense}>
              <Icon name="plus" size={16} />
              Aggiungi spesa
            </button>
          </div>
          <CategoryCards
            categories={categories.slice(0, 6)}
            summary={summary}
            onSelect={onSelectCategory}
            onEdit={onEditCategory}
          />
          {categories.length === 0 && (
            <p className="recurring-help">
              Aggiungi la tua prima categoria per iniziare a organizzare le spese.
            </p>
          )}
          <button type="button" className="text-button all-categories" onClick={onManageCategories}>
            Gestisci categorie
          </button>
          <section className="card padded-card recent-transactions">
            <div className="section-heading">
              <h2>Ultimi movimenti</h2>
              <button type="button" className="text-button" onClick={onShowAllExpenses}>
                Vedi tutti ↗
              </button>
            </div>
            <Transactions
              expenses={recentExpenses}
              categories={categories}
              onEdit={onEditExpense}
            />
          </section>
        </section>
        <section className="pig-card">
          <h2>Il tuo salvadanaio</h2>
          <p className="muted">
            Un piccolo gesto oggi,
            <br />
            un desiderio in più domani.
          </p>
          <img src="/brand-pig.svg" alt="Il salvadanaio DU’ SPICCI" />
          <strong>{formatMoney(summary.savingsBalanceCents)}</strong>
          <p className="muted small">I tuoi risparmi, tutti insieme.</p>
          <button type="button" className="button primary" onClick={onDeposit}>
            <Icon name="plus" size={16} />
            Metti da parte
          </button>
        </section>
      </div>
    </div>
  )
}
