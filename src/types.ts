export interface User {
  id: string
  email: string
  displayName: string
  role: 'USER' | 'ADMIN'
  nickname: string
}

export interface Category {
  id: string
  name: string
  defaultLimitCents: number
  color: string
  version: number
}

export interface CategoryInput {
  name: string
  defaultLimitCents: number
  color: string
  version?: number
}

export interface MonthlyBudget {
  month: string
  amountCents: number
  limits: Record<string, number>
  version: number | null
  inherited: boolean
  defaultStartMonth: string | null
  defaultVersion: number | null
}

export interface BudgetInput {
  amountCents: number
  limits: Record<string, number>
  version?: number
  applyToFutureMonths?: boolean
  defaultStartMonth?: string
  defaultVersion?: number
}

export interface Expense {
  id: string
  categoryId: string
  amountCents: number
  date: string
  note: string
  version: number
  recurringExpenseId: string | null
  recurringEdited: boolean
}

export interface ExpenseInput {
  categoryId: string
  amountCents: number
  date: string
  note: string
  version?: number
  recurring?: boolean
}

export interface RecurringExpense {
  id: string
  effectiveMonth: string
  categoryId: string
  amountCents: number
  note: string
  dayOfMonth: number
  active: boolean
  version: number
}

export interface RecurringInput {
  effectiveMonth: string
  categoryId: string
  amountCents: number
  note: string
  dayOfMonth: number
  active: boolean
  version?: number
}

export type SavingType = 'DEPOSIT' | 'WITHDRAWAL'

export interface SavingInput {
  type: SavingType
  amountCents: number
  date: string
  note: string
}

export interface SavingMovement extends SavingInput {
  id: string
  createdAt: string
}

export interface CategoryTotal {
  categoryId: string
  spentCents: number
  limitCents: number
}

export interface DailyTotal {
  date: string
  spentCents: number
}

export interface Summary {
  month: string
  budgetCents: number
  spentCents: number
  savedCents: number
  availableCents: number
  savingsBalanceCents: number
  categories: CategoryTotal[]
  dailyExpenses: DailyTotal[]
  sharedPaidCents: number
  sharedReceivedCents: number
}

export interface Connection {
  id: string
  otherUserId: string
  otherNickname: string
  otherDisplayName: string
  status: 'PENDING' | 'ACCEPTED' | 'DECLINED'
  incoming: boolean
  version: number
}

export interface SharedNotification {
  id: number
  connectionId: string
  message: string
  createdAt: string
  unread: boolean
}

export interface SharedInbox {
  unreadCount: number
  latestId: number
  items: SharedNotification[]
}

export interface SharedEntry {
  id: string
  kind: 'EXPENSE' | 'SETTLEMENT'
  payerId: string
  createdBy: string
  amountCents: number
  myShareCents: number
  otherShareCents: number
  date: string
  note: string
  version: number
  editable: boolean
}

export interface SharedExpenseInput {
  payerId: string
  amountCents: number
  myShareCents: number
  date: string
  note: string
  version?: number
}

export interface SharedBalance {
  balanceCents: number
  paidThisMonthCents: number
  receivedThisMonthCents: number
  totalSharedThisMonthCents: number
  myShareThisMonthCents: number
}

export interface PageResult<T> {
  items: T[]
  page: number
  size: number
  totalElements: number
  totalPages: number
}

// Le pagine usano questa funzione per mostrare l'errore o gestire la sessione scaduta.
export type ErrorHandler = (error: unknown) => string
