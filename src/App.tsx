import { useEffect, useState } from 'react'
import Home from './pages/home'
import TabsPage from './pages/tabs'

type Tab = 'approved' | 'pending' | 'posted'

export default function App() {
  const [loggedIn, setLoggedIn] = useState(
    () => sessionStorage.getItem('curious-mind-auth') === 'true',
  )
  const [tab, setTab] = useState<Tab>(() => {
    const hash = window.location.hash.slice(1)
    return hash === 'pending' || hash === 'posted' ? hash : 'approved'
  })

  useEffect(() => {
    const applyTimeTheme = () => {
      const hour = new Date().getHours()
      const theme = hour >= 6 && hour < 18 ? 'light' : 'dark'
      document.documentElement.dataset.theme = theme
      document.documentElement.style.colorScheme = theme
    }

    applyTimeTheme()
    const themeTimer = window.setInterval(applyTimeTheme, 60_000)
    return () => window.clearInterval(themeTimer)
  }, [])

  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash.slice(1)
      if (hash === 'approved' || hash === 'pending' || hash === 'posted') setTab(hash)
    }
    window.addEventListener('hashchange', handleHashChange)
    return () => window.removeEventListener('hashchange', handleHashChange)
  }, [])

  const handleLogin = () => {
    sessionStorage.setItem('curious-mind-auth', 'true')
    setLoggedIn(true)
  }

  const handleLogout = () => {
    sessionStorage.removeItem('curious-mind-auth')
    setLoggedIn(false)
  }

  const handleTabChange = (nextTab: Tab) => {
    setTab(nextTab)
    window.location.hash = nextTab
  }

  return (
    <main className="app-shell">
      {!loggedIn ? (
        <Home onLogin={handleLogin} />
      ) : (
        <TabsPage activeTab={tab} onTabChange={handleTabChange} onLogout={handleLogout} />
      )}
    </main>
  )
}
