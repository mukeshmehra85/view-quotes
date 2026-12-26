import { useEffect, useState } from 'react'
import { getAllRows, moveToApproved } from '../api/supabase'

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
      setRows((current) => {
        const nextRows = current.filter((row) => row.id !== id)
        onRecordCountChange(nextRows.length)
        return nextRows
      })
    } catch (moveError) {
      setError(moveError instanceof Error ? moveError.message : 'Could not move quote to approved.')
    } finally {
      setMovingId('')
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
              disabled={movingId === row.id}
              onClick={() => void handleMoveToApproved(row.id)}
            >
              {movingId === row.id ? 'Moving...' : 'Move to Approved'}
            </button>
          </article>
        ))}
      </div>
    </div>
  )
}
