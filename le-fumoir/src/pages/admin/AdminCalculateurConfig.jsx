import { useEffect, useState } from 'react'
import { supabase } from '../../supabase'
import { useNotifications } from '../../context/NotificationContext'
import { chargerCatalogue, calculerAlignements, texteAlignements, appliquerAlignements } from './produits/donnees'
import { euros } from '../../utils/montant'
import { nb } from '../../utils/texte'

const INPUT_STYLE = { borderColor: 'var(--f-border)', background: 'var(--f-bg)', color: 'var(--f-heading)' }

// Ligne de saisie d'un frais. Déclarée hors du composant principal : sinon elle serait
// recréée à chaque frappe et le champ perdrait le focus.
function Ligne({ item, onChange, onDelete, deletable = false }) {
  return (
    <div className="flex items-center gap-3">
      <span className="text-sm flex-1" style={{ color: 'var(--f-text)' }}>{item.label}</span>
      <div className="flex items-center gap-2">
        <input
          type="number" step="0.01" min="0" aria-label={item.label}
          value={item.valeur}
          onChange={e => onChange(item.id, e.target.value)}
          className="w-24 px-3 py-1.5 rounded-lg border text-sm outline-none text-right"
          style={INPUT_STYLE}
        />
        <span className="text-xs w-16 shrink-0" style={{ color: 'var(--f-muted)' }}>{item.unite}</span>
        {deletable && (
          <button onClick={() => onDelete(item)} aria-label={`Supprimer ${item.label}`}
            className="text-xs px-1.5 py-1 rounded"
            style={{ color: 'var(--f-danger)', background: 'var(--f-bg-subtle)' }}>
            ✕
          </button>
        )}
      </div>
    </div>
  )
}

function AdminCalculateurConfig() {
  const { notifier, confirmer } = useNotifications()
  const [config, setConfig] = useState([])
  const [chargement, setChargement] = useState(true)
  const [sauvegarde, setSauvegarde] = useState(false)
  const [succes, setSucces] = useState(false)
  const [nouveauFrais, setNouveauFrais] = useState({ label: '', montant: '' })
  const [nouveauFraisCommande, setNouveauFraisCommande] = useState({ label: '', montant: '' })
  const [editFraisCommande, setEditFraisCommande] = useState({})
  const [remise, setRemise] = useState('')
  const [remiseAuto, setRemiseAuto] = useState(true) // la remise suit la valeur conseillée
  const [categories, setCategories] = useState([]) // marge propre à chaque catégorie (vide = marge par défaut)

  async function charger() {
    const [{ data }, { data: cats }] = await Promise.all([
      supabase.from('config_calculateur').select('*').order('ordre'),
      supabase.from('categories').select('id, nom, marge').order('ordre', { nullsFirst: false }).order('nom'),
    ])
    setCategories(cats || [])
    const items = data || []
    setConfig(items)
    const remiseRow = items.find(c => c.cle === 'remise_piece_supplementaire')
    setRemise(remiseRow ? String(remiseRow.valeur ?? '') : '')
    const autoRow = items.find(c => c.cle === 'remise_auto')
    setRemiseAuto(autoRow ? parseFloat(autoRow.valeur) !== 0 : true)
    setChargement(false)
  }

  useEffect(() => { charger() }, [])

  function modifierValeur(id, valeur) {
    setConfig(prev => prev.map(c => c.id === id ? { ...c, valeur } : c))
  }

  async function sauvegarder() {
    setSauvegarde(true)
    const remiseFinale = remiseAppliquee
    const saves = config.filter(item => !['remise_piece_supplementaire', 'remise_auto'].includes(item.cle)).map(item =>
      supabase.from('config_calculateur')
        .update({ valeur: parseFloat(item.valeur) || 0 })
        .eq('id', item.id)
    )
    const resultats = await Promise.all(saves)
    // Prix dégressif : la tournée entière est comptée dans chaque pièce (1 pièce par tournée),
    // et la remise par pièce supplémentaire la rend au client quand il en commande plusieurs.
    const resultatRemise = await supabase.from('config_calculateur').upsert([
      { cle: 'nb_pieces_tournee', valeur: 1, label: 'Pièces par tournée (calcul du prix)', unite: 'pièces', type: 'general', supprimable: false },
      { cle: 'remise_piece_supplementaire', valeur: remiseFinale, label: 'Remise par pièce supplémentaire', unite: '€', type: 'remise', supprimable: false },
      { cle: 'remise_auto', valeur: remiseAuto ? 1 : 0, label: 'Remise calculée automatiquement', unite: '', type: 'general', supprimable: false },
    ], { onConflict: 'cle' })
    setSauvegarde(false)
    const erreur = [...resultats, resultatRemise].find(r => r?.error)?.error
    if (erreur) {
      notifier("La configuration n'a pas été enregistrée : " + erreur.message, 'erreur')
      return
    }
    setRemise(String(remiseFinale))
    notifier('Configuration enregistrée')
    setSucces(true)
    setTimeout(() => setSucces(false), 3000)
    await proposerNouveauxPrix()
  }

  // Après un changement de réglages : proposer d'appliquer les nouveaux prix conseillés, sans changer de page
  async function proposerNouveauxPrix() {
    const resultat = calculerAlignements(await chargerCatalogue())
    if (!resultat.changements.length) return
    const ok = await confirmer(texteAlignements(resultat), {
      titre: `Mettre à jour le prix de ${nb(resultat.changements.length, 'produit')} ?`,
      texteBouton: 'Appliquer les nouveaux prix',
    })
    if (!ok) return notifier('Prix inchangés. Vous pourrez les aligner plus tard dans la Bibliothèque (« Aligner les prix »).', 'info')
    try {
      await appliquerAlignements(resultat.changements)
      notifier(`${resultat.changements.length} prix mis à jour`)
    } catch (e) { notifier('Prix non mis à jour : ' + e.message, 'erreur') }
  }

  async function ajouterFraisTournee() {
    if (!nouveauFrais.label.trim() || !nouveauFrais.montant) return
    const cle = `custom_${Date.now()}`
    const maxOrdre = config.filter(c => c.type === 'tournee').reduce((m, c) => Math.max(m, c.ordre || 0), 0)
    const { data, error } = await supabase.from('config_calculateur')
      .insert({
        cle,
        label: nouveauFrais.label.trim(),
        valeur: parseFloat(nouveauFrais.montant) || 0,
        unite: '€/tournée',
        type: 'tournee',
        supprimable: true,
        ordre: maxOrdre + 1,
      })
      .select().single()
    if (error) return notifier('Frais non ajouté : ' + error.message, 'erreur')
    setConfig(prev => [...prev, data])
    setNouveauFrais({ label: '', montant: '' })
  }

  async function supprimerFrais(item) {
    if (!(await confirmer(`Supprimer « ${item.label} » ?`, { danger: true }))) return
    const { error } = await supabase.from('config_calculateur').delete().eq('id', item.id)
    if (error) return notifier('Suppression impossible : ' + error.message, 'erreur')
    setConfig(prev => prev.filter(c => c.id !== item.id))
  }

  async function sauvegarderFraisCommande(id) {
    const f = editFraisCommande[id]
    if (!f) return
    const { error } = await supabase.from('config_calculateur')
      .update({ label: f.label, valeur: parseFloat(f.valeur) || 0 })
      .eq('id', id)
    if (error) return notifier('Frais non modifié : ' + error.message, 'erreur')
    setConfig(prev => prev.map(c => c.id === id ? { ...c, label: f.label, valeur: parseFloat(f.valeur) || 0 } : c))
    setEditFraisCommande(prev => { const n = { ...prev }; delete n[id]; return n })
  }

  async function ajouterFraisCommande() {
    if (!nouveauFraisCommande.label.trim() || !nouveauFraisCommande.montant) return
    const cle = `commande_${Date.now()}`
    const maxOrdre = config.filter(c => c.type === 'commande').reduce((m, c) => Math.max(m, c.ordre || 0), 0)
    const { data, error } = await supabase.from('config_calculateur')
      .insert({
        cle,
        label: nouveauFraisCommande.label.trim(),
        valeur: parseFloat(nouveauFraisCommande.montant) || 0,
        unite: '€/commande',
        type: 'commande',
        supprimable: true,
        ordre: maxOrdre + 1,
      })
      .select().single()
    if (error) return notifier('Frais non ajouté : ' + error.message, 'erreur')
    setConfig(prev => [...prev, data])
    setNouveauFraisCommande({ label: '', montant: '' })
  }

  if (chargement) return <p style={{ color: 'var(--f-text)' }}>Chargement…</p>

  const fraisTournee = config.filter(c => c.type === 'tournee').sort((a, b) => a.label.localeCompare(b.label, 'fr'))
  const mainOeuvre = config.filter(c => c.type === 'main_oeuvre')
  const margeItem = config.find(c => c.type === 'marge')
  const fraisCommande = config.filter(c => c.type === 'commande').sort((a, b) => a.label.localeCompare(b.label, 'fr'))
  const totalTournee = fraisTournee.reduce((s, c) => s + (parseFloat(c.valeur) || 0), 0)
  const margePct = parseFloat(config.find(c => c.cle === 'marge_defaut')?.valeur) || 30
  const chargesItems = config.filter(c => c.type === 'charges')
  const chargesPct = chargesItems.filter(c => c.unite === '%').reduce((s, c) => s + (parseFloat(c.valeur) || 0), 0)
  // Part de tournée dans le prix = tournée × (1 + marge) ÷ (1 − charges %)
  const remiseConseillee = Math.round(totalTournee * (1 + margePct / 100) / (1 - Math.min(90, chargesPct) / 100) * 100) / 100
  const remiseAppliquee = remiseAuto ? remiseConseillee : Math.max(0, parseFloat(remise) || 0)

  return (
    <div>
      <h2 className="text-lg font-medium mb-1" style={{ color: 'var(--f-heading)' }}>Configuration des frais</h2>
      <p className="text-sm mb-6" style={{ color: 'var(--f-text)' }}>
        Ces valeurs servent de base à tous vos calculs de prix. Modifiez-les selon vos coûts réels.
      </p>

      {succes && (
        <div className="mb-4 p-3 rounded-lg text-sm" style={{ background: 'color-mix(in srgb, var(--f-success) 15%, transparent)', color: 'var(--f-success)', border: '1px solid color-mix(in srgb, var(--f-success) 30%, transparent)' }}>
          ✓ Configuration enregistrée avec succès.
        </div>
      )}

      <div className="max-w-lg flex flex-col gap-5">

        {/* Frais par tournée */}
        <div className="rounded-xl border p-4" style={{ background: 'var(--f-card)', borderColor: 'var(--f-border)' }}>
          <h3 className="text-sm font-semibold mb-1" style={{ color: 'var(--f-accent)' }}>Frais fixes par tournée</h3>
          <p className="text-xs mb-4" style={{ color: 'var(--f-muted)' }}>
            Ce que coûte une séance de fumoir, quelle que soit la quantité : électricité, bois, trajet… Ils sont comptés en entier dans chaque pièce (voir « Remise multi-pièces »). Les consommables propres à une préparation (sel, sachet…) se règlent dans « Méthodes ».
          </p>
          <div className="flex flex-col gap-3">
            {fraisTournee.map(item => (
              <Ligne onChange={modifierValeur} key={item.id} item={item} onDelete={supprimerFrais} deletable={true} />
            ))}

            {/* Total */}
            <div className="pt-2 mt-1 border-t flex justify-between items-center" style={{ borderColor: 'var(--f-border)' }}>
              <span className="text-xs font-medium" style={{ color: 'var(--f-text)' }}>Total par tournée</span>
              <span className="text-base font-semibold" style={{ color: 'var(--f-accent)' }}>
                {euros(totalTournee)}
              </span>
            </div>

            {/* Ajouter un frais */}
            <div className="pt-3 mt-1 border-t flex gap-2" style={{ borderColor: 'var(--f-border)' }}>
              <input
                placeholder="Nom du frais (ex: Sel de nitrification)"
                value={nouveauFrais.label}
                onChange={e => setNouveauFrais(p => ({ ...p, label: e.target.value }))}
                onKeyDown={e => e.key === 'Enter' && ajouterFraisTournee()}
                className="flex-1 px-3 py-1.5 rounded-lg border text-sm outline-none"
                style={INPUT_STYLE}
              />
              <input
                type="number" step="0.01" min="0" placeholder="€"
                value={nouveauFrais.montant}
                onChange={e => setNouveauFrais(p => ({ ...p, montant: e.target.value }))}
                onKeyDown={e => e.key === 'Enter' && ajouterFraisTournee()}
                className="w-20 px-3 py-1.5 rounded-lg border text-sm outline-none text-right"
                style={INPUT_STYLE}
              />
              <button
                onClick={ajouterFraisTournee}
                className="px-3 py-1.5 rounded-lg text-sm font-medium shrink-0"
                style={{ background: 'var(--f-accent)', color: 'var(--f-on-accent)' }}
              >
                + Ajouter
              </button>
            </div>
          </div>
        </div>

        {/* Main d'oeuvre */}
        <div className="rounded-xl border p-4" style={{ background: 'var(--f-card)', borderColor: 'var(--f-border)' }}>
          <h3 className="text-sm font-semibold mb-3" style={{ color: 'var(--f-accent)' }}>Main d'œuvre</h3>
          <div className="flex flex-col gap-3">
            {mainOeuvre.map(item => <Ligne onChange={modifierValeur} key={item.id} item={item} onDelete={supprimerFrais} />)}
          </div>
        </div>

        {/* Charges prélevées sur le prix de vente */}
        {chargesItems.length > 0 && (
          <div className="rounded-xl border p-4" style={{ background: 'var(--f-card)', borderColor: 'var(--f-border)' }}>
            <h3 className="text-sm font-semibold mb-1" style={{ color: 'var(--f-accent)' }}>Charges sur chaque vente</h3>
            <p className="text-xs mb-3" style={{ color: 'var(--f-muted)' }}>
              Prélevées sur le prix payé par le client : cotisations de la micro-entreprise et frais Stripe.
              Le prix conseillé les inclut pour que votre marge reste intacte. Vérifiez le taux de cotisations selon votre statut.
            </p>
            <div className="flex flex-col gap-3">
              {chargesItems.map(item => <Ligne key={item.id} item={item} onChange={modifierValeur} onDelete={supprimerFrais} />)}
            </div>
          </div>
        )}

        {/* Marge */}
        {margeItem && (
          <div className="rounded-xl border p-4" style={{ background: 'var(--f-card)', borderColor: 'var(--f-border)' }}>
            <h3 className="text-sm font-semibold mb-3" style={{ color: 'var(--f-accent)' }}>Marge</h3>
            <Ligne onChange={modifierValeur} item={{ ...margeItem, label: 'Marge par défaut' }} onDelete={supprimerFrais} />
            <p className="text-xs mt-2 mb-4" style={{ color: 'var(--f-muted)' }}>
              Exemple : prix de revient 10 € + 30 % = 13 € (avant les charges). Utilisée par les catégories sans marge propre.
            </p>
            <p className="text-xs font-semibold mb-2" style={{ color: 'var(--f-heading)' }}>Marge par catégorie</p>
            <div className="flex flex-col gap-1.5">
              {categories.map(c => (
                <div key={c.id} className="flex items-center gap-3">
                  <span className="text-sm flex-1" style={{ color: 'var(--f-text)' }}>{c.nom}</span>
                  <input type="number" min="0" step="1" defaultValue={c.marge ?? ''} key={`m${c.id}${c.marge}`}
                    placeholder={String(parseFloat(margeItem.valeur) || 30)}
                    onBlur={async e => {
                      const v = e.target.value.trim() === '' ? null : parseFloat(e.target.value)
                      if (v === (c.marge ?? null) || (v !== null && Number.isNaN(v))) return
                      const { error } = await supabase.from('categories').update({ marge: v }).eq('id', c.id)
                      if (error) return notifier('Marge non enregistrée : ' + error.message, 'erreur')
                      notifier(v === null ? `« ${c.nom} » : marge par défaut` : `« ${c.nom} » : marge ${v} %`)
                      setCategories(l => l.map(x => (x.id === c.id ? { ...x, marge: v } : x)))
                    }}
                    onKeyDown={e => e.key === 'Enter' && e.currentTarget.blur()}
                    className="w-24 px-3 py-1.5 rounded-lg border text-sm outline-none text-right"
                    style={{ ...INPUT_STYLE, color: c.marge != null ? 'var(--f-accent)' : 'var(--f-muted)' }} />
                  <span className="text-xs w-16 shrink-0" style={{ color: 'var(--f-muted)' }}>{c.marge != null ? '%' : '% (défaut)'}</span>
                </div>
              ))}
            </div>
            <p className="text-xs mt-3" style={{ color: 'var(--f-muted)' }}>
              Laissez vide pour utiliser la marge par défaut. Aussi réglable en tête de chaque catégorie, dans la Bibliothèque.
              Les prix en boutique ne changent pas tout seuls : « Aligner les prix » (Bibliothèque) ou le bouton ci-dessous.
            </p>
          </div>
        )}

        {/* Frais visibles par le client à la commande */}
        <div className="rounded-xl border p-4" style={{ background: 'var(--f-card)', borderColor: 'var(--f-border)' }}>
          <h3 className="text-sm font-semibold mb-1" style={{ color: 'var(--f-accent)' }}>Frais à la commande</h3>
          <p className="text-xs mb-4" style={{ color: 'var(--f-muted)' }}>
            Ce que vous ajoutez à chaque commande : frais de port, emballage… Le client voit ces frais dans son panier avant de payer.
          </p>
          <div className="flex flex-col gap-3">
            {fraisCommande.length === 0 && (
              <p className="text-xs" style={{ color: 'var(--f-muted)' }}>Aucun frais configuré. Ajoutez-en ci-dessous.</p>
            )}
            {fraisCommande.map(item => (
              <div key={item.id} className="flex items-center gap-2">
                {editFraisCommande[item.id] ? (
                  <>
                    <input
                      value={editFraisCommande[item.id].label}
                      onChange={e => setEditFraisCommande(prev => ({ ...prev, [item.id]: { ...prev[item.id], label: e.target.value } }))}
                      className="flex-1 px-2 py-1.5 rounded-lg border text-sm outline-none"
                      style={INPUT_STYLE}
                    />
                    <input
                      type="number" step="0.01" min="0"
                      value={editFraisCommande[item.id].valeur}
                      onChange={e => setEditFraisCommande(prev => ({ ...prev, [item.id]: { ...prev[item.id], valeur: e.target.value } }))}
                      className="w-24 px-2 py-1.5 rounded-lg border text-sm outline-none text-right"
                      style={INPUT_STYLE}
                    />
                    <span className="text-xs w-20 shrink-0" style={{ color: 'var(--f-muted)' }}>€/commande</span>
                    <button onClick={() => sauvegarderFraisCommande(item.id)}
                      aria-label="Valider" className="text-xs px-2 py-1 rounded" style={{ background: 'var(--f-success)', color: 'var(--f-on-accent)' }}>✓</button>
                    <button onClick={() => setEditFraisCommande(prev => { const n = { ...prev }; delete n[item.id]; return n })}
                      aria-label="Annuler" className="text-xs px-2 py-1 rounded" style={{ background: 'var(--f-bg-subtle)', color: 'var(--f-muted)' }}>✕</button>
                  </>
                ) : (
                  <>
                    <span className="text-sm flex-1" style={{ color: 'var(--f-text)' }}>{item.label}</span>
                    <span className="text-sm font-semibold" style={{ color: 'var(--f-heading)' }}>{(parseFloat(item.valeur) || 0).toFixed(2).replace('.', ',')}</span>
                    <span className="text-xs w-20 shrink-0" style={{ color: 'var(--f-muted)' }}>€/commande</span>
                    <button
                      onClick={() => setEditFraisCommande(prev => ({ ...prev, [item.id]: { label: item.label, valeur: item.valeur } }))}
                      aria-label={`Modifier ${item.label}`} className="text-xs px-2 py-1 rounded" style={{ background: 'var(--f-bg-subtle)', color: 'var(--f-heading)' }}>✏️</button>
                    <button onClick={() => supprimerFrais(item)} aria-label={`Supprimer ${item.label}`}
                      className="text-xs px-1.5 py-1 rounded" style={{ color: 'var(--f-danger)', background: 'var(--f-bg-subtle)' }}>✕</button>
                  </>
                )}
              </div>
            ))}

            <div className="pt-3 mt-1 border-t flex gap-2" style={{ borderColor: 'var(--f-border)' }}>
              <input
                placeholder="Libellé (ex: Frais de port)"
                value={nouveauFraisCommande.label}
                onChange={e => setNouveauFraisCommande(p => ({ ...p, label: e.target.value }))}
                onKeyDown={e => e.key === 'Enter' && ajouterFraisCommande()}
                className="flex-1 px-3 py-1.5 rounded-lg border text-sm outline-none"
                style={INPUT_STYLE}
              />
              <input
                type="number" step="0.01" min="0" placeholder="€"
                value={nouveauFraisCommande.montant}
                onChange={e => setNouveauFraisCommande(p => ({ ...p, montant: e.target.value }))}
                onKeyDown={e => e.key === 'Enter' && ajouterFraisCommande()}
                className="w-20 px-3 py-1.5 rounded-lg border text-sm outline-none text-right"
                style={INPUT_STYLE}
              />
              <button
                onClick={ajouterFraisCommande}
                className="px-3 py-1.5 rounded-lg text-sm font-medium shrink-0"
                style={{ background: 'var(--f-accent)', color: 'var(--f-on-accent)' }}
              >
                + Ajouter
              </button>
            </div>
          </div>
        </div>

        {/* Prix dégressif : remise par pièce supplémentaire */}
        <div className="rounded-xl border p-4" style={{ background: 'var(--f-card)', borderColor: 'var(--f-border)' }}>
          <h3 className="text-sm font-semibold mb-1" style={{ color: 'var(--f-accent)' }}>Remise multi-pièces</h3>
          <p className="text-xs mb-3" style={{ color: 'var(--f-muted)' }}>
            Chaque produit inclut <strong>la totalité</strong> des frais de tournée : une pièce commandée seule reste rentable.
            Dès la 2<sup>e</sup> pièce d'une commande, le client reçoit cette remise pour chaque pièce en plus — il voit une
            réduction, et vous ne payez la tournée qu'une fois.
          </p>
          <div className="flex items-center gap-3 flex-wrap">
            <input type="number" min="0" step="0.01" disabled={remiseAuto} aria-label="Remise par pièce supplémentaire"
              value={remiseAuto ? remiseConseillee.toFixed(2) : remise} onChange={e => setRemise(e.target.value)}
              className="w-24 px-3 py-1.5 rounded-lg border text-sm outline-none text-right disabled:opacity-70" style={INPUT_STYLE} />
            <span className="text-xs" style={{ color: 'var(--f-muted)' }}>€ par pièce supplémentaire</span>
            <label className="flex items-center gap-1.5 text-xs" style={{ color: 'var(--f-text)' }}>
              <input type="checkbox" checked={remiseAuto} style={{ accentColor: 'var(--f-accent)' }}
                onChange={e => { setRemiseAuto(e.target.checked); if (!e.target.checked) setRemise(String(remiseConseillee)) }} />
              Automatique (suit la valeur conseillée)
            </label>
          </div>
          <p className="text-xs mt-3" style={{ color: 'var(--f-muted)' }}>
            Valeur conseillée = frais de tournée ({euros(totalTournee)}) + marge ({margePct} %) + charges ({chargesPct.toFixed(1).replace('.', ',')} %). Exemple : 3 pièces → {euros(remiseAppliquee * 2)} de remise.
          </p>
        </div>

        <button
          onClick={sauvegarder}
          disabled={sauvegarde}
          className="px-5 py-2.5 rounded-lg text-sm font-semibold self-start transition-opacity"
          style={{ background: 'var(--f-accent)', color: 'var(--f-on-accent)', opacity: sauvegarde ? 0.6 : 1 }}
        >
          {sauvegarde ? 'Enregistrement…' : 'Enregistrer la configuration'}
        </button>
      </div>
    </div>
  )
}

export default AdminCalculateurConfig
