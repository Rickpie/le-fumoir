import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { useNavigate, useLocation, Link } from 'react-router-dom'
import SEO from '../components/SEO'
import { traduireErreurAuth } from '../utils/erreursAuth'
import { useAntiRobot } from '../hooks/useAntiRobot'

function Inscription() {
  const { sInscrire } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  // Page d'où l'on vient (ex. le guide) : on y retourne après connexion
  const retour = location.state?.retour
  const [chargement, setChargement] = useState(false)
  const [erreur, setErreur] = useState('')
  const [aConfirmer, setAConfirmer] = useState(false)
  const [visible, setVisible] = useState(false)
  const { piege, estRobot } = useAntiRobot()
  const [form, setForm] = useState({
    email: '',
    motDePasse: '',
    prenom: '',
    nom: '',
    adresse: '',
    code_postal: '',
    telephone: '',
  })

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setErreur('')
    if (estRobot()) return setErreur('Merci de patienter quelques secondes avant de valider le formulaire.')
    setChargement(true)
    const { error, aConfirmer: confirmationEmail } = await sInscrire(form.email.trim(), form.motDePasse, {
      prenom: form.prenom.trim(),
      nom: form.nom.trim(),
      adresse: form.adresse.trim(),
      code_postal: form.code_postal.trim(),
      telephone: form.telephone.trim(),
    })
    if (error) {
      setErreur(traduireErreurAuth(error))
    } else if (confirmationEmail) {
      setAConfirmer(true)
    } else {
      navigate(retour || '/')
    }
    setChargement(false)
  }

  const inputStyle = { borderColor: 'var(--f-border)', background: 'var(--f-bg)', color: 'var(--f-heading)' }
  const labelStyle = { color: 'var(--f-text)' }

  if (aConfirmer) return (
    <div className="max-w-md mx-auto mt-10 text-center rounded-xl border p-6" style={{ background: 'var(--f-card)', borderColor: 'var(--f-border)' }}>
      <SEO titre="Créer un compte — PC Le Fumoir" noindex />
      <p className="text-3xl mb-3">✉️</p>
      <h1 className="text-xl font-medium mb-2" style={{ color: 'var(--f-heading)' }}>Plus qu'une étape</h1>
      <p className="text-sm" style={{ color: 'var(--f-text)' }}>
        Un email de confirmation vient d'être envoyé à <strong>{form.email.trim()}</strong>. Cliquez sur le lien qu'il contient, puis connectez-vous.
      </p>
    </div>
  )

  return (
    <div className="max-w-md mx-auto mt-10">
      <SEO titre="Créer un compte — PC Le Fumoir" noindex />
      <h1 className="text-2xl font-medium mb-6" style={{ color: 'var(--f-heading)' }}>Créer un compte</h1>

      {erreur && (
        <div className="mb-4 p-3 rounded-lg text-sm" style={{ background: 'color-mix(in srgb, var(--f-danger) 15%, transparent)', color: 'var(--f-danger)', border: '1px solid color-mix(in srgb, var(--f-danger) 30%, transparent)' }}>
          {erreur}
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-4" style={{ position: 'relative' }}>
        {piege}
        <div className="flex gap-3">
          <div className="flex-1">
            <label htmlFor="inscription-prenom" className="block text-sm mb-1 font-medium" style={labelStyle}>Prénom</label>
            <input id="inscription-prenom" name="prenom" value={form.prenom} onChange={handleChange} required maxLength={60}
              className="w-full px-3 py-2 rounded-lg border text-sm outline-none" style={inputStyle} />
          </div>
          <div className="flex-1">
            <label htmlFor="inscription-nom" className="block text-sm mb-1 font-medium" style={labelStyle}>Nom</label>
            <input id="inscription-nom" name="nom" value={form.nom} onChange={handleChange} required maxLength={60}
              className="w-full px-3 py-2 rounded-lg border text-sm outline-none" style={inputStyle} />
          </div>
        </div>

        <div>
          <label htmlFor="inscription-email" className="block text-sm mb-1 font-medium" style={labelStyle}>Email</label>
          <input id="inscription-email" name="email" type="email" value={form.email} onChange={handleChange} required maxLength={200}
            className="w-full px-3 py-2 rounded-lg border text-sm outline-none" style={inputStyle} />
        </div>

        <div>
          <label htmlFor="inscription-mot-de-passe" className="block text-sm mb-1 font-medium" style={labelStyle}>Mot de passe</label>
          <div className="relative">
            <input id="inscription-mot-de-passe" name="motDePasse" type={visible ? 'text' : 'password'} value={form.motDePasse} onChange={handleChange} required minLength={8} maxLength={72} placeholder="8 caractères minimum"
              className="w-full px-3 py-2 rounded-lg border text-sm outline-none pr-10" style={inputStyle} />
            <button type="button" onClick={() => setVisible(v => !v)} tabIndex={-1}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-xs"
              style={{ color: 'var(--f-muted)', background: 'none', border: 'none', cursor: 'pointer' }}>
              {visible ? 'Masquer' : 'Afficher'}
            </button>
          </div>
        </div>

        <div>
          <label htmlFor="inscription-adresse" className="block text-sm mb-1 font-medium" style={labelStyle}>Adresse</label>
          <input id="inscription-adresse" name="adresse" value={form.adresse} onChange={handleChange} required maxLength={200}
            className="w-full px-3 py-2 rounded-lg border text-sm outline-none" style={inputStyle} />
        </div>

        <div className="flex gap-3">
          <div className="flex-1">
            <label htmlFor="inscription-code-postal" className="block text-sm mb-1 font-medium" style={labelStyle}>Code postal</label>
            <input id="inscription-code-postal" name="code_postal" inputMode="numeric" pattern="[0-9]{5}" title="5 chiffres" value={form.code_postal} onChange={handleChange} required maxLength={10}
              className="w-full px-3 py-2 rounded-lg border text-sm outline-none" style={inputStyle} />
          </div>
          <div className="flex-1">
            <label htmlFor="inscription-telephone" className="block text-sm mb-1 font-medium" style={labelStyle}>Téléphone</label>
            <input id="inscription-telephone" name="telephone" type="tel" value={form.telephone} onChange={handleChange} maxLength={20}
              className="w-full px-3 py-2 rounded-lg border text-sm outline-none" style={inputStyle} />
          </div>
        </div>

        <button
          type="submit"
          disabled={chargement}
          className="py-2 px-4 rounded-lg text-sm font-semibold transition-opacity"
          style={{ background: 'var(--f-accent)', color: 'var(--f-on-accent)', opacity: chargement ? 0.6 : 1 }}
        >
          {chargement ? 'Inscription…' : 'Créer mon compte'}
        </button>
      </form>

      <p className="mt-4 text-sm" style={{ color: 'var(--f-text)' }}>
        Déjà un compte ?{' '}
        <Link to="/connexion" state={retour ? { retour } : undefined} style={{ color: 'var(--f-accent)', fontWeight: 500 }}>Se connecter</Link>
      </p>
    </div>
  )
}

export default Inscription
