import { useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../supabase'
import { traduireErreurAuth } from '../utils/erreursAuth'
import SEO from '../components/SEO'

function MotDePasseOublie() {
  const [email, setEmail] = useState('')
  const [envoi, setEnvoi] = useState(false)
  const [envoye, setEnvoye] = useState(false)
  const [erreur, setErreur] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    setEnvoi(true)
    setErreur('')

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reinitialiser-mot-de-passe`,
    })

    // Supabase renvoie parfois une erreur vide ("{}") alors que le mail part bien
    // (délai d'envoi trop long côté serveur mail) : on la traite comme un succès.
    const message = error?.message && error.message !== '{}' ? error.message : ''
    if (error && message && error.status !== 504) {
      setErreur(traduireErreurAuth(error))
    } else {
      setEnvoye(true)
    }
    setEnvoi(false)
  }

  const inputStyle = { borderColor: 'var(--f-border)', background: 'var(--f-bg)', color: 'var(--f-heading)' }

  return (
    <div className="max-w-md mx-auto">
      <SEO titre="Mot de passe oublié — PC Le Fumoir" noindex />
      <h1 className="text-2xl font-medium mb-6" style={{ color: 'var(--f-heading)' }}>Mot de passe oublié</h1>

      {envoye ? (
        <div className="text-center py-10 rounded-xl" style={{ background: 'color-mix(in srgb, var(--f-success) 15%, transparent)', border: '1px solid color-mix(in srgb, var(--f-success) 30%, transparent)' }}>
          <p className="text-3xl mb-3">✓</p>
          <p className="text-sm" style={{ color: 'var(--f-success)' }}>
            Un email avec un lien de réinitialisation a été envoyé à {email}.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="rounded-xl border p-4 flex flex-col gap-3" style={{ background: 'var(--f-card)', borderColor: 'var(--f-border)' }}>
          <p className="text-sm" style={{ color: 'var(--f-text)' }}>
            Entrez votre email, vous recevrez un lien pour définir un nouveau mot de passe.
          </p>

          <div>
            <label htmlFor="motdepasseoublie-email" className="block text-xs mb-1 font-medium" style={{ color: 'var(--f-text)' }}>Email</label>
            <input id="motdepasseoublie-email" type="email" value={email} onChange={e => setEmail(e.target.value)} required
              className="w-full px-3 py-2 rounded-lg border text-sm outline-none" style={inputStyle} />
          </div>

          {erreur && <p className="text-xs" style={{ color: 'var(--f-danger)' }}>{erreur}</p>}

          <button type="submit" disabled={envoi}
            className="px-4 py-2 rounded-lg text-sm font-semibold self-start transition-opacity"
            style={{ background: 'var(--f-accent)', color: 'var(--f-on-accent)', opacity: envoi ? 0.6 : 1 }}>
            {envoi ? 'Envoi…' : 'Envoyer le lien'}
          </button>

          <Link to="/connexion" className="text-xs text-center mt-2" style={{ color: 'var(--f-text)' }}>
            ← Retour à la connexion
          </Link>
        </form>
      )}
    </div>
  )
}

export default MotDePasseOublie
