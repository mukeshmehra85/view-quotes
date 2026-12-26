import { useEffect, useState } from 'react'
import { deletePendingQuote, getAllRows, moveToApproved } from '../api/supabase'

type QuoteRow = { id: string; title: string; body: string; caption: string; url: string; hashtags: string[] }

export default function PendingQuotes({
  recordCount,
  onRecordCountChange,
}: {
  recordCount: number
  onRecordCountChange: (count: number) => void
}) {
  const [rows, setRows] = useState<QuoteRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [movingId, setMovingId] = useState('')
  const [deletingId, setDeletingId] = useState('')

  const fetchRows = async () => {
    setLoading(true)
    setError('')
    try {
      const data = await getAllRows('fresh_quotes')
      const mappedRows = data.map((row) => {
        const payload = row.payload && typeof row.payload === 'object'
          ? row.payload as Record<string, unknown>
          : {}
        return {
          id: String(row.id ?? ''),
          title: String(payload.title ?? row.title ?? 'Untitled'),
          body: String(payload.body ?? payload.content ?? row.content ?? ''),
          caption: String(payload.caption ?? ''),
          url: String(payload.url ?? ''),
          hashtags: Array.isArray(payload.hashtags)
            ? payload.hashtags.map((tag) => String(tag)).filter(Boolean)
            : typeof payload.hashtags === 'string'
              ? payload.hashtags.split(',').map((tag) => tag.trim()).filter(Boolean)
              : [],
        }
      })
      setRows(mappedRows)
      onRecordCountChange(mappedRows.length)
    } catch (fetchError) {
      setError(fetchError instanceof Error ? fetchError.message : 'Could not load pending quotes.')
    } finally {
      setLoading(false)
    }
  }

  const handleMoveToApproved = async (id: string) => {
    setMovingId(id)
    setError('')
    try {
      await moveToApproved(id)
      let nextCount = 0
      setRows((current) => {
        const nextRows = current.filter((row) => row.id !== id)
        nextCount = nextRows.length
        return nextRows
      })
      onRecordCountChange(nextCount)
    } catch (moveError) {
      setError(moveError instanceof Error ? moveError.message : 'Could not move quote to approved.')
    } finally {
      setMovingId('')
    }
  }

  const handleDeleteQuote = async (id: string) => {
    const confirmed = window.confirm('Are you sure you want to delete this quote?')
    if (!confirmed) return

    setDeletingId(id)
    setError('')
    try {
      await deletePendingQuote(id)
      let nextCount = 0
      setRows((current) => {
        const nextRows = current.filter((row) => row.id !== id)
        nextCount = nextRows.length
        return nextRows
      })
      onRecordCountChange(nextCount)
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'Could not delete quote.')
    } finally {
      setDeletingId('')
    }
  }

  useEffect(() => {
    void fetchRows()
  }, [])

  return (
    <div>
      <h1 className="tab-heading">Pending Quotes <span className="record-count">{recordCount} records</span></h1>
      {loading && <p>Loading...</p>}
      {error && <p className="error" role="alert">{error}</p>}
      {!loading && !error && rows.length === 0 && <p>No pending quotes yet.</p>}
      <div className="quote-grid">
        {rows.map((row) => (
          <article className="quote-card" key={row.id}>
            <h2>{row.title}</h2>
            {row.body && <p>{row.body}</p>}
            {row.caption && <p>{row.caption}</p>}
            <div className="quote-meta">ID: {row.id}</div>
            {row.hashtags.length > 0 && (
              <div className="quote-meta hashtag-list" aria-label="Hashtags">
                {row.hashtags.map((tag) => (
                  <span className="hashtag" key={tag}>{tag.startsWith('#') ? tag : `#${tag}`}</span>
                ))}
              </div>
            )}
            {/^https?:\/\//i.test(row.url) && (
              <a
                className="view-image-link"
                href={row.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                View Image
              </a>
            )}
            <button
              type="button"
              className="approve-button"
              disabled={movingId === row.id || deletingId === row.id}
              onClick={() => void handleMoveToApproved(row.id)}
            >
              {movingId === row.id ? 'Moving...' : 'Move to Approved'}
            </button>
            <button
              type="button"
              className="delete-button"
              disabled={movingId === row.id || deletingId === row.id}
              onClick={() => void handleDeleteQuote(row.id)}
            >
              {deletingId === row.id ? 'Deleting...' : 'Delete Quote'}
            </button>
          </article>
        ))}
      </div>
    </div>
  )
}
