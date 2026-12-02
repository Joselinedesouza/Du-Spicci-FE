import { useEffect, useState } from 'react'
import { getSavings } from '../api'
import type { ErrorHandler, PageResult, SavingMovement, SavingType, Summary } from '../types'
import { formatDate, formatMoney } from '../utils'
import Icon from '../components/Icon'
import PageNavigation from '../components/PageNavigation'

interface Props {
  summary: Summary
  refreshKey: number
  onCreate: (type: SavingType) => void
  onError: ErrorHandler
}

export default function SavingsPage({ summary, refreshKey, onCreate, onError }: Props) {
  const [page, setPage] = useState(0)
  const [data, setData] = useState<PageResult<SavingMovement> | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError('')
    setData(null)

    getSavings(page)
      .then((result) => {
        if (!cancelled) setData(result)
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
  }, [page, refreshKey, retry, onError])

  return (
    <div className="page-sections">
      <section className="savings-hero">
        <img src="/brand-pig.svg" alt="Il tuo salvadanaio" />
        <div>
          <span className="eyebrow">PICCOLI PASSI, GRANDI POSSIBILITÀ</span>
          <h2>Un piccolo tesoro, tutto tuo.</h2>
          <p className="savings-total">{formatMoney(summary.savingsBalanceCents)}</p>
          <p className="muted">Tutti i tuoi risparmi, mese dopo mese.</p>
          <div className="inline-actions">
            <button type="button" className="button primary" onClick={() => onCreate('DEPOSIT')}>
              <Icon name="plus" size={16} />
              Metti da parte
            </button>
            <button
              type="button"
              className="button secondary"
              onClick={() => onCreate('WITHDRAWAL')}
              disabled={summary.savingsBalanceCents === 0}
            >
              Riprendi dal salvadanaio
            </button>
          </div>
        </div>
      </section>
      <section className="card padded-card" aria-busy={loading}>
        <div className="section-heading">
          <h2>La storia dei tuoi risparmi</h2>
          <span className="muted small">Tutti i mesi</span>
        </div>
        {loading && (
          <p className="loading-state" role="status">
            Caricamento dei movimenti…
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
        {data && data.items.length === 0 && (
          <div className="empty-state">
            Qui c’è spazio per i tuoi desideri.
            <br />
            Comincia con un piccolo versamento.
          </div>
        )}
        {data && (
          <>
            <ul className="transaction-list">
              {data.items.map((movement) => (
                <li className="transaction" key={movement.id}>
                  <span className="saving-symbol" aria-hidden="true">
                    {movement.type === 'DEPOSIT' ? '+' : '−'}
                  </span>
                  <div className="transaction-text">
                    <strong>
                      {movement.note ||
                        (movement.type === 'DEPOSIT'
                          ? 'Un piccolo passo'
                          : 'Prelievo dal salvadanaio')}
                    </strong>
                    <span>
                      {formatDate(movement.date)} ·{' '}
                      {movement.type === 'DEPOSIT' ? 'Versamento' : 'Prelievo'}
                    </span>
                  </div>
                  <strong
                    className={movement.type === 'DEPOSIT' ? 'saving-positive' : 'over-limit'}
                  >
                    {movement.type === 'DEPOSIT' ? '+' : '−'} {formatMoney(movement.amountCents)}
                  </strong>
                </li>
              ))}
            </ul>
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
