import { useState } from 'react'
import { supabase } from '../../../supabase'
import { styleChamp, styleLibelle } from '../facturation'
import { CATEGORIES, MODES, envoyerJustificatif, supprimerJustificatif } from './donnees'

const aujourdhui = () => new Date().toLocaleDateString('sv-SE')

function Champ({ label, children, large }) {
  return (
    <label className={`block ${large ? 'sm:col-span-2' : ''}`}>
      <span style={styleLibelle}>{label}</span>
      {children}
    </label>
  )
}

// Ajout ou modification d'un achat / d'une recette saisie à la main.
// `mouvement` : null pour un ajout, la ligne existante pour une modification.
function FormulaireMouvement({ type, mouvement, onFini, onAnnuler }) {
  const [valeurs, setValeurs] = useState(() => ({
    date: mouvement?.date || aujourdhui(),
    tiers: mouvement?.tiers || '',
    libelle: mouvement?.libelle || '',
    categorie: mouvement?.categorie || CATEGORIES[type][0].id,
    montant: mouvement ? String(mouvement.montant) : '',
    mode_paiement: mouvement?.mode_paiement || 'carte',
    reference: mouvement?.reference || '',
    notes: mouvement?.notes || '',
  }))
  const [fichier, setFichier] = useState(null)
  const [enCours, setEnCours] = useState(false)
  const [erreur, setErreur] = useState('')
  const maj = (cle, v) => setValeurs(prev => ({ ...prev, [cle]: v }))
  const achat = type === 'achat'

  async function enregistrer(e) {
    e.preventDefault()
    const montant = parseFloat(valeurs.montant.replace(',', '.'))
    if (!montant) { setErreur('Indiquez un montant (négatif pour un avoir ou un remboursement).'); return }
    setEnCours(true)
    setErreur('')
    try {
      let justificatif = mouvement?.justificatif || null
      if (fichier) justificatif = await envoyerJustificatif(fichier, valeurs.date.slice(0, 4))
      const ligne = { ...valeurs, type, montant: Math.round(montant * 100) / 100, justificatif, updated_at: new Date().toISOString() }
      const { error } = mouvement
        ? await supabase.from('compta_mouvements').update(ligne).eq('id', mouvement.id)
        : await supabase.from('compta_mouvements').insert(ligne)
      if (error) throw error
      // Nouveau fichier enregistré : l'ancien ne sert plus
      if (fichier && mouvement?.justificatif) await supprimerJustificatif(mouvement.justificatif)
      onFini()
    } catch (err) {
      setErreur('Non enregistré : ' + (err.message || err))
      setEnCours(false)
    }
  }

  return (
    <form onSubmit={enregistrer} className="rounded-xl border p-4 mb-4 flex flex-col gap-3"
      style={{ background: 'var(--f-card)', borderColor: 'var(--f-accent)' }}>
      <p className="text-sm font-semibold" style={{ color: 'var(--f-heading)' }}>
        {mouvement ? 'Modifier' : 'Ajouter'} {achat ? 'un achat' : 'une recette hors site'}
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Champ label={achat ? 'Date du paiement' : "Date de l'encaissement"}>
          <input type="date" required value={valeurs.date} onChange={e => maj('date', e.target.value)} style={styleChamp} />
        </Champ>
        <Champ label="Montant TTC payé (€)">
          <input inputMode="decimal" required value={valeurs.montant} onChange={e => maj('montant', e.target.value)}
            placeholder="0,00" style={styleChamp} />
        </Champ>
        <Champ label={achat ? 'Fournisseur' : 'Client'}>
          <input required value={valeurs.tiers} onChange={e => maj('tiers', e.target.value)}
            placeholder={achat ? 'Ex. Metro, boucherie Martin…' : 'Ex. Marché de Noël, Jean Dupont…'} style={styleChamp} />
        </Champ>
        <Champ label={achat ? 'Ce que vous avez acheté' : 'Ce que vous avez vendu'}>
          <input required value={valeurs.libelle} onChange={e => maj('libelle', e.target.value)}
            placeholder={achat ? 'Ex. 4 magrets de canard' : 'Ex. 2 magrets fumés'} style={styleChamp} />
        </Champ>
        <Champ label="Catégorie">
          <select value={valeurs.categorie} onChange={e => maj('categorie', e.target.value)} style={styleChamp}>
            {CATEGORIES[type].map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
          </select>
        </Champ>
        <Champ label="Moyen de paiement">
          <select value={valeurs.mode_paiement} onChange={e => maj('mode_paiement', e.target.value)} style={styleChamp}>
            {MODES.map(m => <option key={m.id} value={m.id}>{m.label}</option>)}
          </select>
        </Champ>
        <Champ label="N° de facture ou de ticket">
          <input value={valeurs.reference} onChange={e => maj('reference', e.target.value)} placeholder="Facultatif" style={styleChamp} />
        </Champ>
        <Champ label={`Justificatif (photo ou PDF)${mouvement?.justificatif ? ' — déjà joint, choisir pour remplacer' : ''}`}>
          <input type="file" accept="image/*,application/pdf" onChange={e => setFichier(e.target.files?.[0] || null)}
            className="text-sm w-full" style={{ color: 'var(--f-text)' }} />
        </Champ>
        <Champ label="Notes" large>
          <input value={valeurs.notes} onChange={e => maj('notes', e.target.value)} placeholder="Facultatif" style={styleChamp} />
        </Champ>
      </div>
      {erreur && <p className="text-sm" style={{ color: 'var(--f-danger)' }}>{erreur}</p>}
      <div className="flex gap-2">
        <button type="submit" disabled={enCours} className="text-sm px-4 py-1.5 rounded-lg font-semibold disabled:opacity-60"
          style={{ background: 'var(--f-accent)', color: 'var(--f-on-accent)' }}>
          {enCours ? 'Enregistrement…' : 'Enregistrer'}
        </button>
        <button type="button" onClick={onAnnuler} className="text-sm px-4 py-1.5 rounded-lg border hover:bg-[var(--f-hover)]"
          style={{ borderColor: 'var(--f-border)', color: 'var(--f-text)' }}>
          Annuler
        </button>
      </div>
    </form>
  )
}

export default FormulaireMouvement
