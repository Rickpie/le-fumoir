import { useNavigate } from 'react-router-dom'
import SEO from '../components/SEO'

function NotFound() {
  const navigate = useNavigate()
  return (
    <div className="max-w-lg mx-auto text-center py-24">
      <SEO titre="Page introuvable — PC Le Fumoir" noindex />
      <p className="text-8xl font-bold mb-4" style={{ color: 'var(--f-border)' }}>404</p>
      <h1 className="text-2xl font-medium mb-3" style={{ color: 'var(--f-heading)' }}>Page introuvable</h1>
      <p className="text-sm mb-8" style={{ color: 'var(--f-text)' }}>
        Cette page n'existe pas ou a été déplacée.
      </p>
      <div className="flex gap-3 justify-center">
        <button onClick={() => navigate(-1)}
          className="px-4 py-2 rounded-lg text-sm font-semibold"
          style={{ background: 'var(--f-card)', color: 'var(--f-text)', border: '1px solid var(--f-border)' }}>
          ← Retour
        </button>
        <button onClick={() => navigate('/')}
          className="px-4 py-2 rounded-lg text-sm font-semibold"
          style={{ background: 'var(--f-accent)', color: 'var(--f-on-accent)' }}>
          Accueil
        </button>
      </div>
    </div>
  )
}

export default NotFound
