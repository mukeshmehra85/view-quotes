import LoginPage from './login'

export default function Home({ onLogin }: { onLogin: () => void }) {
  return (
    <section className="hero">
      <img className="hero-logo" src="/logo.PNG" alt="The Curious Mind logo" />
      <h1>Quote Manager</h1>
      <p>Manage quotes across Approved, Pending, and Posted views.</p>
      <LoginPage onLogin={onLogin} />
    </section>
  )
}
