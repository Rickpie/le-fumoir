import { useEffect, useState } from 'react'
import { supabase } from '../../supabase'

const FORM_VIDE = { nom: '', description: '', prix: '', fichier_url: '' }

function AdminFichiers() {
  const [fichiers, setFichiers] = useState([])
  const [chargement, setChargement] = useState(true)
  const [enUpload, setEnUpload] = useState(false)
  const [editId, setEditId] = useState(null)
  const [form, setForm] = useState(FORM_VIDE)

  useEffect(() => {
    chargerFichiers()
  }, [])

  async function chargerFichiers() {
    const { data } = await supabase.from('fichiers_telechargeables').select('*').order('nom')
    setFichiers(data || [])
    setChargement(false)
  }

  async function handleUploadFichier(e) {
    const fichier = e.target.files[0]
    if (!fichier) return
    setEnUpload(true)
    const nomFichier = `${Date.now()}_${fichier.name}`
    const { error } = await supabase.storage.from('photos-produits').upload(nomFichier, fichier)
    if (!error) {
      const { data } = supabase.storage.from('photos-produits').getPublicUrl(nomFichier)
      setForm(f => ({ ...f, fichier_url: data.publicUrl }))
    } else {
      alert('Erreur upload : ' + error.message)
    }
    setEnUpload(false)
  }

  function commencerEdition(f) {
    setEditId(f.id)
    setForm({ nom: f.nom, description: f.description || '', prix: f.prix?.toString() || '', fichier_url: f.fichier_url || '' })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function annulerEdition() {
    setEditId(null)
    setForm(FORM_VIDE)
  }

  async function soumettre(e) {
    e.preventDefault()
    if (!form.nom || !form.fichier_url) {
      alert('Le nom et le fichier sont obligatoires')
      return
    }
    const payload = {
      nom: form.nom,
      description: form.description,
      prix: parseFloat(form.prix) || 0,
      fichier_url: form.fichier_url,
    }
    if (editId) {
      await supabase.from('fichiers_telechargeables').update(payload).eq('id', editId)
      setEditId(null)
    } else {
      await supabase.from('fichiers_telechargeables').insert(payload)
    }
    setForm(FORM_VIDE)
    chargerFichiers()
  }

  async function toggleVisibilite(fichier) {
    await supabase.from('fichiers_telechargeables').update({ visible: !fichier.visible }).eq('id', fichier.id)
    chargerFichiers()
  }

  async function supprimer(id) {
    if (!confirm('Supprimer définitivement ce fichier ?')) return
    await supabase.from('fichiers_telechargeables').delete().eq('id', id)
    if (editId === id) annulerEdition()
    chargerFichiers()
  }

  if (chargement) return <p style={{ color: 'var(--f-text)' }}>Chargement...</p>

  const inputStyle = { borderColor: 'var(--f-border)', background: 'var(--f-bg)', color: 'var(--f-heading)' }
  const labelStyle = { color: 'var(--f-text)' }

  return (
    <div>
      <h2 className="text-lg font-medium mb-4" style={{ color: 'var(--f-heading)' }}>📄 Fichiers téléchargeables</h2>

      <form onSubmit={soumettre} className="rounded-xl border p-4 mb-6 max-w-xl flex flex-col gap-3"
        style={{ background: 'var(--f-card)', borderColor: editId ? 'rgba(92,110,63,0.5)' : 'var(--f-border)' }}>

        {editId && (
          <p className="text-xs font-semibold" style={{ color: 'var(--f-accent)' }}>
            ✏️ Mode édition — modifie les champs puis enregistre
          </p>
        )}

        <div>
          <label className="block text-xs mb-1 font-medium" style={labelStyle}>Nom du fichier</label>
          <input value={form.nom} onChange={e => setForm({ ...form, nom: e.target.value })}
            placeholder="ex: Plans du fumoir"
            className="w-full px-3 py-2 rounded-lg border text-sm outline-none" style={inputStyle} />
        </div>

        <div>
          <label className="block text-xs mb-1 font-medium" style={labelStyle}>Description</label>
          <textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })}
            rows={2} className="w-full px-3 py-2 rounded-lg border text-sm outline-none" style={inputStyle} />
        </div>

        <div>
          <label className="block text-xs mb-1 font-medium" style={labelStyle}>Prix si vendu seul (€) — laisser à 0 si uniquement dans un pack</label>
          <input type="number" step="0.01" value={form.prix} onChange={e => setForm({ ...form, prix: e.target.value })}
            className="w-full px-3 py-2 rounded-lg border text-sm outline-none" style={inputStyle} />
        </div>

        <div>
          <label className="block text-xs mb-1 font-medium" style={labelStyle}>Fichier (PDF, etc.)</label>
          <label className="inline-block text-xs px-3 py-2 rounded-lg font-semibold cursor-pointer"
            style={{ background: 'var(--f-accent)', color: '#FFFFFF' }}>
            {enUpload ? 'Upload...' : (form.fichier_url ? '✓ Fichier prêt — changer' : '📤 Choisir un fichier')}
            <input type="file" onChange={handleUploadFichier} className="hidden" disabled={enUpload} />
          </label>
        </div>

        <div className="flex gap-2">
          <button type="submit" className="px-4 py-2 rounded-lg text-sm font-semibold"
            style={{ background: 'var(--f-accent)', color: '#FFFFFF' }}>
            {editId ? 'Enregistrer les modifications' : 'Ajouter le fichier'}
          </button>
          {editId && (
            <button type="button" onClick={annulerEdition}
              className="px-4 py-2 rounded-lg text-sm font-semibold"
              style={{ background: 'var(--f-bg)', color: 'var(--f-text)', border: '1px solid var(--f-border)' }}>
              Annuler
            </button>
          )}
        </div>
      </form>

      <div className="flex flex-col gap-2 max-w-xl">
        {fichiers.map(f => (
          <div key={f.id} className="flex items-center justify-between rounded-lg p-3 border"
            style={{
              background: editId === f.id ? 'rgba(92,110,63,0.08)' : 'var(--f-card)',
              borderColor: editId === f.id ? 'rgba(92,110,63,0.4)' : 'var(--f-border)',
              opacity: f.visible ? 1 : 0.5,
            }}>
            <div>
              <span className="text-sm font-medium" style={{ color: 'var(--f-heading)' }}>{f.nom}</span>
              {f.prix > 0 && <span className="text-xs ml-2" style={{ color: 'var(--f-accent)' }}>{f.prix} €</span>}
            </div>
            <div className="flex gap-2">
              <button onClick={() => commencerEdition(f)} className="text-xs px-2 py-1 rounded-md"
                style={{ background: 'rgba(92,110,63,0.15)', color: 'var(--f-accent)', border: '1px solid rgba(92,110,63,0.3)' }}>
                Éditer
              </button>
              <button onClick={() => toggleVisibilite(f)} className="text-xs px-2 py-1 rounded-md"
                style={{ background: 'var(--f-bg)', color: 'var(--f-text)', border: '1px solid var(--f-border)' }}>
                {f.visible ? 'Cacher' : 'Afficher'}
              </button>
              <button onClick={() => supprimer(f.id)} className="text-xs px-2 py-1 rounded-md"
                style={{ background: 'rgba(176,58,46,0.15)', color: 'var(--f-danger)', border: '1px solid rgba(176,58,46,0.3)' }}>
                Suppr.
              </button>
            </div>
          </div>
        ))}
        {fichiers.length === 0 && <p className="text-sm" style={{ color: 'var(--f-text)' }}>Aucun fichier pour l'instant.</p>}
      </div>
    </div>
  )
}

export default AdminFichiers
