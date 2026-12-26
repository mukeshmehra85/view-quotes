import { useState } from 'react'

const DEFAULT_PASSWORD = 'CuriousMind@14'

export default function LoginPage({ onLogin }: { onLogin: () => void }) {
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (password.toLocaleLowerCase() === DEFAULT_PASSWORD.toLocaleLowerCase()) {
      setError('')
      setPassword('')
      onLogin()
      return
    }
    setError('Invalid password.')
  }

  return (
    <div className="login-card">
      <h2>Access Quote Manager</h2>
      <form onSubmit={handleSubmit}>
        <label htmlFor="password">Password</label>
        <input
          id="password"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="Enter password"
          autoComplete="current-password"
          autoFocus
        />
        {error && <p className="error" role="alert">{error}</p>}
        <button type="submit">Sign in</button>
      </form>
    </div>
  )
}
