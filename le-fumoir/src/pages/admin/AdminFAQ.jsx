import { useEffect, useState } from 'react'
import { supabase } from '../../supabase'
import { useNotifications } from '../../context/NotificationContext'

const inputStyle = { background: 'var(--f-bg)', borderColor: 'var(--f-border)', color: 'var(--f-heading)' }
const FORM_VIDE = { question: '', reponse: '' }

function AdminFAQ() {
  const { confirmer, notifier } = useNotifications()
  const [items, setItems] = useState([])
  const [chargement, setChargement] = useState(true)
  const [form, setForm] = useState(FORM_VIDE)
  const [editId, setEditId] = useState(null)
  const [sauvegarde, setSauvegarde] = useState(false)

  useEffect(() => { charger() }, [])

  async function charger() {
    const { data } = await supabase.from('faq_items').select('*').order('ordre').order('cree_le')
    setItems(data || [])
    setChargement(false)
  }

  async function soumettre(e) {
    e.preventDefault()
    if (!form.question.trim() || !form.reponse.trim()) return
    setSauvegarde(true)
    const maxOrdre = items.length > 0 ? Math.max(...items.map(i => i.ordre ?? 0)) : -1
    const { error } = editId
      ? await supabase.from('faq_items').update({ question: form.question, reponse: form.reponse }).eq('id', editId)
      : await supabase.from('faq_items').insert({ question: form.question, reponse: form.reponse, ordre: maxOrdre + 1, actif: true })
    if (error) {
      setSauvegarde(false)
      return notifier('Question non enregistrée : ' + error.message, 'erreur')
    }
    setForm(FORM_VIDE)
    setEditId(null)
    await charger()
    setSauvegarde(false)
  }

  async function deplacer(id, direction) {
    const idx = items.findIndex(i => i.id === id)
    if (direction === 'up' && idx <= 0) return
    if (direction === 'down' && idx >= items.length - 1) return
    const newItems = [...items]
    const otherIdx = direction === 'up' ? idx - 1 : idx + 1
    ;[newItems[idx], newItems[otherIdx]] = [newItems[otherIdx], newItems[idx]]
    await Promise.all(newItems.map((item, i) =>
      supabase.from('faq_items').update({ ordre: i }).eq('id', item.id)
    ))
    setItems(newItems.map((item, i) => ({ ...item, ordre: i })))
  }

  async function toggleActif(item) {
    const { error } = await supabase.from('faq_items').update({ actif: !item.actif }).eq('id', item.id)
    if (error) return notifier('Modification impossible : ' + error.message, 'erreur')
    setItems(prev => prev.map(i => i.id === item.id ? { ...i, actif: !i.actif } : i))
  }

  async function supprimer(id) {
    if (!(await confirmer('Supprimer cette question ?', { danger: true }))) return
    const { error } = await supabase.from('faq_items').delete().eq('id', id)
    if (error) return notifier('Suppression impossible : ' + error.message, 'erreur')
    setItems(prev => prev.filter(i => i.id !== id))
    if (editId === id) { setEditId(null); setForm(FORM_VIDE) }
  }

  function commencerEdition(item) {
    setEditId(item.id)
    setForm({ question: item.question, reponse: item.reponse })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div>
      <h2 className="text-lg font-medium mb-5" style={{ color: 'var(--f-heading)' }}>Questions fréquentes</h2>

      {/* Formulaire */}
      <div className="rounded-xl border p-5 mb-6 max-w-2xl"
        style={{ background: 'var(--f-card)', borderColor: editId ? 'var(--f-accent)' : 'var(--f-border)' }}>
        {editId && (
          <div className="mb-3 text-xs px-2 py-1 rounded inline-block"
            style={{ background: 'color-mix(in srgb, var(--f-accent) 15%, transparent)', color: 'var(--f-accent)' }}>
            Mode édition —{' '}
            <button onClick={() => { setEditId(null); setForm(FORM_VIDE) }} className="underline">
              Annuler
            </button>
          </div>
        )}
        <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--f-accent)' }}>
          {editId ? 'Modifier la question' : 'Ajouter une question'}
        </h3>
        <form onSubmit={soumettre} className="flex flex-col gap-3">
          <label className="block">
            <span className="block text-xs mb-1 font-medium" style={{ color: 'var(--f-text)' }}>Question *</span>
            <input value={form.question} onChange={e => setForm(p => ({ ...p, question: e.target.value }))} required
              className="w-full px-3 py-2 rounded-lg border text-sm outline-none" style={inputStyle} />
          </label>
          <label className="block">
            <span className="block text-xs mb-1 font-medium" style={{ color: 'var(--f-text)' }}>Réponse *</span>
            <textarea value={form.reponse} onChange={e => setForm(p => ({ ...p, reponse: e.target.value }))} required rows={4}
              className="w-full px-3 py-2 rounded-lg border text-sm outline-none resize-y" style={inputStyle} />
          </label>
          <button type="submit" disabled={sauvegarde}
            className="px-4 py-2 rounded-lg text-sm font-semibold self-start transition-opacity"
            style={{ background: 'var(--f-accent)', color: 'var(--f-on-accent)', opacity: sauvegarde ? 0.6 : 1 }}>
            {sauvegarde ? 'Sauvegarde…' : editId ? 'Mettre à jour' : 'Ajouter'}
          </button>
        </form>
      </div>

      {/* Liste */}
      {chargement ? (
        <p className="text-sm" style={{ color: 'var(--f-text)' }}>Chargement…</p>
      ) : items.length === 0 ? (
        <p className="text-sm" style={{ color: 'var(--f-muted)' }}>Aucune question. Ajoutez-en une ci-dessus.</p>
      ) : (
        <div className="flex flex-col gap-2 max-w-2xl">
          {items.map((item, idx) => (
            <div key={item.id} className="rounded-xl border p-4"
              style={{ background: 'var(--f-card)', borderColor: editId === item.id ? 'var(--f-accent)' : 'var(--f-border)' }}>
              <div className="flex items-start gap-3">
                {/* Flèches de tri */}
                <div className="flex flex-col gap-0.5 shrink-0 mt-0.5">
                  <button onClick={() => deplacer(item.id, 'up')} disabled={idx === 0} aria-label="Monter"
                    className="w-6 h-6 rounded flex items-center justify-center text-xs transition-opacity"
                    style={{ background: 'var(--f-bg)', color: 'var(--f-muted)', border: '1px solid var(--f-border)', opacity: idx === 0 ? 0.3 : 1 }}>
                    ▲
                  </button>
                  <button onClick={() => deplacer(item.id, 'down')} disabled={idx === items.length - 1} aria-label="Descendre"
                    className="w-6 h-6 rounded flex items-center justify-center text-xs transition-opacity"
                    style={{ background: 'var(--f-bg)', color: 'var(--f-muted)', border: '1px solid var(--f-border)', opacity: idx === items.length - 1 ? 0.3 : 1 }}>
                    ▼
                  </button>
                </div>

                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold mb-1" style={{ color: 'var(--f-heading)' }}>{item.question}</p>
                  <p className="text-xs line-clamp-2 mb-3" style={{ color: 'var(--f-text)' }}>{item.reponse}</p>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs px-2 py-0.5 rounded-full"
                      style={item.actif
                        ? { background: 'color-mix(in srgb, var(--f-success) 20%, transparent)', color: 'var(--f-success)', border: '1px solid color-mix(in srgb, var(--f-success) 30%, transparent)' }
                        : { background: 'color-mix(in srgb, var(--f-danger) 15%, transparent)', color: 'var(--f-danger)', border: '1px solid color-mix(in srgb, var(--f-danger) 30%, transparent)' }}>
                      {item.actif ? 'Visible' : 'Masqué'}
                    </span>
                    <button onClick={() => toggleActif(item)}
                      className="text-xs px-2 py-1 rounded-md"
                      style={{ background: 'var(--f-hover)', color: 'var(--f-text)', border: '1px solid var(--f-border)' }}>
                      {item.actif ? 'Masquer' : 'Afficher'}
                    </button>
                    <button onClick={() => commencerEdition(item)}
                      className="text-xs px-2 py-1 rounded-md"
                      style={{ background: 'color-mix(in srgb, var(--f-accent) 15%, transparent)', color: 'var(--f-accent)', border: '1px solid color-mix(in srgb, var(--f-accent) 30%, transparent)' }}>
                      Modifier
                    </button>
                    <button onClick={() => supprimer(item.id)}
                      className="text-xs px-2 py-1 rounded-md"
                      style={{ background: 'color-mix(in srgb, var(--f-danger) 15%, transparent)', color: 'var(--f-danger)', border: '1px solid color-mix(in srgb, var(--f-danger) 30%, transparent)' }}>
                      Supprimer
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default AdminFAQ
