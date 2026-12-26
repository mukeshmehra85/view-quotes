import { useState } from 'react'
import ApprovedQuotes from '../components/ApprovedQuotes'
import PendingQuotes from '../components/PendingQuotes'
import PostedQuotes from '../components/PostedQuotes'
import logoUrl from '../../images/logo.PNG'

type Tab = 'approved' | 'pending' | 'posted'

export default function TabsPage({
  activeTab,
  onTabChange,
  onLogout,
}: {
  activeTab: Tab
  onTabChange: (tab: Tab) => void
  onLogout: () => void
}) {
  const [recordCounts, setRecordCounts] = useState<Record<Tab, number>>({
    approved: 0,
    pending: 0,
    posted: 0,
  })
  const setRecordCount = (tab: Tab, count: number) => {
    setRecordCounts((current) => {
      if (current[tab] === count) return current
      return { ...current, [tab]: count }
    })
  }

  return (
    <section className="tabs-card">
      <div className="tab-header">
        <div className="brand-heading">
          <img className="header-logo" src={logoUrl} alt="The Curious Mind" />
          <h1>Quote Manager</h1>
        </div>
        <button type="button" className="home-button" onClick={onLogout}>Sign out</button>
      </div>
      <nav className="tabs" aria-label="Quote categories">
        <button
          type="button"
          className={`tab-button ${activeTab === 'approved' ? 'active' : ''}`}
          aria-current={activeTab === 'approved' ? 'page' : undefined}
          onClick={() => onTabChange('approved')}
        >
          Approved Quotes
        </button>
        <button
          type="button"
          className={`tab-button ${activeTab === 'pending' ? 'active' : ''}`}
          aria-current={activeTab === 'pending' ? 'page' : undefined}
          onClick={() => onTabChange('pending')}
        >
          Pending Quotes
        </button>
        <button
          type="button"
          className={`tab-button ${activeTab === 'posted' ? 'active' : ''}`}
          aria-current={activeTab === 'posted' ? 'page' : undefined}
          onClick={() => onTabChange('posted')}
        >
          Posted Quotes
        </button>
      </nav>

      {activeTab === 'approved' && (
        <ApprovedQuotes
          recordCount={recordCounts.approved}
          onRecordCountChange={(count) => setRecordCount('approved', count)}
        />
      )}
      {activeTab === 'pending' && (
        <PendingQuotes
          recordCount={recordCounts.pending}
          onRecordCountChange={(count) => setRecordCount('pending', count)}
        />
      )}
      {activeTab === 'posted' && (
        <PostedQuotes
          recordCount={recordCounts.posted}
          onRecordCountChange={(count) => setRecordCount('posted', count)}
        />
      )}
    </section>
  )
}
