import { useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../../../supabase'
import { euros } from '../../../utils/montant'
import { styleChamp } from '../facturation'
import { MODES, dateFr } from './donnees'

// Facture faite à la main : « Payée maintenant » l'inscrit au livre des recettes en un geste.
// `enregistrer` : sauvegarde la facture d'abord (renvoie false en cas d'échec).
function PaiementFacture({ facture, total, enregistrer, onLie }) {
  const [mode, setMode] = useState('especes')
  const [date, setDate] = useState(() => new Date().toLocaleDateString('sv-SE'))
  const [enCours, setEnCours] = useState(false)
  const [erreur, setErreur] = useState('')

  if (facture.mouvement_id) {
    return (
      <p className="text-sm rounded-lg p-3 mb-4" style={{ background: 'color-mix(in srgb, var(--f-success) 12%, transparent)', color: 'var(--f-heading)' }}>
        ✓ Paiement inscrit au <Link to="/admin/comptabilite?onglet=recettes" className="underline">livre des recettes</Link>.
      </p>
    )
  }

  async function inscrire() {
    if (!(total > 0)) { setErreur("Le total de la facture doit être supérieur à 0."); return }
    if (!facture.client_nom?.trim()) { setErreur('Indiquez le nom du client.'); return }
    setEnCours(true)
    setErreur('')
    if (!(await enregistrer())) { setEnCours(false); return }
    const libelle = (facture.lignes || []).filter(l => l.description)
      .map(l => `${l.quantite > 1 ? `${l.quantite} × ` : ''}${l.description}`).join(', ') || 'Vente'
    const { data: vente, error } = await supabase.from('compta_mouvements').insert({
      type: 'recette', date, tiers: facture.client_nom.trim(), libelle, categorie: 'vente',
      montant: Math.round(total * 100) / 100, mode_paiement: mode, reference: facture.numero,
    }).select().single()
    const { error: errLien } = vente
      ? await supabase.from('factures').update({ mouvement_id: vente.id }).eq('id', facture.id)
      : { error }
    if (errLien) {
      // Lien impossible : on retire la recette pour ne pas la compter sans sa facture
      if (vente) await supabase.from('compta_mouvements').delete().eq('id', vente.id)
      setErreur('Non inscrit : ' + errLien.message)
      setEnCours(false)
      return
    }
    onLie(vente.id)
    setEnCours(false)
  }

  return (
    <div className="rounded-xl border p-4 mb-4 flex flex-col gap-3" style={{ background: 'var(--f-card)', borderColor: 'var(--f-border)' }}>
      <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: 'var(--f-accent)' }}>Paiement</p>
      <p className="text-sm" style={{ color: 'var(--f-text)' }}>
        Le client vous a payé ? Inscrivez les {euros(total)} au livre des recettes. S'il paie plus tard (ex. un professionnel), revenez ici le jour du paiement.
      </p>
      <div className="flex flex-wrap gap-2 items-center">
        <select value={mode} onChange={e => setMode(e.target.value)} aria-label="Moyen de paiement" style={{ ...styleChamp, width: 'auto' }}>
          {MODES.map(m => <option key={m.id} value={m.id}>{m.label}</option>)}
        </select>
        <input type="date" value={date} onChange={e => setDate(e.target.value)} aria-label="Date du paiement" style={{ ...styleChamp, width: 'auto' }} />
        <button onClick={inscrire} disabled={enCours} className="text-sm px-4 py-1.5 rounded-lg font-semibold disabled:opacity-60"
          style={{ background: 'var(--f-accent)', color: 'var(--f-on-accent)' }}>
          {enCours ? 'Inscription…' : `Payée le ${dateFr(date)}`}
        </button>
      </div>
      {erreur && <p className="text-sm" style={{ color: 'var(--f-danger)' }}>{erreur}</p>}
    </div>
  )
}

export default PaiementFacture
