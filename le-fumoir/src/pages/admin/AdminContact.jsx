import { useEffect, useState } from 'react'
import { supabase } from '../../supabase'
import EditeurTexte from '../../components/EditeurTexte'
import { useNotifications } from '../../context/NotificationContext'

function AdminContact() {
  const { notifier } = useNotifications()
  const [contenu, setContenu] = useState('')
  const [emailContact, setEmailContact] = useState('')
  const [pageId, setPageId] = useState(null)
  const [chargement, setChargement] = useState(true)
  const [enregistrement, setEnregistrement] = useState(false)
  const [succes, setSucces] = useState(false)

  async function chargerDonnees() {
    const { data: page } = await supabase.from('contact_page').select('*').limit(1).maybeSingle()
    if (page) {
      setPageId(page.id)
      setContenu(page.contenu || '')
      setEmailContact(page.email_contact || '')
    }
    setChargement(false)
  }

  useEffect(() => {
    chargerDonnees()
  }, [])

  async function enregistrer() {
    setEnregistrement(true)
    setSucces(false)
    let error
    if (pageId) {
      ;({ error } = await supabase.from('contact_page').update({
        contenu,
        email_contact: emailContact,
        updated_at: new Date().toISOString(),
      }).eq('id', pageId))
    } else {
      const { data, error: err } = await supabase.from('contact_page').insert({ contenu, email_contact: emailContact }).select().single()
      error = err
      if (data) setPageId(data.id)
    }
    if (error) {
      notifier('Erreur lors de l\'enregistrement : ' + error.message, 'erreur')
    } else {
      setSucces(true)
      setTimeout(() => setSucces(false), 3000)
    }
    setEnregistrement(false)
  }

  if (chargement) return <p style={{ color: 'var(--f-text)' }}>Chargement…</p>

  const inputStyle = { borderColor: 'var(--f-border)', background: 'var(--f-bg)', color: 'var(--f-heading)' }

  return (
    <div>
      <h2 className="text-lg font-medium mb-4" style={{ color: 'var(--f-heading)' }}>Page Infos & Contact</h2>

      <div className="rounded-xl border p-4 mb-8 max-w-2xl flex flex-col gap-3" style={{ background: 'var(--f-card)', borderColor: 'var(--f-border)' }}>
        <label className="block">
          <span className="block text-xs mb-1 font-medium" style={{ color: 'var(--f-text)' }}>Email de contact affiché</span>
          <input type="email" value={emailContact} onChange={e => setEmailContact(e.target.value)}
            placeholder="pc.lefumoir@gmail.com"
            className="w-full px-3 py-2 rounded-lg border text-sm outline-none" style={inputStyle} />
        </label>

        <div>
          <p className="text-xs mb-1 font-medium" style={{ color: 'var(--f-text)' }}>Texte explicatif (affiché en haut de la page FAQ)</p>
          <EditeurTexte contenu={contenu} onChange={setContenu} />
        </div>

        {succes && <p className="text-xs" style={{ color: 'var(--f-success)' }}>✓ Enregistré</p>}

        <button onClick={enregistrer} disabled={enregistrement}
          className="px-4 py-2 rounded-lg text-sm font-semibold self-start transition-opacity"
          style={{ background: 'var(--f-accent)', color: 'var(--f-on-accent)', opacity: enregistrement ? 0.6 : 1 }}>
          {enregistrement ? 'Enregistrement…' : 'Enregistrer'}
        </button>
      </div>
    </div>
  )
}

export default AdminContact
