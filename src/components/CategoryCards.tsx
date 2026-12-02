import type { Category, Summary } from '../types'
import { formatMoney } from '../utils'
import Icon from './Icon'

interface Props {
  categories: Category[]
  summary: Summary
  onSelect: (category: Category) => void
  onEdit: (category: Category) => void
}

export default function CategoryCards({ categories, summary, onSelect, onEdit }: Props) {
  return (
    <div className="category-grid">
      {categories.map((category) => {
        const totals = summary.categories.find((item) => item.categoryId === category.id)
        const spent = totals?.spentCents ?? 0
        const limit = totals?.limitCents ?? category.defaultLimitCents
        const percentage = limit > 0 ? Math.min(100, (spent / limit) * 100) : spent > 0 ? 100 : 0

        return (
          <article key={category.id} className="card category-card">
            <span className="category-card-top">
              <span
                className="category-mark"
                style={{ color: category.color, background: `${category.color}20` }}
                aria-hidden="true"
              >
                {category.name.charAt(0)}
              </span>
              <button
                type="button"
                className="text-button category-edit"
                onClick={() => onEdit(category)}
                aria-label={`Modifica categoria ${category.name}`}
              >
                <Icon name="edit" size={14} />
                Modifica
              </button>
            </span>
            <button
              type="button"
              className="category-card-details"
              onClick={() => onSelect(category)}
              aria-label={`Vedi spese di ${category.name}`}
            >
              <strong>{category.name}</strong>
              <span className={spent > limit ? 'amount over-limit' : 'amount'}>
                {formatMoney(spent)} <small>/ {formatMoney(limit)}</small>
              </span>
              <span className="progress-track" aria-hidden="true">
                <span
                  style={{
                    width: `${percentage}%`,
                    background: spent > limit ? '#b8795d' : category.color,
                  }}
                />
              </span>
            </button>
          </article>
        )
      })}
    </div>
  )
}
