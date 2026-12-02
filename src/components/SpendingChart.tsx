import { useId } from 'react'
import type { Summary } from '../types'
import { formatMoney } from '../utils'

export default function SpendingChart({ summary }: { summary: Summary }) {
  const titleId = useId()
  const [year, month] = summary.month.split('-').map(Number)
  const days = new Date(year, month, 0).getDate()
  const maximum = Math.max(summary.budgetCents, summary.spentCents, 10000)
  const left = 65
  const right = 615
  const top = 20
  const bottom = 175
  const x = (day: number) => left + (day / days) * (right - left)
  const y = (amount: number) => bottom - (amount / maximum) * (bottom - top)

  let cumulative = 0
  const points = [`${x(0)},${y(0)}`]

  for (let day = 1; day <= days; day++) {
    const date = `${summary.month}-${String(day).padStart(2, '0')}`
    const daily = summary.dailyExpenses.find((item) => item.date === date)
    cumulative += daily?.spentCents ?? 0
    points.push(`${x(day)},${y(cumulative)}`)
  }

  const area = `${left},${bottom} ${points.join(' ')} ${right},${bottom}`

  return (
    <section className="card chart-card">
      <div className="section-heading">
        <div>
          <h2>Come sta andando?</h2>
          <p className="muted">Il tuo andamento, giorno dopo giorno.</p>
        </div>
        <div className="chart-legend">
          <span>● Spese</span>
          <span>┄ Budget ideale</span>
        </div>
      </div>
      <svg className="spending-chart" viewBox="0 0 640 210" role="img" aria-labelledby={titleId}>
        <title id={titleId}>Spese cumulative del mese e budget distribuito sui giorni</title>
        {[0, 0.5, 1].map((fraction) => (
          <g key={fraction}>
            <line
              x1={left}
              x2={right}
              y1={y(maximum * fraction)}
              y2={y(maximum * fraction)}
              stroke="#e8ece4"
            />
            <text x="0" y={y(maximum * fraction) + 4}>
              {Math.round((maximum * fraction) / 100)} €
            </text>
          </g>
        ))}
        <line
          x1={left}
          y1={bottom}
          x2={right}
          y2={y(summary.budgetCents)}
          stroke="#aeb9a1"
          strokeDasharray="5 6"
        />
        <polygon points={area} fill="#dce8d7" opacity="0.55" />
        <polyline
          points={points.join(' ')}
          fill="none"
          stroke="#39775f"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        {[1, Math.round(days / 2), days].map((day) => (
          <text key={day} x={x(day)} y="202" textAnchor="middle">
            {day}
          </text>
        ))}
      </svg>
      <div className="chart-footer">
        <span>
          Spese del mese <strong>{formatMoney(summary.spentCents)}</strong>
        </span>
        <span>
          Budget al giorno <strong>{formatMoney(Math.round(summary.budgetCents / days))}</strong>
        </span>
      </div>
    </section>
  )
}
