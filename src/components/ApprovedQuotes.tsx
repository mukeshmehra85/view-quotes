import { useEffect, useState } from 'react'
import { getAllRows } from '../api/supabase'

type QuoteRow = { id: string; title: string; body: string; caption: string; status: string; url: string; hashtags: string[] }

export default function ApprovedQuotes({
  recordCount,
  onRecordCountChange,
}: {
  recordCount: number
  onRecordCountChange: (count: number) => void
}) {
  const [rows, setRows] = useState<QuoteRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchRows = async () => {
    setLoading(true)
    setError('')
    try {
      const data = await getAllRows('quotes')
      const mappedRows = data.map((row) => {
        const payload = row.payload && typeof row.payload === 'object'
          ? row.payload as Record<string, unknown>
          : {}
        return {
          id: String(row.id ?? ''),
          title: String(payload.title ?? row.title ?? 'Untitled'),
          body: String(payload.body ?? payload.content ?? row.content ?? ''),
          caption: String(payload.caption ?? ''),
          status: String(payload.status ?? row.status ?? 'approved'),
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
      setError(fetchError instanceof Error ? fetchError.message : 'Could not load approved quotes.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void fetchRows()
  }, [])

  return (
    <div>
      <h1 className="tab-heading">Approved Quotes <span className="record-count">{recordCount} records</span></h1>
      {loading && <p>Loading...</p>}
      {error && <p className="error" role="alert">{error}</p>}
      {!loading && !error && rows.length === 0 && <p>No approved quotes yet.</p>}
      <div className="quote-grid">
        {rows.map((row) => (
          <article className="quote-card" key={row.id}>
            <h2>{row.title}</h2>
            {row.body && <p>{row.body}</p>}
            {row.caption && <p>{row.caption}</p>}
            <div className="quote-meta">Status: {row.status} · ID: {row.id}</div>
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
          </article>
        ))}
      </div>
    </div>
  )
}
