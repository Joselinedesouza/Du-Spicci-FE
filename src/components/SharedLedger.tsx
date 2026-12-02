import { useEffect, useState } from 'react'
import { deleteSharedEntry, getSharedBalance, getSharedEntries } from '../api'
import type { Connection, ErrorHandler, PageResult, SharedBalance, SharedEntry } from '../types'
import { formatDate, formatMoney, formatMonth } from '../utils'
import Dialog from './Dialog'
import SharedExpenseForm from './SharedExpenseForm'
import SettlementForm from './SettlementForm'
import PageNavigation from './PageNavigation'

interface Props {
  userId: string
  connection: Connection
  month: string
  onBudgetChanged: () => void
  onError: ErrorHandler
  revision: number
}

type LedgerDialog =
  | { type: 'expense'; entry?: SharedEntry }
  | { type: 'settlement' }
  | { type: 'delete'; entry: SharedEntry }
  | null

export default function SharedLedger({
  userId,
  connection,
  month,
  onBudgetChanged,
  onError,
  revision,
}: Props) {
  const [balance, setBalance] = useState<SharedBalance | null>(null)
  const [data, setData] = useState<PageResult<SharedEntry> | null>(null)
  const [page, setPage] = useState(0)
  const [refresh, setRefresh] = useState(0)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [dialog, setDialog] = useState<LedgerDialog>(null)

  useEffect(() => {
    let cancelled = false
    Promise.all([getSharedBalance(connection.id, month), getSharedEntries(connection.id, page)])
      .then(([balance, data]) => {
        if (cancelled) return
        if (page > 0 && data.items.length === 0) {
          setPage(page - 1)
          return
        }
        setBalance(balance)
        setData(data)
        setError('')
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
  }, [connection.id, month, page, refresh, onError, revision])

  function saved(message: string) {
    setDialog(null)
    setNotice(message)
    setRefresh((value) => value + 1)
    onBudgetChanged()
  }

  async function remove(entry: SharedEntry) {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      await deleteSharedEntry(connection.id, entry)
      saved('Movimento eliminato. Saldo e budget ricalcolati.')
    } catch (error) {
      setError(onError(error))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="card padded-card shared-ledger">
      <div className="section-heading">
        <div>
          <h2>Il registro con @{connection.otherNickname}</h2>
          <p className="muted">Saldo complessivo e pagamenti di {formatMonth(month)}.</p>
        </div>
        <button
          type="button"
          className="button secondary"
          onClick={() => {
            setLoading(true)
            setRefresh((value) => value + 1)
          }}
          disabled={loading}
        >
          Aggiorna registro
        </button>
      </div>
      {notice && (
        <p className="success-message" role="status">
          {notice}
        </p>
      )}
      {error && (
        <p className="error-message" role="alert">
          {error}
        </p>
      )}
      {loading && <p role="status">Caricamento del registro…</p>}
      {balance && (
        <>
          <div className="shared-balance-panel">
            <div>
              <span>Saldo tra voi, tutti i mesi</span>
              <strong>{formatMoney(Math.abs(balance.balanceCents))}</strong>
              <p>
                {balance.balanceCents > 0
                  ? `Devi ricevere da @${connection.otherNickname}`
                  : balance.balanceCents < 0
                    ? `Devi restituire a @${connection.otherNickname}`
                    : 'Siete in pari.'}
              </p>
            </div>
            <div className="shared-month-totals">
              <span>
                Pagato da me nel mese <strong>{formatMoney(balance.paidThisMonthCents)}</strong>
              </span>
              <span>
                Rimborsi ricevuti nel mese{' '}
                <strong>{formatMoney(balance.receivedThisMonthCents)}</strong>
              </span>
              <span>
                La mia quota delle spese del mese{' '}
                <strong>{formatMoney(balance.myShareThisMonthCents)}</strong>
              </span>
            </div>
          </div>
          <div className="inline-actions shared-actions">
            <button
              type="button"
              className="button primary"
              onClick={() => setDialog({ type: 'expense' })}
            >
              Aggiungi spesa condivisa
            </button>
            <button
              type="button"
              className="button secondary"
              disabled={balance.balanceCents >= 0}
              onClick={() => setDialog({ type: 'settlement' })}
            >
              Registra il mio rimborso
            </button>
          </div>
          <p className="shared-help">
            Il budget segue i soldi pagati e ricevuti. Una quota ancora da restituire compare nel
            saldo; incide sul budget quando registri il rimborso. I movimenti restano in questo
            registro: non inserirli di nuovo come spese personali.
          </p>
        </>
      )}
      <h3>Spese e rimborsi · tutti i mesi</h3>
      {data?.items.length === 0 && (
        <p className="empty-state">
          Nessun movimento condiviso. Aggiungete la prima spesa per iniziare.
        </p>
      )}
      <ul className="shared-entry-list">
        {data?.items.map((entry) => (
          <li key={entry.id}>
            <div className="shared-entry-heading">
              <strong>{entry.note}</strong>
              <strong>{formatMoney(entry.amountCents)}</strong>
            </div>
            <p className="muted">
              {formatDate(entry.date)} ·{' '}
              {entry.kind === 'SETTLEMENT' ? 'Rimborso' : 'Spesa condivisa'} ·{' '}
              {entry.payerId === userId ? 'Pagato da me' : `Pagato da @${connection.otherNickname}`}
            </p>
            {entry.kind === 'EXPENSE' && (
              <p>
                La mia quota: {formatMoney(entry.myShareCents)} · Quota di @
                {connection.otherNickname}: {formatMoney(entry.otherShareCents)}
              </p>
            )}
            {entry.editable && (
              <div className="inline-actions">
                {entry.kind === 'EXPENSE' && (
                  <button
                    type="button"
                    className="text-button"
                    onClick={() => setDialog({ type: 'expense', entry })}
                  >
                    Modifica spesa condivisa
                  </button>
                )}
                <button
                  type="button"
                  className="text-button shared-delete"
                  onClick={() => {
                    setError('')
                    setDialog({ type: 'delete', entry })
                  }}
                >
                  Elimina movimento
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
      {data && (
        <PageNavigation
          page={page}
          totalPages={data.totalPages}
          loading={loading}
          onChange={setPage}
        />
      )}
      {dialog?.type === 'expense' && (
        <Dialog
          title={dialog.entry ? 'Modifica spesa condivisa' : 'Nuova spesa condivisa'}
          onClose={() => setDialog(null)}
        >
          <SharedExpenseForm
            userId={userId}
            connection={connection}
            month={month}
            entry={dialog.entry}
            onSaved={saved}
            onCancel={() => setDialog(null)}
            onError={onError}
          />
        </Dialog>
      )}
      {dialog?.type === 'settlement' && balance && (
        <Dialog title="Registra il mio rimborso" onClose={() => setDialog(null)}>
          <SettlementForm
            connection={connection}
            debtCents={-balance.balanceCents}
            month={month}
            onSaved={saved}
            onCancel={() => setDialog(null)}
            onError={onError}
          />
        </Dialog>
      )}
      {dialog?.type === 'delete' && (
        <Dialog title="Elimina movimento condiviso" onClose={() => setDialog(null)}>
          <div className="form-stack">
            <p>
              Vuoi eliminare <strong>{dialog.entry.note}</strong>? Il saldo e i budget di entrambi
              verranno ricalcolati.
            </p>
            {error && (
              <p className="error-message" role="alert">
                {error}
              </p>
            )}
            <div className="form-actions">
              <button
                type="button"
                className="button secondary"
                onClick={() => setDialog(null)}
                disabled={busy}
              >
                Annulla
              </button>
              <button
                type="button"
                className="button danger"
                onClick={() => remove(dialog.entry)}
                disabled={busy}
              >
                {busy ? 'Eliminazione…' : 'Elimina movimento'}
              </button>
            </div>
          </div>
        </Dialog>
      )}
    </section>
  )
}
