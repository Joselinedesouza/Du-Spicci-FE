interface Props {
  page: number
  totalPages: number
  loading: boolean
  onChange: (page: number) => void
}

export default function PageNavigation({ page, totalPages, loading, onChange }: Props) {
  if (totalPages <= 1) return null

  return (
    <nav className="pagination" aria-label="Pagine dei risultati">
      <button
        type="button"
        className="button secondary"
        onClick={() => onChange(page - 1)}
        disabled={loading || page === 0}
      >
        Precedente
      </button>
      <span>
        Pagina {page + 1} di {totalPages}
      </span>
      <button
        type="button"
        className="button secondary"
        onClick={() => onChange(page + 1)}
        disabled={loading || page + 1 >= totalPages}
      >
        Successiva
      </button>
    </nav>
  )
}
