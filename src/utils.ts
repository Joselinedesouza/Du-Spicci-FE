const euroFormatter = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' })

export function formatMoney(cents: number): string {
  return euroFormatter.format(cents / 100)
}

export function amountForInput(cents: number): string {
  return (cents / 100).toFixed(2).replace('.', ',')
}

export function parseAmount(value: string): number {
  const text = value.trim()

  if (!/^\d+([,.]\d{1,2})?$/.test(text)) {
    throw new Error(
      'Inserisci un importo valido, per esempio 12,50. Non usare separatori delle migliaia.',
    )
  }

  const cents = Math.round(Number(text.replace(',', '.')) * 100)

  if (!Number.isSafeInteger(cents) || cents > 100000000000) {
    throw new Error('L’importo è troppo elevato.')
  }

  return cents
}

export function today(): string {
  const date = new Date()
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function formatMonth(month: string): string {
  return new Date(`${month}-01T12:00:00`).toLocaleDateString('it-IT', {
    month: 'long',
    year: 'numeric',
  })
}

export function formatDate(date: string): string {
  return new Date(`${date}T12:00:00`).toLocaleDateString('it-IT', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export function changeMonth(month: string, difference: number): string {
  const date = new Date(`${month}-01T12:00:00`)
  date.setMonth(date.getMonth() + difference)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

export function defaultDate(month: string): string {
  return today().startsWith(month) ? today() : `${month}-01`
}

export function lastDateOfMonth(month: string): string {
  const [year, monthNumber] = month.split('-').map(Number)
  const day = new Date(year, monthNumber, 0).getDate()
  return `${month}-${String(day).padStart(2, '0')}`
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Si è verificato un errore. Riprova.'
}
