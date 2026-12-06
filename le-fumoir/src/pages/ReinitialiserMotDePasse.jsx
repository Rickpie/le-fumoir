import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../supabase'
import { traduireErreurAuth } from '../utils/erreursAuth'
import SEO from '../components/SEO'

function ReinitialiserMotDePasse() {
  const [motDePasse, setMotDePasse] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [envoi, setEnvoi] = useState(false)
  const [erreur, setErreur] = useState('')
  const [succes, setSucces] = useState(false)
  const navigate = useNavigate()

  // État du lien reçu par mail : 'verification' → 'pret' ou 'invalide'
  const [lien, setLien] = useState('verification')
  // Jeton du lien (?token_hash=...), lu une seule fois à l'arrivée sur la page
  const [tokenHash, setTokenHash] = useState(() => new URLSearchParams(window.location.search).get('token_hash'))

  useEffect(() => {
    let annule = false
    async function verifierLien() {
      const params = new URLSearchParams(window.location.search)
      const hash = new URLSearchParams(window.location.hash.slice(1))

      // Nouveau format de lien (?token_hash=...) : on NE valide PAS le jeton ici.
      // Les antivirus de messagerie (Outlook/Hotmail) ouvrent le lien et exécutent
      // la page avant l'utilisateur : le jeton (à usage unique) serait grillé.
      // Il est validé seulement à l'envoi du formulaire, ce qu'un robot ne fait pas.
      if (tokenHash) {
        if (!annule) setLien('pret')
        return
      }
      if (hash.get('error') || params.get('error')) {
        if (!annule) setLien('invalide')
        return
      }
      // Ancien format de lien : la session est créée automatiquement par Supabase
      const { data: { session } } = await supabase.auth.getSession()
      if (!annule) setLien(session ? 'pret' : 'invalide')
    }
    verifierLien()
    return () => { annule = true }
    // une seule fois, à l'arrivée sur la page
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!succes) return
    const t = setTimeout(() => navigate('/'), 2000)
    return () => clearTimeout(t)
  }, [succes, navigate])

  async function handleSubmit(e) {
    e.preventDefault()
    setErreur('')

    if (motDePasse !== confirmation) {
      setErreur('Les mots de passe ne correspondent pas.')
      return
    }
    if (motDePasse.length < 8) {
      setErreur('Le mot de passe doit contenir au moins 8 caractères.')
      return
    }

    setEnvoi(true)
    if (tokenHash) {
      const { error: erreurLien } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: 'recovery' })
      if (erreurLien) {
        setEnvoi(false)
        setLien('invalide')
        return
      }
      setTokenHash(null) // jeton consommé : un nouvel essai réutilise la session créée
    }
    const { error } = await supabase.auth.updateUser({ password: motDePasse })
    setEnvoi(false)

    if (error) {
      setErreur(traduireErreurAuth(error))
    } else {
      setSucces(true)
    }
  }

  const inputStyle = { borderColor: 'var(--f-border)', background: 'var(--f-bg)', color: 'var(--f-heading)' }

  return (
    <div className="max-w-md mx-auto">
      <SEO titre="Nouveau mot de passe — PC Le Fumoir" noindex />
      <h1 className="text-2xl font-medium mb-6" style={{ color: 'var(--f-heading)' }}>Nouveau mot de passe</h1>

      {lien === 'verification' && !succes ? (
        <p className="text-sm" style={{ color: 'var(--f-text)' }}>Vérification du lien…</p>
      ) : lien === 'invalide' && !succes ? (
        <div className="rounded-xl border p-4 flex flex-col gap-3" style={{ background: 'var(--f-card)', borderColor: 'var(--f-border)' }}>
          <p className="text-sm" style={{ color: 'var(--f-danger)' }}>
            Ce lien n'est plus valable (déjà utilisé ou expiré).
          </p>
          <Link to="/mot-de-passe-oublie" className="text-sm font-semibold" style={{ color: 'var(--f-accent)' }}>
            Demander un nouveau lien →
          </Link>
        </div>
      ) : succes ? (
        <div className="text-center py-10 rounded-xl" style={{ background: 'color-mix(in srgb, var(--f-success) 15%, transparent)', border: '1px solid color-mix(in srgb, var(--f-success) 30%, transparent)' }}>
          <p className="text-3xl mb-3">✓</p>
          <p className="text-sm" style={{ color: 'var(--f-success)' }}>Mot de passe mis à jour ! Redirection…</p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="rounded-xl border p-4 flex flex-col gap-3" style={{ background: 'var(--f-card)', borderColor: 'var(--f-border)' }}>
          <div>
            <label htmlFor="reinitialisermotdepasse-nouveau-mot-de-passe" className="block text-xs mb-1 font-medium" style={{ color: 'var(--f-text)' }}>Nouveau mot de passe</label>
            <input id="reinitialisermotdepasse-nouveau-mot-de-passe" type="password" value={motDePasse} onChange={e => setMotDePasse(e.target.value)} required
              className="w-full px-3 py-2 rounded-lg border text-sm outline-none" style={inputStyle} />
          </div>

          <div>
            <label htmlFor="reinitialisermotdepasse-confirmer-le-mot-de-passe" className="block text-xs mb-1 font-medium" style={{ color: 'var(--f-text)' }}>Confirmer le mot de passe</label>
            <input id="reinitialisermotdepasse-confirmer-le-mot-de-passe" type="password" value={confirmation} onChange={e => setConfirmation(e.target.value)} required
              className="w-full px-3 py-2 rounded-lg border text-sm outline-none" style={inputStyle} />
          </div>

          {erreur && <p className="text-xs" style={{ color: 'var(--f-danger)' }}>{erreur}</p>}

          <button type="submit" disabled={envoi}
            className="px-4 py-2 rounded-lg text-sm font-semibold self-start transition-opacity"
            style={{ background: 'var(--f-accent)', color: 'var(--f-on-accent)', opacity: envoi ? 0.6 : 1 }}>
            {envoi ? 'Mise à jour…' : 'Mettre à jour le mot de passe'}
          </button>
        </form>
      )}
    </div>
  )
}

export default ReinitialiserMotDePasse
