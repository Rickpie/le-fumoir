import { useEffect, useState } from 'react'
import { supabase } from '../../supabase'
import { useNotifications } from '../../context/NotificationContext'
import { euros } from '../../utils/montant'

const inputStyle = { background: 'var(--f-bg)', borderColor: 'var(--f-border)', color: 'var(--f-heading)' }

function AdminPromos() {
  const { confirmer, notifier } = useNotifications()
  const [promos, setPromos] = useState([])
  const [chargement, setChargement] = useState(true)
  const [creation, setCreation] = useState(false)
  const [form, setForm] = useState({ code: '', type: 'percent', valeur: '', description: '', max_utilisations: '' })
  const [erreur, setErreur] = useState('')

  useEffect(() => { charger() }, [])

  async function charger() {
    setChargement(true)
    const { data, error } = await supabase.functions.invoke('gerer-promos', { body: { action: 'lister' } })
    if (!error && data?.promos) setPromos(data.promos)
    setChargement(false)
  }

  async function creer(e) {
    e.preventDefault()
    if (!form.code.trim() || !form.valeur) { setErreur('Code et valeur requis.'); return }
    if (form.type === 'percent' && (Number(form.valeur) <= 0 || Number(form.valeur) > 100)) {
      setErreur('Pourcentage entre 1 et 100.'); return
    }
    setCreation(true); setErreur('')
    const { data, error } = await supabase.functions.invoke('gerer-promos', {
      body: {
        action: 'creer',
        code: form.code.toUpperCase().trim(),
        type: form.type,
        valeur: Number(form.valeur),
        description: form.description,
        max_utilisations: form.max_utilisations ? Number(form.max_utilisations) : null,
      }
    })
    if (error || data?.error) {
      let raison = data?.error
      try { raison = raison || (await error.context.json()).error } catch { /* message par défaut */ }
      setErreur(raison || 'Erreur lors de la création.')
    } else {
      setForm({ code: '', type: 'percent', valeur: '', description: '', max_utilisations: '' })
      await charger()
    }
    setCreation(false)
  }

  async function desactiver(promoId) {
    if (!(await confirmer('Désactiver ce code promo ?', { danger: true, texteBouton: 'Désactiver' }))) return
    const { error } = await supabase.functions.invoke('gerer-promos', { body: { action: 'desactiver', promoId } })
    if (error) notifier('Désactivation impossible, réessayez.', 'erreur')
    await charger()
  }

  return (
    <div>
      <h2 className="text-xl font-medium mb-1" style={{ color: 'var(--f-heading)' }}>Codes promo</h2>
      <p className="text-xs mb-6" style={{ color: 'var(--f-muted)' }}>
        Le client saisit le code sur la page de paiement (lien « Ajouter un code promotionnel »).
        Une seule réduction par commande : quand la remise multi-pièces s'applique déjà, le code promo n'est pas proposé.
      </p>

      {/* Formulaire création */}
      <div className="rounded-xl border p-5 mb-8" style={{ background: 'var(--f-card)', borderColor: 'var(--f-border)' }}>
        <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--f-accent)' }}>Créer un code promo</h3>
        {erreur && <p className="text-xs mb-3 p-2 rounded" style={{ background: 'color-mix(in srgb, var(--f-danger) 15%, transparent)', color: 'var(--f-danger)' }}>{erreur}</p>}
        <form onSubmit={creer} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="adminpromos-code" className="block text-xs mb-1 font-medium" style={{ color: 'var(--f-text)' }}>Code *</label>
            <input id="adminpromos-code" value={form.code} onChange={e => setForm(p => ({ ...p, code: e.target.value.toUpperCase() }))}
              placeholder="EX: BIENVENUE10" required
              className="w-full px-3 py-2 rounded-lg border text-sm outline-none font-mono" style={inputStyle} />
          </div>
          <div>
            <label htmlFor="adminpromos-description-interne" className="block text-xs mb-1 font-medium" style={{ color: 'var(--f-text)' }}>Description (interne)</label>
            <input id="adminpromos-description-interne" value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
              placeholder="Ex: Code bienvenue nouveaux clients"
              className="w-full px-3 py-2 rounded-lg border text-sm outline-none" style={inputStyle} />
          </div>
          <div>
            <label htmlFor="adminpromos-type-de-reduction" className="block text-xs mb-1 font-medium" style={{ color: 'var(--f-text)' }}>Type de réduction *</label>
            <select id="adminpromos-type-de-reduction" value={form.type} onChange={e => setForm(p => ({ ...p, type: e.target.value }))}
              className="w-full px-3 py-2 rounded-lg border text-sm outline-none" style={inputStyle}>
              <option value="percent">Pourcentage (%)</option>
              <option value="fixed">Montant fixe (€)</option>
            </select>
          </div>
          <div>
            <label htmlFor="adminpromos-valeur" className="block text-xs mb-1 font-medium" style={{ color: 'var(--f-text)' }}>
              Valeur * {form.type === 'percent' ? '(%)' : '(€)'}
            </label>
            <input id="adminpromos-valeur" type="number" min="1" max={form.type === 'percent' ? 100 : undefined} step="0.01"
              value={form.valeur} onChange={e => setForm(p => ({ ...p, valeur: e.target.value }))} required
              className="w-full px-3 py-2 rounded-lg border text-sm outline-none" style={inputStyle} />
          </div>
          <div>
            <label htmlFor="adminpromos-nb-max-d-utilisations-vide-ill" className="block text-xs mb-1 font-medium" style={{ color: 'var(--f-text)' }}>Nb max d'utilisations (vide = illimité)</label>
            <input id="adminpromos-nb-max-d-utilisations-vide-ill" type="number" min="1" value={form.max_utilisations}
              onChange={e => setForm(p => ({ ...p, max_utilisations: e.target.value }))}
              className="w-full px-3 py-2 rounded-lg border text-sm outline-none" style={inputStyle} />
          </div>
          <div className="flex items-end">
            <button type="submit" disabled={creation}
              className="px-4 py-2 rounded-lg text-sm font-semibold transition-opacity"
              style={{ background: 'var(--f-accent)', color: 'var(--f-on-accent)', opacity: creation ? 0.6 : 1 }}>
              {creation ? 'Création…' : 'Créer le code'}
            </button>
          </div>
        </form>
      </div>

      {/* Liste codes existants */}
      <div>
        <h3 className="text-sm font-semibold mb-3" style={{ color: 'var(--f-accent)' }}>Codes actifs</h3>
        {chargement ? (
          <p className="text-sm" style={{ color: 'var(--f-text)' }}>Chargement…</p>
        ) : promos.length === 0 ? (
          <p className="text-sm" style={{ color: 'var(--f-muted)' }}>Aucun code promo actif pour le moment.</p>
        ) : (
          <div className="rounded-xl border overflow-hidden" style={{ borderColor: 'var(--f-border)' }}>
            <table className="w-full text-sm">
              <thead>
                <tr style={{ background: 'var(--f-sidebar)', borderBottom: '1px solid var(--f-border)' }}>
                  {['Code', 'Réduction', 'Utilisations', 'Statut', 'Action'].map(h => (
                    <th key={h} className="text-left px-4 py-2.5 text-xs font-semibold" style={{ color: 'var(--f-muted)' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {promos.map((p, i) => (
                  <tr key={p.id} style={{ borderBottom: i < promos.length - 1 ? '1px solid var(--f-border)' : 'none', background: i % 2 ? 'var(--f-bg)' : 'transparent' }}>
                    <td className="px-4 py-3 font-mono font-semibold" style={{ color: 'var(--f-accent)' }}>{p.code}</td>
                    <td className="px-4 py-3" style={{ color: 'var(--f-heading)' }}>
                      {p.coupon?.percent_off ? `${p.coupon.percent_off}%` : p.coupon?.amount_off ? euros(p.coupon.amount_off / 100) : '—'}
                    </td>
                    <td className="px-4 py-3" style={{ color: 'var(--f-text)' }}>
                      {p.times_redeemed ?? 0}{p.max_redemptions ? ` / ${p.max_redemptions}` : ''}
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-xs px-2 py-0.5 rounded-full"
                        style={p.active
                          ? { background: 'color-mix(in srgb, var(--f-success) 20%, transparent)', color: 'var(--f-success)', border: '1px solid color-mix(in srgb, var(--f-success) 30%, transparent)' }
                          : { background: 'color-mix(in srgb, var(--f-danger) 20%, transparent)', color: 'var(--f-danger)', border: '1px solid color-mix(in srgb, var(--f-danger) 30%, transparent)' }}>
                        {p.active ? 'Actif' : 'Inactif'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {p.active && (
                        <button onClick={() => desactiver(p.id)}
                          className="text-xs px-3 py-1 rounded-md"
                          style={{ background: 'color-mix(in srgb, var(--f-danger) 15%, transparent)', color: 'var(--f-danger)', border: '1px solid color-mix(in srgb, var(--f-danger) 30%, transparent)' }}>
                          Désactiver
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

export default AdminPromos
