import type {
  BudgetInput,
  Category,
  CategoryInput,
  Expense,
  ExpenseInput,
  MonthlyBudget,
  PageResult,
  SavingInput,
  SavingMovement,
  Summary,
  User,
  RecurringExpense,
  RecurringInput,
  Connection,
  SharedEntry,
  SharedExpenseInput,
  SharedBalance,
  SharedInbox,
} from './types'

interface CsrfToken {
  headerName: string
  token: string
}

interface ApiProblem {
  detail?: string
  message?: string
  errors?: Record<string, string>
}

export class ApiError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

let csrfToken: CsrfToken | null = null

async function loadCsrfToken(): Promise<CsrfToken> {
  let response: Response

  try {
    response = await fetch('/api/auth/csrf', { credentials: 'include' })
  } catch {
    throw new Error('Il server non è raggiungibile. Controlla che il backend sia avviato.')
  }

  if (!response.ok) {
    throw new ApiError(
      'Non riesco a collegarmi al server. Controlla che il backend sia avviato.',
      response.status,
    )
  }

  const token: CsrfToken = await response.json()
  csrfToken = token
  return token
}

async function request<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const headers = new Headers()

  if (body !== undefined) {
    headers.set('Content-Type', 'application/json')
  }

  // Il cookie identifica la sessione; il token protegge le richieste che modificano dati.
  if (method !== 'GET') {
    const token = csrfToken ?? (await loadCsrfToken())
    headers.set(token.headerName, token.token)
  }

  let response: Response

  try {
    response = await fetch(`/api${path}`, {
      method,
      headers,
      credentials: 'include',
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new Error(
      'Il server non è raggiungibile. Controlla la connessione e che il backend sia avviato.',
    )
  }

  if (!response.ok) {
    const problem: ApiProblem = await response.json().catch(() => ({}))

    if (response.status === 401 || response.status === 403) {
      csrfToken = null
    }

    let message = problem.detail || problem.message || 'Operazione non riuscita. Riprova.'

    if (response.status >= 500) {
      message =
        'Il server non riesce a completare la richiesta. Verifica che backend e PostgreSQL siano avviati.'
    }

    if (response.status === 403) {
      message =
        'La protezione della sessione è stata aggiornata. Riprova; se continua, esci e accedi di nuovo.'
    }

    throw new ApiError(message, response.status)
  }

  if (response.status === 204) {
    return undefined as T
  }

  return response.json()
}

export async function getCurrentUser(): Promise<User | null> {
  try {
    return await request<User>('/auth/me')
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      return null
    }
    throw error
  }
}

export function register(
  email: string,
  password: string,
  displayName: string,
  nickname: string,
): Promise<User> {
  return request('/auth/register', 'POST', { email, password, displayName, nickname })
}

export function updateNickname(nickname: string): Promise<User> {
  return request('/auth/nickname', 'PUT', { nickname })
}

export function getConnections(): Promise<Connection[]> {
  return request('/shared/connections')
}

export function getSharedNotifications(): Promise<SharedInbox> {
  return request('/shared/notifications')
}

export function readSharedNotifications(throughId: number): Promise<void> {
  return request('/shared/notifications/read', 'PUT', { throughId })
}

export function inviteUser(nickname: string): Promise<Connection> {
  return request('/shared/connections', 'POST', { nickname })
}

export function respondToInvite(connection: Connection, accept: boolean): Promise<Connection> {
  return request(`/shared/connections/${connection.id}/respond`, 'POST', {
    accept,
    version: connection.version,
  })
}

export function cancelInvite(connection: Connection): Promise<void> {
  return request(`/shared/connections/${connection.id}?version=${connection.version}`, 'DELETE')
}

export function getSharedEntries(
  connectionId: string,
  page: number,
): Promise<PageResult<SharedEntry>> {
  return request(`/shared/connections/${connectionId}/entries?page=${page}&size=20`)
}

export function getSharedBalance(connectionId: string, month: string): Promise<SharedBalance> {
  return request(`/shared/connections/${connectionId}/balance?month=${month}`)
}

export function saveSharedExpense(
  connectionId: string,
  input: SharedExpenseInput,
  id?: string,
): Promise<SharedEntry> {
  const base = `/shared/connections/${connectionId}/expenses`
  return request(id ? `${base}/${id}` : base, id ? 'PUT' : 'POST', input)
}

export function createSettlement(
  connectionId: string,
  amountCents: number,
  date: string,
  note: string,
): Promise<SharedEntry> {
  return request(`/shared/connections/${connectionId}/settlements`, 'POST', {
    amountCents,
    date,
    note,
  })
}

export function deleteSharedEntry(connectionId: string, entry: SharedEntry): Promise<void> {
  return request(
    `/shared/connections/${connectionId}/entries/${entry.id}?version=${entry.version}`,
    'DELETE',
  )
}

export function forgotPassword(email: string): Promise<{ message: string }> {
  return request('/auth/forgot-password', 'POST', { email })
}

export async function resetPassword(token: string, password: string): Promise<{ message: string }> {
  const result = await request<{ message: string }>('/auth/reset-password', 'POST', {
    token,
    password,
  })
  csrfToken = null
  return result
}

export async function login(email: string, password: string): Promise<User> {
  const user = await request<User>('/auth/login', 'POST', { email, password })
  // Spring cambia la sessione dopo il login: il prossimo salvataggio userà un token nuovo.
  csrfToken = null
  return user
}

export async function logout(): Promise<void> {
  await request<void>('/auth/logout', 'POST')
  csrfToken = null
}

export function getCategories(): Promise<Category[]> {
  return request('/categories')
}

export function createCategory(input: CategoryInput): Promise<Category> {
  return request('/categories', 'POST', input)
}

export function updateCategory(id: string, input: CategoryInput): Promise<Category> {
  return request(`/categories/${id}`, 'PUT', input)
}

export function deleteCategory(category: Category, replacementId: string): Promise<void> {
  const parameters = new URLSearchParams({ version: String(category.version) })
  if (replacementId) parameters.set('replacementId', replacementId)
  return request(`/categories/${category.id}?${parameters}`, 'DELETE')
}

export function getBudget(month: string): Promise<MonthlyBudget> {
  return request(`/budgets/${month}`)
}

export function saveBudget(month: string, budget: BudgetInput): Promise<MonthlyBudget> {
  return request(`/budgets/${month}`, 'PUT', budget)
}

export function getSummary(month: string): Promise<Summary> {
  return request(`/summary?month=${month}`)
}

export function getExpenses(
  month: string,
  page = 0,
  search = '',
  categoryId = '',
  size = 10,
): Promise<PageResult<Expense>> {
  const parameters = new URLSearchParams({
    month,
    page: String(page),
    size: String(size),
  })

  if (search.trim()) parameters.set('search', search.trim())
  if (categoryId) parameters.set('categoryId', categoryId)

  return request(`/expenses?${parameters}`)
}

export function createExpense(expense: ExpenseInput): Promise<Expense> {
  return request('/expenses', 'POST', expense)
}

export function updateExpense(id: string, expense: ExpenseInput): Promise<Expense> {
  return request(`/expenses/${id}`, 'PUT', expense)
}

export function deleteExpense(expense: Expense): Promise<void> {
  return request(`/expenses/${expense.id}?version=${expense.version}`, 'DELETE')
}

export function getSavings(page = 0): Promise<PageResult<SavingMovement>> {
  return request(`/savings?page=${page}&size=10`)
}

export function createSaving(movement: SavingInput): Promise<SavingMovement> {
  return request('/savings', 'POST', movement)
}

export function getRecurringExpenses(month: string): Promise<RecurringExpense[]> {
  return request(`/recurring-expenses?month=${month}`)
}

export function createRecurringExpense(input: RecurringInput): Promise<RecurringExpense> {
  return request('/recurring-expenses', 'POST', input)
}

export function updateRecurringExpense(
  id: string,
  input: RecurringInput,
): Promise<RecurringExpense> {
  return request(`/recurring-expenses/${id}`, 'PUT', input)
}
