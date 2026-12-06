import { Link, useLocation } from 'react-router-dom'
import { BookOpen, LogIn, UserPlus } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import SEO from '../components/SEO'

// Le guide est réservé aux personnes inscrites et connectées.
// Tant que le visiteur n'est pas connecté, on affiche une invitation
// (et le code du guide n'est même pas téléchargé).
function GuideReserve({ children }) {
  const { utilisateur, chargement } = useAuth()
  const location = useLocation()

  if (chargement) {
    return <p style={{ color: 'var(--f-muted)' }}>Chargement…</p>
  }

  if (utilisateur) return children

  // Après connexion / inscription, on revient sur la page du guide demandée
  const retour = { retour: location.pathname }

  return (
    <div className="max-w-lg mx-auto mt-10 text-center rounded-2xl border p-8"
      style={{ background: 'var(--f-card)', borderColor: 'var(--f-border)' }}>
      <SEO titre="Le guide | PC Le Fumoir" url="/guide" noindex />
      <BookOpen size={40} className="mx-auto mb-4" style={{ color: 'var(--f-accent)' }} />
      <h1 className="text-2xl font-medium mb-3" style={{ color: 'var(--f-heading)' }}>Le guide du fumage</h1>
      <p className="text-sm mb-6" style={{ color: 'var(--f-text)' }}>
        Salage, fumage, affinage, conditionnement… Le guide pas à pas est réservé aux membres.
        L'inscription est gratuite.
      </p>
      <div className="flex flex-col sm:flex-row gap-3 justify-center">
        <Link to="/inscription" state={retour}
          className="inline-flex items-center justify-center gap-2 rounded-xl font-semibold px-5 py-3 text-sm"
          style={{ background: 'var(--f-accent)', color: 'var(--f-on-accent)' }}>
          <UserPlus size={17} /> Créer mon compte
        </Link>
        <Link to="/connexion" state={retour}
          className="inline-flex items-center justify-center gap-2 rounded-xl font-semibold px-5 py-3 text-sm border"
          style={{ background: 'var(--f-bg)', color: 'var(--f-heading)', borderColor: 'var(--f-border)' }}>
          <LogIn size={17} /> J'ai déjà un compte
        </Link>
      </div>
    </div>
  )
}

export default GuideReserve
