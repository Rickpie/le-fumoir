import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { useNavigate, useLocation, Link } from 'react-router-dom'
import SEO from '../components/SEO'
import { traduireErreurAuth } from '../utils/erreursAuth'

const MESSAGE_BANNI = 'Ce compte a été suspendu. Pour en savoir plus, écrivez-nous via la page « Nous contacter ».'

function Connexion() {
  const { seConnecter } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  // Page d'où l'on vient (ex. le guide) : on y retourne après connexion
  const retour = location.state?.retour
  const [email, setEmail] = useState('')
  const [motDePasse, setMotDePasse] = useState('')
  const [visible, setVisible] = useState(false)
  const [erreur, setErreur] = useState(location.state?.banni ? MESSAGE_BANNI : '')
  // Compte suspendu détecté alors que la page est déjà ouverte
  useEffect(() => { if (location.state?.banni) setErreur(MESSAGE_BANNI) }, [location.state])
  const [chargement, setChargement] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setChargement(true)
    setErreur('')
    const { error } = await seConnecter(email, motDePasse)
    if (error) {
      setErreur(error.banni ? MESSAGE_BANNI : traduireErreurAuth(error))
    } else {
      navigate(retour || '/')
    }
    setChargement(false)
  }

  const inputStyle = { borderColor: 'var(--f-border)', background: 'var(--f-bg)', color: 'var(--f-heading)' }

  return (
    <div className="max-w-md mx-auto mt-10">
      <SEO titre="Connexion — PC Le Fumoir" noindex />
      <h1 className="text-2xl font-medium mb-6" style={{ color: 'var(--f-heading)' }}>Connexion</h1>

      {erreur && (
        <div className="mb-4 p-3 rounded-lg text-sm" style={{ background: 'color-mix(in srgb, var(--f-danger) 15%, transparent)', color: 'var(--f-danger)', border: '1px solid color-mix(in srgb, var(--f-danger) 30%, transparent)' }}>
          {erreur}
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div>
          <label htmlFor="connexion-email" className="block text-sm mb-1 font-medium" style={{ color: 'var(--f-text)' }}>Email</label>
          <input id="connexion-email" type="email" value={email} onChange={e => setEmail(e.target.value)} required
            className="w-full px-3 py-2 rounded-lg border text-sm outline-none" style={inputStyle} />
        </div>

        <div>
          <label htmlFor="connexion-mot-de-passe" className="block text-sm mb-1 font-medium" style={{ color: 'var(--f-text)' }}>Mot de passe</label>
          <div className="relative">
            <input id="connexion-mot-de-passe" type={visible ? 'text' : 'password'} value={motDePasse} onChange={e => setMotDePasse(e.target.value)} required
              className="w-full px-3 py-2 rounded-lg border text-sm outline-none pr-10" style={inputStyle} />
            <button type="button" onClick={() => setVisible(v => !v)} tabIndex={-1}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-xs"
              style={{ color: 'var(--f-muted)', background: 'none', border: 'none', cursor: 'pointer' }}>
              {visible ? 'Masquer' : 'Afficher'}
            </button>
          </div>
        </div>

        <button type="submit" disabled={chargement}
          className="py-2 px-4 rounded-lg text-sm font-semibold transition-opacity"
          style={{ background: 'var(--f-accent)', color: 'var(--f-on-accent)', opacity: chargement ? 0.6 : 1 }}>
          {chargement ? 'Connexion…' : 'Se connecter'}
        </button>

        <Link to="/mot-de-passe-oublie" className="text-xs text-center" style={{ color: 'var(--f-text)' }}>
          Mot de passe oublié ?
        </Link>
      </form>

      <p className="mt-4 text-sm" style={{ color: 'var(--f-text)' }}>
        Pas encore de compte ?{' '}
        <Link to="/inscription" state={retour ? { retour } : undefined} style={{ color: 'var(--f-accent)', fontWeight: 500 }}>S'inscrire</Link>
      </p>
    </div>
  )
}

export default Connexion
