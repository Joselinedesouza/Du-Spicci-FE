import type { Category, Expense } from '../types'
import { formatDate, formatMoney } from '../utils'
import Icon from './Icon'

interface Props {
  expenses: Expense[]
  categories: Category[]
  onEdit: (expense: Expense) => void
}

export default function Transactions({ expenses, categories, onEdit }: Props) {
  if (expenses.length === 0) {
    return (
      <div className="empty-state">
        Nessuna spesa qui, per ora.
        <br />
        Ogni piccolo passo parte da un primo movimento.
      </div>
    )
  }

  return (
    <ul className="transaction-list">
      {expenses.map((expense) => {
        const category = categories.find((item) => item.id === expense.categoryId)

        return (
          <li key={expense.id} className="transaction">
            <span
              className="category-dot"
              style={{ background: category?.color }}
              aria-hidden="true"
            />
            <div className="transaction-text">
              <strong>{expense.note}</strong>
              <span>
                {category?.name} · {formatDate(expense.date)}
              </span>
              {expense.recurringExpenseId && (
                <span className="recurring-badge">
                  {expense.recurringEdited
                    ? 'Ricorrente · modificata per questo mese'
                    : 'Ricorrente'}
                </span>
              )}
            </div>
            <strong className="transaction-amount">− {formatMoney(expense.amountCents)}</strong>
            <button
              type="button"
              className="icon-button"
              onClick={() => onEdit(expense)}
              aria-label={`Modifica ${expense.note}`}
            >
              <Icon name="edit" size={17} />
            </button>
          </li>
        )
      })}
    </ul>
  )
}
