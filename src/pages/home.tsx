import LoginPage from './login'
import logoUrl from '../../images/logo.PNG'

export default function Home({ onLogin }: { onLogin: () => void }) {
  return (
    <section className="hero">
      <img className="hero-logo" src={logoUrl} alt="The Curious Mind logo" />
      <h1>Quote Manager</h1>
      <p>Manage quotes across Approved, Pending, and Posted views.</p>
      <LoginPage onLogin={onLogin} />
    </section>
  )
}
