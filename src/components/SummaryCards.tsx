import type { Summary } from '../types'
import { formatMoney } from '../utils'
import Icon from './Icon'

interface Props {
  summary: Summary
  onEditBudget: () => void
}

export default function SummaryCards({ summary, onEditBudget }: Props) {
  const percentage =
    summary.budgetCents > 0 ? Math.round((summary.spentCents / summary.budgetCents) * 100) : 0

  return (
    <div className="summary-grid">
      <section className="card summary-card primary-summary">
        <div className="summary-label">
          <Icon name="wallet" size={17} />
          Disponibile questo mese
          <button
            type="button"
            className="icon-button"
            onClick={onEditBudget}
            aria-label="Imposta budget"
          >
            <Icon name="edit" size={17} />
          </button>
        </div>
        <p className={summary.availableCents < 0 ? 'summary-value over-limit' : 'summary-value'}>
          {formatMoney(summary.availableCents)}
        </p>
        <p className="summary-foot">Budget iniziale: {formatMoney(summary.budgetCents)}</p>
        {summary.sharedReceivedCents > 0 && (
          <p className="summary-foot">
            Include {formatMoney(summary.sharedReceivedCents)} di rimborsi ricevuti.
          </p>
        )}
      </section>
      <section className="card summary-card">
        <div className="summary-label">
          <Icon name="arrow" size={17} />
          Spese del mese
        </div>
        <p className="summary-value">{formatMoney(summary.spentCents)}</p>
        <p className="summary-foot">
          {summary.budgetCents > 0
            ? `${percentage}% del budget utilizzato`
            : 'Imposta il tuo budget per iniziare'}
        </p>
        {summary.sharedPaidCents > 0 && (
          <p className="summary-foot">
            Di cui {formatMoney(summary.sharedPaidCents)} pagati nel registro condiviso.
          </p>
        )}
      </section>
      <section className="card summary-card">
        <div className="summary-label">
          <Icon name="pig" size={17} />
          Messo da parte nel mese
        </div>
        <p className="summary-value">{formatMoney(summary.savedCents)}</p>
        <p className="summary-foot">Versamenti meno prelievi</p>
      </section>
    </div>
  )
}
