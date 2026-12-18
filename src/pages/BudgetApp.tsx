import { useCallback, useEffect, useRef, useState } from 'react'
import { ApiError, getBudget, getCategories, getExpenses, getSummary, logout } from '../api'
import type { Category, Expense, MonthlyBudget, SavingType, Summary, User } from '../types'
import { changeMonth, errorMessage, formatMonth, today } from '../utils'
import Brand from '../components/Brand'
import Icon from '../components/Icon'
import type { IconName } from '../components/Icon'
import Dialog from '../components/Dialog'
import BudgetForm from '../components/BudgetForm'
import ExpenseForm from '../components/ExpenseForm'
import SavingForm from '../components/SavingForm'
import ExpensesPage from './ExpensesPage'
import SavingsPage from './SavingsPage'
import OverviewPage from './OverviewPage'
import StatisticsPage from './StatisticsPage'
import RecurringManager from '../components/RecurringManager'
import CategoriesPage from './CategoriesPage'
import CategoryForm from '../components/CategoryForm'
import SharedPage from './SharedPage'
import useSharedNotifications from '../hooks/useSharedNotifications'

type Page = 'overview' | 'expenses' | 'categories' | 'stats' | 'savings' | 'shared'
type OpenDialog =
  | { type: 'budget' }
  | { type: 'expense'; expense?: Expense }
  | { type: 'saving'; savingType: SavingType }
  | { type: 'recurring' }
  | { type: 'category'; category: Category }
  | null

const navigation: {
  id: Page
  label: string
  icon: IconName
  title: string
  description: string
}[] = [
  {
    id: 'overview',
    label: 'Panoramica',
    icon: 'home',
    title: 'Ogni spicciolo conta.',
    description: 'Una visione chiara delle tue spese, un passo verso i tuoi obiettivi.',
  },
  {
    id: 'expenses',
    label: 'Le mie spese',
    icon: 'wallet',
    title: 'Le piccole cose, tutte qui.',
    description: 'Aggiungi, ritrova e gestisci ogni spesa del tuo mese.',
  },
  {
    id: 'categories',
    label: 'Categorie',
    icon: 'tag',
    title: 'Un posto per ogni abitudine.',
    description:
      'Le categorie sono tue: aggiungile, modificale e scegli come organizzare le spese.',
  },
  {
    id: 'stats',
    label: 'Statistiche',
    icon: 'chart',
    title: 'I tuoi numeri, più chiari.',
    description: 'Scopri le tue abitudini e scegli dove fare un piccolo cambiamento.',
  },
  {
    id: 'shared',
    label: 'Spese condivise',
    icon: 'people',
    title: 'Facciamo i conti, insieme.',
    description: 'Inviti, spese e rimborsi: un registro tra voi, con i budget sempre aggiornati.',
  },
  {
    id: 'savings',
    label: 'Salvadanaio',
    icon: 'pig',
    title: 'Dai spazio ai tuoi desideri.',
    description: 'Un po’ alla volta, i piccoli risparmi diventano qualcosa di grande.',
  },
]

interface Props {
  user: User
  onLogout: () => void
  onSessionExpired: () => void
  onUserUpdated: (user: User) => void
}

export default function BudgetApp({ user, onLogout, onSessionExpired, onUserUpdated }: Props) {
  const [page, setPage] = useState<Page>('overview')
  const [menuOpen, setMenuOpen] = useState(false)
  const menuButton = useRef<HTMLButtonElement>(null)
  const [month, setMonth] = useState(today().slice(0, 7))
  const [categories, setCategories] = useState<Category[]>([])
  const [budget, setBudget] = useState<MonthlyBudget | null>(null)
  const [summary, setSummary] = useState<Summary | null>(null)
  const [recentExpenses, setRecentExpenses] = useState<Expense[]>([])
  const [loading, setLoading] = useState(true)
  const [loggingOut, setLoggingOut] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)
  const [dialog, setDialog] = useState<OpenDialog>(null)
  const [selectedCategory, setSelectedCategory] = useState('')
  const currentPage = navigation.find((item) => item.id === page)!

  const handleError = useCallback(
    (error: unknown) => {
      if (error instanceof ApiError && error.status === 401) onSessionExpired()
      return errorMessage(error)
    },
    [onSessionExpired],
  )

  const notifications = useSharedNotifications(user.id, handleError)

  useEffect(() => {
    if (notifications.inbox.latestId === 0) return
    let cancelled = false
    getSummary(month)
      .then((updated) => {
        if (!cancelled)
          setSummary((current) => (current?.month === updated.month ? updated : current))
      })
      .catch((error) => {
        if (!cancelled) setError(handleError(error))
      })
    return () => {
      cancelled = true
    }
  }, [notifications.inbox.latestId, month, handleError])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError('')
    setSummary(null)
    setBudget(null)

    Promise.all([
      getCategories(),
      getBudget(month),
      getSummary(month),
      getExpenses(month, 0, '', '', 5),
    ])
      .then(([categories, budget, summary, expenses]) => {
        if (cancelled) return
        setCategories(categories)
        setBudget(budget)
        setSummary(summary)
        setRecentExpenses(expenses.items)
      })
      .catch((error) => {
        if (!cancelled) setError(handleError(error))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [month, refreshKey, handleError])

  function handleSaved(message: string) {
    setDialog(null)
    setSelectedCategory('')
    setNotice(message)
    setRefreshKey((value) => value + 1)
  }

  function openExpense(expense?: Expense) {
    if (categories.length === 0) {
      setPage('categories')
      setNotice('Aggiungi una categoria per iniziare a inserire le spese.')
      return
    }
    setDialog({ type: 'expense', expense })
  }

  function openCategory(category: Category) {
    setSelectedCategory(category.id)
    setPage('expenses')
  }

  function editCategory(category: Category) {
    setDialog({ type: 'category', category })
  }

  async function handleLogout() {
    if (loggingOut) return
    setLoggingOut(true)

    try {
      await logout()
      onLogout()
    } catch (error) {
      setError(handleError(error))
    } finally {
      setLoggingOut(false)
    }
  }

  function renderContent() {
    if (!summary || !budget) return null

    if (page === 'shared') {
      return (
        <SharedPage
          user={user}
          month={month}
          onUserUpdated={onUserUpdated}
          inbox={notifications.inbox}
          onNotificationsSeen={notifications.markRead}
          onError={handleError}
          onBudgetChanged={() => {
            getSummary(month)
              .then((updated) =>
                setSummary((current) => (current?.month === updated.month ? updated : current)),
              )
              .catch((error) => setError(handleError(error)))
          }}
        />
      )
    }

    if (page === 'categories') {
      return <CategoriesPage categories={categories} onSaved={handleSaved} onError={handleError} />
    }

    if (page === 'expenses') {
      return (
        <ExpensesPage
          key={`${month}-${selectedCategory}`}
          month={month}
          categories={categories}
          summary={summary}
          refreshKey={refreshKey}
          initialCategory={selectedCategory}
          onAdd={() => openExpense()}
          onEdit={openExpense}
          onEditCategory={editCategory}
          onManageRecurring={() => setDialog({ type: 'recurring' })}
          onError={handleError}
        />
      )
    }

    if (page === 'savings') {
      return (
        <SavingsPage
          summary={summary}
          refreshKey={refreshKey}
          onCreate={(savingType) => setDialog({ type: 'saving', savingType })}
          onError={handleError}
        />
      )
    }

    if (page === 'stats') {
      return (
        <StatisticsPage
          summary={summary}
          categories={categories}
          onEditBudget={() => setDialog({ type: 'budget' })}
          onSelectCategory={openCategory}
          onEditCategory={editCategory}
        />
      )
    }

    return (
      <OverviewPage
        summary={summary}
        categories={categories}
        recentExpenses={recentExpenses}
        onEditBudget={() => setDialog({ type: 'budget' })}
        onAddExpense={() => openExpense()}
        onEditExpense={openExpense}
        onManageCategories={() => setPage('categories')}
        onSelectCategory={openCategory}
        onEditCategory={editCategory}
        onShowAllExpenses={() => {
          setSelectedCategory('')
          setPage('expenses')
        }}
        onDeposit={() => setDialog({ type: 'saving', savingType: 'DEPOSIT' })}
      />
    )
  }

  return (
    <div className="app-layout">
      <aside
        className="sidebar"
        onKeyDown={(event) => {
          if (event.key === 'Escape' && menuOpen) {
            setMenuOpen(false)
            menuButton.current?.focus()
          }
        }}
      >
        <div className="sidebar-top">
          <button
            type="button"
            className="brand-button"
            aria-label="DU’ SPICCI, vai alla panoramica"
            onClick={() => {
              setPage('overview')
              setMenuOpen(false)
            }}
          >
            <Brand />
          </button>
          <button
            ref={menuButton}
            type="button"
            className="mobile-menu-toggle"
            aria-label={menuOpen ? 'Chiudi menu' : 'Apri menu'}
            aria-expanded={menuOpen}
            aria-controls="main-navigation"
            onClick={() => setMenuOpen((open) => !open)}
          >
            <Icon name={menuOpen ? 'close' : 'menu'} size={22} />
            <span>Menu</span>
            {notifications.inbox.unreadCount > 0 && (
              <span className="notification-badge" aria-label="Notifiche non lette">
                {notifications.inbox.unreadCount > 99 ? '99+' : notifications.inbox.unreadCount}
              </span>
            )}
          </button>
        </div>
        <span className="workspace-label">IL TUO SPAZIO</span>
        <nav
          id="main-navigation"
          className={`main-navigation${menuOpen ? ' is-open' : ''}`}
          aria-label="Navigazione principale"
        >
          {navigation.map((item) => (
            <button
              key={item.id}
              type="button"
              className={page === item.id ? 'active' : ''}
              aria-current={page === item.id ? 'page' : undefined}
              onClick={() => {
                setPage(item.id)
                setSelectedCategory('')
                setNotice('')
                setMenuOpen(false)
                if (menuOpen) menuButton.current?.focus()
              }}
            >
              <Icon name={item.icon} />
              {item.label}
              {item.id === 'shared' && notifications.inbox.unreadCount > 0 && (
                <span
                  className="notification-badge"
                  aria-label={`${notifications.inbox.unreadCount} notifiche non lette`}
                >
                  {notifications.inbox.unreadCount > 99 ? '99+' : notifications.inbox.unreadCount}
                </span>
              )}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <Icon name="shield" size={25} />
          <strong>Solo tu e i tuoi numeri.</strong>
          <p>
            Nessun conto collegato.
            <br />
            Il tuo spazio, un passo alla volta.
          </p>
          <div className="profile-block">
            <span className="avatar">{user.displayName.charAt(0).toUpperCase()}</span>
            <div>
              <strong>{user.displayName}</strong>
              <span>Il tuo spazio personale</span>
            </div>
          </div>
        </div>
      </aside>

      <main className="app-main">
        <header className="topbar">
          <div className="breadcrumb">
            Il tuo spazio <span>/</span> <strong>{currentPage.label}</strong>
          </div>
          <div className="header-actions">
            <button
              type="button"
              className="button secondary"
              disabled={loading || !budget}
              onClick={() => setDialog({ type: 'budget' })}
            >
              Budget mensile
            </button>
            <span className="account-status">
              <span />
              Il tuo account
            </span>
            <button
              type="button"
              className="icon-button"
              onClick={() => setRefreshKey((value) => value + 1)}
              disabled={loading}
              aria-label="Aggiorna dati"
            >
              <Icon name="refresh" size={18} />
            </button>
            <button
              type="button"
              className="button secondary logout-button"
              onClick={handleLogout}
              disabled={loggingOut}
            >
              <Icon name="logout" size={16} />
              {loggingOut ? 'Uscita…' : 'Esci'}
            </button>
          </div>
        </header>
        <div className="content">
          <div className="page-heading">
            <div>
              <span className="eyebrow">MENO PENSIERI, PIÙ CONSAPEVOLEZZA</span>
              <h1>{currentPage.title}</h1>
              <p className="muted">{currentPage.description}</p>
            </div>
            <div className="month-control" aria-label="Mese selezionato">
              <button
                type="button"
                onClick={() => setMonth(changeMonth(month, -1))}
                disabled={loading || month === '1900-01'}
                aria-label="Mese precedente"
              >
                ‹
              </button>
              <span>{formatMonth(month)}</span>
              <button
                type="button"
                onClick={() => setMonth(changeMonth(month, 1))}
                disabled={loading || month === '9999-12'}
                aria-label="Mese successivo"
              >
                ›
              </button>
            </div>
          </div>

          {notifications.error && (
            <p className="error-message" role="alert">
              Aggiornamento notifiche: {notifications.error}
            </p>
          )}
          {notice && (
            <div className="notice" role="status">
              <span>{notice}</span>
              <button
                type="button"
                className="icon-button"
                onClick={() => setNotice('')}
                aria-label="Nascondi messaggio"
              >
                <Icon name="close" size={16} />
              </button>
            </div>
          )}
          {error && (
            <div className="error-message" role="alert">
              {error}{' '}
              <button
                type="button"
                className="text-button"
                onClick={() => setRefreshKey((value) => value + 1)}
              >
                Riprova
              </button>
            </div>
          )}
          {loading && (
            <div className="loading-state" role="status">
              Un momento, ritroviamo i tuoi numeri…
            </div>
          )}
          {!loading && renderContent()}
          <footer className="app-footer">
            <span>Il tuo budget, con calma.</span>
            <span>Fatto di piccoli passi ✳</span>
          </footer>
        </div>
      </main>

      {dialog?.type === 'category' && (
        <Dialog title="Modifica categoria" onClose={() => setDialog(null)}>
          <CategoryForm
            category={dialog.category}
            onSaved={handleSaved}
            onCancel={() => setDialog(null)}
            onError={handleError}
          />
        </Dialog>
      )}
      {dialog?.type === 'recurring' && (
        <Dialog title="Le tue spese ricorrenti" onClose={() => setDialog(null)}>
          <RecurringManager
            month={month}
            categories={categories}
            onSaved={handleSaved}
            onError={handleError}
          />
        </Dialog>
      )}
      {dialog?.type === 'budget' && budget && (
        <Dialog title="Il tuo budget mensile" onClose={() => setDialog(null)}>
          <BudgetForm
            budget={budget}
            categories={categories}
            onSaved={handleSaved}
            onCancel={() => setDialog(null)}
            onError={handleError}
          />
        </Dialog>
      )}
      {dialog?.type === 'expense' && (
        <Dialog
          title={dialog.expense ? 'Modifica spesa' : 'Una piccola spesa'}
          onClose={() => setDialog(null)}
        >
          <ExpenseForm
            month={month}
            categories={categories}
            expense={dialog.expense}
            onSaved={handleSaved}
            onCancel={() => setDialog(null)}
            onError={handleError}
          />
        </Dialog>
      )}
      {dialog?.type === 'saving' && summary && (
        <Dialog
          title={dialog.savingType === 'DEPOSIT' ? 'Metti da parte' : 'Riprendi dal salvadanaio'}
          onClose={() => setDialog(null)}
        >
          <SavingForm
            month={month}
            type={dialog.savingType}
            availableCents={summary.availableCents}
            balanceCents={summary.savingsBalanceCents}
            onSaved={handleSaved}
            onCancel={() => setDialog(null)}
            onError={handleError}
          />
        </Dialog>
      )}
    </div>
  )
}
