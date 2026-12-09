import { useEffect, useState } from 'react'
import { supabase } from '../supabase'
import SEO from '../components/SEO'
import { useAntiRobot } from '../hooks/useAntiRobot'

// Même règle que la base (supabase/migrations/20261209_contact_sans_liens.sql) : une adresse e-mail reste acceptée
const CONTIENT_UN_LIEN = /(https?:\/\/|www\.|[a-z0-9-]+\.[a-z]{2,}\/)/i
const MESSAGE_LIEN = "Par sécurité, les liens ne sont pas acceptés : retirez l'adresse web de votre message (vous pouvez la décrire avec des mots)."

function Contact() {
  const [emailContact, setEmailContact] = useState('')
  const [chargement, setChargement] = useState(true)

  const [nom, setNom] = useState('')
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [envoi, setEnvoi] = useState(false)
  const [envoye, setEnvoye] = useState(false)
  const [erreur, setErreur] = useState('')
  const { piege, estRobot } = useAntiRobot()

  async function chargerPage() {
    const { data } = await supabase.from('contact_page').select('email_contact').limit(1).single()
    if (data) setEmailContact(data.email_contact || '')
    setChargement(false)
  }

  useEffect(() => { chargerPage() }, [])

  async function envoyerMessage(e) {
    e.preventDefault()
    setErreur('')
    // Robot détecté : on fait comme si tout allait bien, sans rien enregistrer
    if (estRobot()) { setEnvoye(true); return }
    // Pas de lien : c'est ainsi qu'arrivent les arnaques (« document partagé » piégé)
    if (CONTIENT_UN_LIEN.test(`${nom} ${message}`)) { setErreur(MESSAGE_LIEN); return }
    setEnvoi(true)
    const { error } = await supabase.from('messages_contact').insert({ nom: nom.trim(), email: email.trim(), message: message.trim() })
    setEnvoi(false)
    if (error) {
      setErreur(/trop de messages/i.test(error.message)
        ? 'Trop de messages envoyés depuis cette adresse : réessayez dans une heure.'
        : /liens interdits/i.test(error.message)
        ? MESSAGE_LIEN
        : "Le message n'a pas pu être envoyé. Réessayez, ou écrivez-nous directement par e-mail.")
      return
    }
    setEnvoye(true)
    setNom('')
    setEmail('')
    setMessage('')
  }

  if (chargement) return (
    <div className="flex items-center justify-center h-40">
      <p style={{ color: 'var(--f-text)' }}>Chargement…</p>
    </div>
  )

  const inputStyle = { background: 'var(--f-bg)', borderColor: 'var(--f-border)', color: 'var(--f-heading)' }

  return (
    <div className="max-w-2xl mx-auto">
      <SEO titre="Nous contacter — PC Le Fumoir" description="Contactez PC Le Fumoir pour vos questions sur nos produits artisanaux ou vos commandes." />
      <h1 className="text-2xl font-medium mb-6" style={{ color: 'var(--f-heading)' }}>Nous contacter</h1>

      {emailContact && (
        <div className="rounded-2xl border p-5 mb-6 flex items-center gap-3"
          style={{ background: 'var(--f-card)', borderColor: 'var(--f-border)' }}>
          <span className="text-xl">📧</span>
          <p className="text-sm" style={{ color: 'var(--f-text)' }}>
            Vous pouvez nous écrire directement à{' '}
            <a href={`mailto:${emailContact}`} className="font-medium" style={{ color: 'var(--f-accent)' }}>
              {emailContact}
            </a>
          </p>
        </div>
      )}

      {envoye ? (
        <div className="text-center py-10 rounded-xl" style={{ background: 'color-mix(in srgb, var(--f-success) 15%, transparent)', border: '1px solid color-mix(in srgb, var(--f-success) 30%, transparent)' }}>
          <p className="text-3xl mb-3">✓</p>
          <p className="text-sm" style={{ color: 'var(--f-success)' }}>Votre message a bien été envoyé. Merci !</p>
        </div>
      ) : (
        <form onSubmit={envoyerMessage} className="rounded-xl border p-4 flex flex-col gap-3"
          style={{ background: 'var(--f-card)', borderColor: 'var(--f-border)', position: 'relative' }}>
          {piege}
          <div>
            <label htmlFor="contact-votre-nom" className="block text-xs mb-1 font-medium" style={{ color: 'var(--f-text)' }}>Votre nom</label>
            <input id="contact-votre-nom" value={nom} onChange={e => setNom(e.target.value)} required maxLength={100}
              className="w-full px-3 py-2 rounded-lg border text-sm outline-none" style={inputStyle} />
          </div>
          <div>
            <label htmlFor="contact-votre-email" className="block text-xs mb-1 font-medium" style={{ color: 'var(--f-text)' }}>Votre email</label>
            <input id="contact-votre-email" type="email" value={email} onChange={e => setEmail(e.target.value)} required maxLength={200}
              className="w-full px-3 py-2 rounded-lg border text-sm outline-none" style={inputStyle} />
          </div>
          <div>
            <label htmlFor="contact-votre-message" className="block text-xs mb-1 font-medium" style={{ color: 'var(--f-text)' }}>Votre message</label>
            <textarea id="contact-votre-message" value={message} onChange={e => setMessage(e.target.value)} required rows={5} maxLength={5000}
              className="w-full px-3 py-2 rounded-lg border text-sm outline-none" style={inputStyle} />
          </div>
          {erreur && <p className="text-xs" style={{ color: 'var(--f-danger)' }}>{erreur}</p>}
          <button type="submit" disabled={envoi}
            className="px-4 py-2 rounded-lg text-sm font-semibold self-start transition-opacity"
            style={{ background: 'var(--f-accent)', color: 'var(--f-on-accent)', opacity: envoi ? 0.6 : 1 }}>
            {envoi ? 'Envoi…' : 'Envoyer'}
          </button>
        </form>
      )}
    </div>
  )
}

export default Contact
