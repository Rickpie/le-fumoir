import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronDown, ChevronUp, ChevronRight, Trash2, Eye, EyeOff, Plus, Pencil, Store, Sprout } from 'lucide-react'
import { supabase } from '../../../supabase'
import Interrupteur from '../../../components/admin/Interrupteur'
import { enregistrerProduit, optionsParDefaut, estProposee, appliquerCategoriesOption } from '../produits/donnees'
import { useNotifications } from '../../../context/NotificationContext'
import { calculerPrixSuggere, coutFrais } from '../../../utils/prixSuggere'

// Bibliothèque des pièces : ce que vous achetez et transformez (sert au prix conseillé des produits).
//  - Pièces (table morceaux), rangées par catégorie, avec leurs relevés de prix d'achat (observations_marche)
//  - Méthodes de préparation (profils_preparation) et leurs frais (frais_variables_profil)
//  - Colonne « Vente » : prix et mise en vente du produit lié, sans quitter la page

const AUJOURDHUI = new Date().toISOString().slice(0, 10)
const champ = 'px-2 py-1 rounded border text-sm outline-none focus:border-[var(--f-accent)]'
const champStyle = { borderColor: 'var(--f-border)', background: 'var(--f-bg)', color: 'var(--f-heading)' }
const champDiscret = { borderColor: 'transparent', background: 'transparent', color: 'var(--f-heading)' }
const euros = n => `${(parseFloat(n) || 0).toFixed(2)} €`
const grouper = (lignes, cle) => (lignes || []).reduce((acc, l) => { (acc[l[cle]] ||= []).push(l); return acc }, {})

// Champ texte/nombre enregistré quand on quitte le champ (ou Entrée)
function ChampSurPlace({ valeur, onValide, type = 'text', className = '', style = champDiscret, ...props }) {
  return (
    <input type={type} defaultValue={valeur ?? ''} key={String(valeur)}
      onBlur={e => { if (String(e.target.value) !== String(valeur ?? '')) onValide(e.target.value) }}
      onKeyDown={e => e.key === 'Enter' && e.currentTarget.blur()}
      className={`${champ} ${className}`} style={style} {...props} />
  )
}

// ── Relevés de prix d'une pièce ──────────────────────────────────────────────
function Releves({ piece, releves, onAjoute, onSupprime }) {
  const vide = { prix_kg: '', poids_g: '', prix_piece: '', magasin: '', date_observation: AUJOURDHUI }
  const [f, setF] = useState(vide)

  // Prix/kg, poids et prix de la pièce se complètent : deux suffisent pour calculer le troisième
  function maj(cle, v) {
    const n = { ...f, [cle]: v }
    const kg = parseFloat(n.prix_kg), g = parseInt(n.poids_g), p = parseFloat(n.prix_piece)
    if ((cle === 'prix_kg' || cle === 'poids_g') && kg > 0 && g > 0) n.prix_piece = ((kg * g) / 1000).toFixed(2)
    else if (cle === 'prix_piece' && p > 0 && g > 0) n.prix_kg = ((p / g) * 1000).toFixed(2)
    setF(n)
  }

  async function ajouter() {
    if (!f.prix_kg && !f.prix_piece) return
    await onAjoute({
      morceau_id: piece.id,
      prix_kg: parseFloat(f.prix_kg) || null,
      poids_g: parseInt(f.poids_g) || null,
      prix_piece: parseFloat(f.prix_piece) || null,
      magasin: f.magasin || '',
      date_observation: f.date_observation || AUJOURDHUI,
    })
    setF(vide)
  }

  return (
    <div className="flex flex-col gap-2">
      <p className="text-xs" style={{ color: 'var(--f-muted)' }}>
        Relevés de prix d'achat — la moyenne sert au calcul du prix conseillé.
      </p>
      <div className="flex flex-wrap items-end gap-2 rounded-lg p-2" style={{ background: 'var(--f-bg-subtle)' }}
        onKeyDown={e => e.key === 'Enter' && ajouter()}>
        {[['prix_kg', '€/kg', 'w-20'], ['poids_g', 'Poids (g)', 'w-24'], ['prix_piece', 'Prix pièce €', 'w-24']].map(([k, label, w]) => (
          <label key={k} className="flex flex-col text-[11px]" style={{ color: 'var(--f-muted)' }}>{label}
            <input type="number" step="0.01" min="0" value={f[k]} onChange={e => maj(k, e.target.value)} className={`${champ} ${w}`} style={champStyle} />
          </label>
        ))}
        <label className="flex flex-col text-[11px]" style={{ color: 'var(--f-muted)' }}>Magasin
          <input value={f.magasin} onChange={e => maj('magasin', e.target.value)} className={`${champ} w-32`} style={champStyle} />
        </label>
        <label className="flex flex-col text-[11px]" style={{ color: 'var(--f-muted)' }}>Date
          <input type="date" value={f.date_observation} onChange={e => maj('date_observation', e.target.value)} className={champ} style={champStyle} />
        </label>
        <button onClick={ajouter} className="px-3 py-1.5 rounded-lg text-sm font-semibold" style={{ background: 'var(--f-accent)', color: '#fff' }}>Ajouter</button>
      </div>
      {releves.length === 0 && <p className="text-xs" style={{ color: 'var(--f-muted)' }}>Aucun relevé : le prix conseillé ne peut pas être calculé.</p>}
      {releves.map(o => (
        <div key={o.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs px-2" style={{ color: 'var(--f-text)' }}>
          <span className="w-20" style={{ color: 'var(--f-muted)' }}>{o.date_observation ? new Date(o.date_observation).toLocaleDateString('fr-FR') : '—'}</span>
          <span className="w-28 truncate">{o.magasin || '—'}</span>
          <span className="w-20">{o.prix_kg ? `${parseFloat(o.prix_kg).toFixed(2)} €/kg` : '—'}</span>
          <span className="w-16">{o.poids_g ? `${o.poids_g} g` : '—'}</span>
          <span className="w-20">{o.prix_piece ? euros(o.prix_piece) : ''}</span>
          <button onClick={() => onSupprime(o)} title="Supprimer ce relevé" style={{ color: 'var(--f-danger)' }}><Trash2 size={13} /></button>
        </div>
      ))}
    </div>
  )
}

// ── Épices & inserts proposés aux clients pour une catégorie ─────────────────
// Pastille orange = proposée sur tous les produits de la catégorie (même réglage que la page Épices & inserts)
function OptionsCategorie({ cat, d, action }) {
  async function basculer(table, o) {
    const toutes = d.categories.map(c => c.id)
    const actuelles = o.categories == null ? toutes : o.categories
    const suivantes = actuelles.includes(cat.id) ? actuelles.filter(x => x !== cat.id) : [...actuelles, cat.id]
    const valeur = suivantes.length === toutes.length ? null : suivantes
    action(async () => {
      try {
        const { ajoutes, retires } = await appliquerCategoriesOption(table, o.id, valeur)
        action(null, null, `« ${o.nom} » ${actuelles.includes(cat.id) ? `retirée des ${cat.nom.toLowerCase()} (${retires} produit(s))` : `proposée pour ${cat.nom.toLowerCase()} (${ajoutes} produit(s))`}`)
        return {}
      } catch (e) { return { error: e } }
    })
  }

  return (
    <div className="flex flex-col gap-2 px-3 py-2 border-b" style={{ borderColor: 'var(--f-border)', background: 'var(--f-bg-subtle)' }}>
      {[['epices', 'Épices'], ['inserts', 'Inserts']].map(([table, titre]) => {
        const options = d[table].filter(o => o.visible !== false)
        return (
          <div key={table} className="flex flex-wrap items-center gap-1">
            <span className="text-xs w-16 shrink-0" style={{ color: 'var(--f-muted)' }}>{titre}</span>
            {options.length === 0 && <span className="text-xs" style={{ color: 'var(--f-muted)' }}>aucune</span>}
            {options.map(o => {
              const on = estProposee(o, cat.id)
              return (
                <button key={o.id} type="button" onClick={() => basculer(table, o)}
                  className="text-xs px-2 py-0.5 rounded-full border transition-colors"
                  title={on ? 'Proposée — cliquer pour la retirer de cette catégorie' : 'Non proposée — cliquer pour la proposer'}
                  style={on
                    ? { background: 'rgba(217,113,43,0.18)', borderColor: 'var(--f-accent)', color: 'var(--f-heading)' }
                    : { background: 'transparent', borderColor: 'var(--f-border)', color: 'var(--f-muted)' }}>
                  {o.nom}
                </button>
              )
            })}
          </div>
        )
      })}
      <p className="text-[11px]" style={{ color: 'var(--f-muted)' }}>
        Orange = proposée au client sur tous les produits de la catégorie. Un produit peut être ajusté à part depuis sa fiche.
      </p>
    </div>
  )
}

// ── Détail du prix conseillé d'une pièce ─────────────────────────────────────
function DetailCalcul({ piece, c, frais }) {
  if (!c.donneesSuffisantes) {
    return <p className="text-xs" style={{ color: 'var(--f-muted)' }}>Ajoutez un relevé (€/kg et poids) pour obtenir le prix conseillé.</p>
  }
  const ligne = (label, detail, montant, fort) => (
    <div key={label} className="flex items-baseline gap-2 text-xs" style={{ color: fort ? 'var(--f-heading)' : 'var(--f-text)', fontWeight: fort ? 600 : 400 }}>
      <span className="flex-1">{label}{detail && <span style={{ color: 'var(--f-muted)', fontWeight: 400 }}> · {detail}</span>}</span>
      <span style={{ fontVariantNumeric: 'tabular-nums' }}>{montant}</span>
    </div>
  )
  const dt = c.detail
  return (
    <div className="flex flex-col gap-1 rounded-lg p-3" style={{ background: 'var(--f-bg-subtle)' }}>
      <p className="text-xs font-semibold mb-1" style={{ color: 'var(--f-accent)' }}>Détail du prix conseillé</p>
      {ligne('Matière', `${c.prixKg.toFixed(2)} €/kg × ${c.poidsG} g`, euros(dt.coutMatiere))}
      {frais.length === 0 && ligne('Frais de préparation', piece.profil_id ? 'aucun frais' : 'aucune méthode', euros(0))}
      {frais.map(f => ligne(f.label, `${euros(f.montant)}${(parseInt(f.quantite) || 1) > 1 ? ` × ${f.quantite}` : ''}${f.type_calcul === 'poids' ? ' au kg' : ''}`, euros(coutFrais(f, c.poidsG))))}
      {ligne('Part de tournée', `${euros(dt.totalTournee)} ÷ ${dt.nbPiecesTournee} pièces`, euros(dt.fraisTournee))}
      {ligne("Main-d'œuvre", `${piece.temps_prep_min || 0} min × ${dt.tauxHoraire} €/h`, euros(dt.mainOeuvre))}
      <div className="border-t my-1" style={{ borderColor: 'var(--f-border)' }} />
      {ligne('Prix de revient', '', euros(c.prixRevient), true)}
      {ligne('Marge', `${c.marge} %`, '')}
      {ligne('Charges sur la vente', 'cotisations, paiement', euros(c.charges))}
      {ligne('Prix conseillé', "arrondi à l'euro", `${c.prix} €`, true)}
    </div>
  )
}

// ── Onglet Pièces ────────────────────────────────────────────────────────────
function OngletPieces({ d, action }) {
  const navigate = useNavigate()
  const [ouverte, setOuverte] = useState(null)
  const [nouvelles, setNouvelles] = useState({}) // nom saisi par catégorie
  const [nouvelleCat, setNouvelleCat] = useState('')
  const [optionsOuvertes, setOptionsOuvertes] = useState(null) // catégorie dont on règle les épices

  const produitsParPiece = useMemo(() => grouper(d.produits, 'morceau_id'), [d.produits])
  const calcul = m => calculerPrixSuggere(m, { observations: d.obsParPiece[m.id] || [], fraisProfil: d.fraisParMethode[m.profil_id] || [], config: d.config })

  // Crée le produit en brouillon (nom, prix conseillé, options de la catégorie) puis ouvre sa fiche pour les photos
  async function mettreEnVente(m, c) {
    try {
      const id = await enregistrerProduit({
        ...optionsParDefaut(d, m.categorie_id),
        nom: m.nom, prix: c.donneesSuffisantes ? c.prix : 0, morceau_id: m.id, categorie_id: m.categorie_id,
        visible: false, photos: [],
      })
      action(null, null, `« ${m.nom} » créé en brouillon : ajoutez une photo, puis mettez-le en vente.`)
      navigate(`/admin/produits?edit=${id}`)
    } catch (e) {
      action(null, null, 'Produit non créé : ' + e.message)
    }
  }

  function changerPrix(produit, valeur) {
    const prix = parseFloat(String(valeur).replace(',', '.'))
    if (!(prix >= 0)) return action(null, null, 'Prix invalide.')
    if (produit.visible && !(prix > 0)) return action(null, null, "Un produit en vente doit avoir un prix : retirez-le d'abord de la boutique.")
    action(() => supabase.from('produits').update({ prix }).eq('id', produit.id), `Prix de « ${produit.nom} » : ${prix.toFixed(2)} €`)
  }

  function basculerVente(produit) {
    if (!produit.visible && !(parseFloat(produit.prix) > 0)) return action(null, null, `« ${produit.nom} » n'a pas de prix : indiquez-le avant de le mettre en vente.`)
    action(() => supabase.from('produits').update({ visible: !produit.visible }).eq('id', produit.id),
      `« ${produit.nom} » ${produit.visible ? 'retiré de la boutique' : 'mis en vente'}`)
  }

  function deplacerCategorie(index, sens) {
    const liste = [...d.categories]
    const cible = index + sens
    if (cible < 0 || cible >= liste.length) return
    ;[liste[index], liste[cible]] = [liste[cible], liste[index]]
    action(async () => {
      await Promise.all(liste.map((c, i) => (c.ordre !== i + 1 ? supabase.from('categories').update({ ordre: i + 1 }).eq('id', c.id) : null)))
    })
  }

  return (
    <div className="flex flex-col gap-5">
      {d.categories.map((cat, i) => {
        const pieces = d.pieces.filter(m => m.categorie_id === cat.id)
        return (
          <section key={cat.id} className="rounded-2xl border overflow-hidden" style={{ borderColor: 'var(--f-border)', background: 'var(--f-card)' }}>
            <header className="flex flex-wrap items-center gap-2 px-3 py-2 border-b" style={{ borderColor: 'var(--f-border)', background: 'var(--f-sidebar)' }}>
              <div className="flex flex-col">
                <button onClick={() => deplacerCategorie(i, -1)} disabled={i === 0} title="Monter" style={{ color: 'var(--f-muted)', opacity: i === 0 ? 0.3 : 1 }}><ChevronUp size={14} /></button>
                <button onClick={() => deplacerCategorie(i, 1)} disabled={i === d.categories.length - 1} title="Descendre" style={{ color: 'var(--f-muted)', opacity: i === d.categories.length - 1 ? 0.3 : 1 }}><ChevronDown size={14} /></button>
              </div>
              <ChampSurPlace valeur={cat.nom} className="text-lg f-display flex-1 min-w-[120px]" style={{ ...champDiscret, color: 'var(--f-accent)' }}
                onValide={v => v.trim() && action(() => supabase.from('categories').update({ nom: v.trim() }).eq('id', cat.id), 'Catégorie renommée')} />
              <label className="flex items-center gap-1.5 text-xs" style={{ color: 'var(--f-text)' }} title="Affiche aux clients (boutique et fiche produit) : « perte d'environ 30 % du poids en séchant ». À cocher pour ce qu'ils font sécher chez eux.">
                <input type="checkbox" checked={!!cat.est_viande} style={{ accentColor: 'var(--f-accent)' }}
                  onChange={e => action(() => supabase.from('categories').update({ est_viande: e.target.checked }).eq('id', cat.id))} />
                Avertir : perte au séchage
              </label>
              <button type="button" onClick={() => setOptionsOuvertes(optionsOuvertes === cat.id ? null : cat.id)}
                className="flex items-center gap-1 text-xs px-2 py-1 rounded-lg border hover:bg-white/5"
                style={optionsOuvertes === cat.id ? { borderColor: 'var(--f-accent)', color: 'var(--f-heading)' } : { borderColor: 'var(--f-border)', color: 'var(--f-text)' }}
                title="Choisir les épices et inserts proposés aux clients pour cette catégorie">
                <Sprout size={13} /> Épices & inserts ({d.epices.filter(o => estProposee(o, cat.id)).length + d.inserts.filter(o => estProposee(o, cat.id)).length})
              </button>
              <span className="text-xs" style={{ color: 'var(--f-muted)' }}>{pieces.length} pièce(s)</span>
              <button title="Supprimer la catégorie" style={{ color: 'var(--f-danger)', opacity: pieces.length ? 0.3 : 1 }}
                onClick={() => (pieces.length
                  ? action(null, null, `Videz d'abord la catégorie (${pieces.length} pièce(s)).`)
                  : action(() => supabase.from('categories').delete().eq('id', cat.id), 'Catégorie supprimée', null, `Supprimer la catégorie « ${cat.nom} » ?`))}>
                <Trash2 size={15} />
              </button>
            </header>
            {optionsOuvertes === cat.id && <OptionsCategorie cat={cat} d={d} action={action} />}

            {pieces.length > 0 && (
              <div className="hidden md:flex gap-3 px-3 pt-2 text-[10px] uppercase tracking-wider" style={{ color: 'var(--f-muted)' }}>
                <span className="w-5" /><span className="flex-1">Pièce</span><span className="w-40">Méthode de préparation</span>
                <span className="w-20">Prépa (min)</span><span className="w-36 text-right">Achat moyen</span><span className="w-24 text-right">Prix conseillé</span><span className="w-48 text-right">Vente (boutique)</span><span className="w-16" />
              </div>
            )}
            {pieces.map(m => {
              const c = calcul(m)
              const nbReleves = (d.obsParPiece[m.id] || []).length
              const produits = produitsParPiece[m.id] || []
              const produit = produits.find(p => p.visible) || produits[0]
              const sousConseille = produit && c.donneesSuffisantes && parseFloat(produit.prix) < c.prix
              return (
                <div key={m.id} className="border-b last:border-b-0" style={{ borderColor: 'var(--f-border)', opacity: m.actif === false ? 0.5 : 1 }}>
                  <div className="flex flex-wrap md:flex-nowrap items-center gap-3 px-3 py-1.5">
                    <button onClick={() => setOuverte(ouverte === m.id ? null : m.id)} title="Relevés de prix" style={{ color: 'var(--f-muted)' }}>
                      <ChevronRight size={16} style={{ transform: ouverte === m.id ? 'rotate(90deg)' : 'none' }} />
                    </button>
                    <div className="flex-1 min-w-[140px] flex items-center gap-2">
                      <ChampSurPlace valeur={m.nom} className="flex-1 min-w-0 font-medium"
                        onValide={v => v.trim() && action(() => supabase.from('morceaux').update({ nom: v.trim() }).eq('id', m.id))} />
                    </div>
                    <select value={m.profil_id || ''} className={`${champ} w-40`} style={champStyle}
                      onChange={e => action(() => supabase.from('morceaux').update({ profil_id: e.target.value || null }).eq('id', m.id))}>
                      <option value="">— Aucune —</option>
                      {d.methodes.map(p => <option key={p.id} value={p.id}>{p.nom}</option>)}
                    </select>
                    <ChampSurPlace type="number" min="0" valeur={m.temps_prep_min || 0} className="w-20 text-right" style={champStyle}
                      onValide={v => action(() => supabase.from('morceaux').update({ temps_prep_min: parseInt(v) || 0 }).eq('id', m.id))} />
                    <button onClick={() => setOuverte(ouverte === m.id ? null : m.id)} className="w-36 text-right text-xs whitespace-nowrap" style={{ color: 'var(--f-text)' }}
                      title={nbReleves ? `Moyenne de ${nbReleves} relevé(s) de prix` : ''}>
                      {c.donneesSuffisantes ? (
                        <>
                          <span className="block text-sm font-medium" style={{ color: 'var(--f-heading)' }}>{euros(c.detail.coutMatiere)}<span className="text-xs font-normal" style={{ color: 'var(--f-muted)' }}> / pièce</span></span>
                          <span className="block" style={{ color: 'var(--f-muted)' }}>{c.prixKg.toFixed(2)} €/kg × {c.poidsG} g</span>
                        </>
                      ) : <span style={{ color: 'var(--f-soft-danger)' }}>aucun relevé</span>}
                    </button>
                    <button onClick={() => setOuverte(ouverte === m.id ? null : m.id)} className="w-24 text-right font-semibold"
                      style={{ color: 'var(--f-accent)' }} title="Voir le détail du calcul">
                      {c.donneesSuffisantes ? `${c.prix} €` : '—'}
                    </button>
                    <div className="w-48 flex items-center justify-end gap-2">
                      {produit ? (
                        <>
                          <ChampSurPlace type="number" step="0.01" min="0" valeur={produit.prix} className="w-20 text-right"
                            style={{ ...champStyle, color: sousConseille ? 'var(--f-soft-danger)' : 'var(--f-heading)' }}
                            title={sousConseille ? `En dessous du prix conseillé (${c.prix} €)` : 'Prix de vente en boutique'}
                            onValide={v => changerPrix(produit, v)} />
                          <span className="text-xs" style={{ color: 'var(--f-muted)' }}>€</span>
                          <Interrupteur actif={produit.visible} onClick={() => basculerVente(produit)} />
                          <button onClick={() => navigate(`/admin/produits?edit=${produit.id}`)} style={{ color: 'var(--f-text)' }}
                            title={`Ouvrir la fiche produit (photos, description…)${produits.length > 1 ? ` — ${produits.length} produits utilisent cette pièce` : ''}`}>
                            <Pencil size={14} />
                          </button>
                        </>
                      ) : (
                        <button onClick={() => mettreEnVente(m, c)} className="flex items-center gap-1 text-xs px-2 py-1 rounded-lg border hover:bg-white/5"
                          style={{ borderColor: 'var(--f-border)', color: 'var(--f-text)' }}
                          title="Crée le produit en brouillon avec le prix conseillé, puis ouvre sa fiche pour ajouter une photo">
                          <Store size={13} /> Mettre en vente
                        </button>
                      )}
                    </div>
                    <div className="w-16 flex justify-end gap-1">
                      <button title={m.actif === false ? 'Réactiver' : 'Désactiver (n\'apparaît plus dans les listes)'} style={{ color: 'var(--f-text)' }}
                        onClick={() => action(() => supabase.from('morceaux').update({ actif: m.actif === false }).eq('id', m.id))}>
                        {m.actif === false ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                      <button title="Supprimer" style={{ color: 'var(--f-danger)' }}
                        onClick={() => (d.produits.some(p => p.morceau_id === m.id)
                          ? action(null, null, `Impossible : un produit utilise « ${m.nom} ». Désactivez-la plutôt (œil).`)
                          : action(() => supabase.from('morceaux').delete().eq('id', m.id), 'Pièce supprimée',
                          'Impossible : un produit utilise cette pièce. Désactivez-la plutôt (œil).',
                          `Supprimer « ${m.nom} » et ses relevés de prix ?`))}>
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                  {ouverte === m.id && (
                    <div className="flex flex-col lg:flex-row gap-4 pl-10 pr-2 pb-3">
                      <div className="flex flex-col gap-3 lg:w-80 shrink-0">
                        <label className="flex items-center gap-2 text-xs" style={{ color: 'var(--f-muted)' }}>
                          Catégorie de la pièce :
                          <select value={m.categorie_id} className={`${champ} flex-1`} style={champStyle}
                            onChange={e => {
                              const nouvelle = d.categories.find(x => String(x.id) === e.target.value)
                              action(() => supabase.from('morceaux').update({ categorie_id: e.target.value }).eq('id', m.id),
                                `« ${m.nom} » déplacée dans ${nouvelle?.nom}`)
                            }}>
                            {d.categories.map(x => <option key={x.id} value={x.id}>{x.nom}</option>)}
                          </select>
                        </label>
                        <DetailCalcul piece={m} c={c} frais={d.fraisParMethode[m.profil_id] || []} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <Releves piece={m} releves={d.obsParPiece[m.id] || []}
                          onAjoute={payload => action(() => supabase.from('observations_marche').insert(payload), 'Relevé ajouté')}
                          onSupprime={o => action(() => supabase.from('observations_marche').delete().eq('id', o.id))} />
                      </div>
                    </div>
                  )}
                </div>
              )
            })}

            <div className="flex gap-2 px-3 py-2" style={{ background: 'var(--f-bg-subtle)' }}>
              <input value={nouvelles[cat.id] || ''} onChange={e => setNouvelles(n => ({ ...n, [cat.id]: e.target.value }))}
                placeholder={`Nouvelle pièce ${cat.nom.toLowerCase()}… (Entrée)`}
                onKeyDown={e => {
                  const nom = (nouvelles[cat.id] || '').trim()
                  if (e.key !== 'Enter' || !nom) return
                  setNouvelles(n => ({ ...n, [cat.id]: '' }))
                  action(() => supabase.from('morceaux').insert({ nom, categorie_id: cat.id, profil_id: null, temps_prep_min: 0, actif: true }), `« ${nom} » ajoutée`)
                }}
                className={`${champ} flex-1`} style={champStyle} />
            </div>
          </section>
        )
      })}

      <div className="flex gap-2">
        <input value={nouvelleCat} onChange={e => setNouvelleCat(e.target.value)} placeholder="Nouvelle catégorie (ex : Agneau)… (Entrée)"
          onKeyDown={e => {
            const nom = nouvelleCat.trim()
            if (e.key !== 'Enter' || !nom) return
            setNouvelleCat('')
            action(() => supabase.from('categories').insert({ nom, ordre: d.categories.length + 1, est_viande: true }), `Catégorie « ${nom} » ajoutée`)
          }}
          className={`${champ} flex-1 py-2`} style={champStyle} />
      </div>
    </div>
  )
}

// ── Onglet Méthodes de préparation ───────────────────────────────────────────
function OngletMethodes({ d, action }) {
  const [nouvelle, setNouvelle] = useState('')
  const [nouveauxFrais, setNouveauxFrais] = useState({})
  const fraisVide = { label: '', montant: '', quantite: '1', type_calcul: 'fixe' }

  function ajouterFrais(methode) {
    const f = nouveauxFrais[methode.id] || fraisVide
    if (!f.label.trim() || !(parseFloat(f.montant) >= 0)) return
    setNouveauxFrais(n => ({ ...n, [methode.id]: fraisVide }))
    action(() => supabase.from('frais_variables_profil').insert({
      profil_id: methode.id, label: f.label.trim(), montant: parseFloat(f.montant) || 0,
      quantite: parseInt(f.quantite) || 1, type_calcul: f.type_calcul,
      ordre: (d.fraisParMethode[methode.id]?.length || 0) + 1,
    }), 'Frais ajouté')
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-xs" style={{ color: 'var(--f-muted)' }}>
        Une méthode regroupe les consommables d'une préparation (sel, épices de base, sachet sous vide, sciure…).
        Chaque pièce de la bibliothèque utilise une méthode. « Au kg » = multiplié par le poids de la pièce.
      </p>
      {d.methodes.map(p => {
        const frais = d.fraisParMethode[p.id] || []
        const utilisateurs = d.pieces.filter(m => m.profil_id === p.id).length
        const nf = nouveauxFrais[p.id] || fraisVide
        const majNf = (k, v) => setNouveauxFrais(n => ({ ...n, [p.id]: { ...nf, [k]: v } }))
        return (
          <section key={p.id} className="rounded-2xl border overflow-hidden" style={{ borderColor: 'var(--f-border)', background: 'var(--f-card)' }}>
            <header className="flex items-center gap-2 px-3 py-2 border-b" style={{ borderColor: 'var(--f-border)', background: 'var(--f-sidebar)' }}>
              <ChampSurPlace valeur={p.nom} className="text-lg f-display flex-1" style={{ ...champDiscret, color: 'var(--f-accent)' }}
                onValide={v => v.trim() && action(() => supabase.from('profils_preparation').update({ nom: v.trim() }).eq('id', p.id))} />
              <span className="text-xs" style={{ color: 'var(--f-muted)' }}>utilisée par {utilisateurs} pièce(s) · ex. pièce de 1 kg : {euros(frais.reduce((s, f) => s + coutFrais(f, 1000), 0))}</span>
              <button title="Supprimer la méthode" style={{ color: 'var(--f-danger)', opacity: utilisateurs ? 0.3 : 1 }}
                onClick={() => (utilisateurs
                  ? action(null, null, `Utilisée par ${utilisateurs} pièce(s) : changez d'abord leur méthode.`)
                  : action(async () => {
                    await supabase.from('frais_variables_profil').delete().eq('profil_id', p.id)
                    return supabase.from('profils_preparation').delete().eq('id', p.id)
                  }, 'Méthode supprimée', null, `Supprimer la méthode « ${p.nom} » et ses frais ?`))}>
                <Trash2 size={15} />
              </button>
            </header>
            {frais.map(f => (
              <div key={f.id} className="flex flex-wrap items-center gap-2 px-3 py-1.5 border-b" style={{ borderColor: 'var(--f-border)' }}>
                <ChampSurPlace valeur={f.label} className="flex-1 min-w-[140px]"
                  onValide={v => v.trim() && action(() => supabase.from('frais_variables_profil').update({ label: v.trim() }).eq('id', f.id))} />
                <ChampSurPlace type="number" step="0.01" min="0" valeur={f.montant} className="w-20 text-right" style={champStyle}
                  onValide={v => action(() => supabase.from('frais_variables_profil').update({ montant: parseFloat(v) || 0 }).eq('id', f.id))} />
                <span className="text-xs" style={{ color: 'var(--f-muted)' }}>€ ×</span>
                <ChampSurPlace type="number" min="1" valeur={f.quantite || 1} className="w-14 text-right" style={champStyle}
                  onValide={v => action(() => supabase.from('frais_variables_profil').update({ quantite: parseInt(v) || 1 }).eq('id', f.id))} />
                <select value={f.type_calcul || 'fixe'} className={champ} style={champStyle}
                  onChange={e => action(() => supabase.from('frais_variables_profil').update({ type_calcul: e.target.value }).eq('id', f.id))}>
                  <option value="fixe">par pièce</option>
                  <option value="poids">au kg</option>
                </select>
                <button title="Supprimer" style={{ color: 'var(--f-danger)' }}
                  onClick={() => action(() => supabase.from('frais_variables_profil').delete().eq('id', f.id))}><Trash2 size={14} /></button>
              </div>
            ))}
            <div className="flex flex-wrap items-center gap-2 px-3 py-2" style={{ background: 'var(--f-bg-subtle)' }}
              onKeyDown={e => e.key === 'Enter' && ajouterFrais(p)}>
              <input value={nf.label} onChange={e => majNf('label', e.target.value)} placeholder="Nouveau frais (ex : Sachet sous vide)"
                className={`${champ} flex-1 min-w-[140px]`} style={champStyle} />
              <input type="number" step="0.01" min="0" value={nf.montant} onChange={e => majNf('montant', e.target.value)} placeholder="€"
                className={`${champ} w-20`} style={champStyle} />
              <span className="text-xs" style={{ color: 'var(--f-muted)' }}>×</span>
              <input type="number" min="1" value={nf.quantite} onChange={e => majNf('quantite', e.target.value)} className={`${champ} w-14`} style={champStyle} />
              <select value={nf.type_calcul} onChange={e => majNf('type_calcul', e.target.value)} className={champ} style={champStyle}>
                <option value="fixe">par pièce</option>
                <option value="poids">au kg</option>
              </select>
              <button onClick={() => ajouterFrais(p)} className="p-1.5 rounded" style={{ color: 'var(--f-accent)' }} aria-label="Ajouter"><Plus size={16} /></button>
            </div>
          </section>
        )
      })}
      <input value={nouvelle} onChange={e => setNouvelle(e.target.value)} placeholder="Nouvelle méthode (ex : Salaison sèche)… (Entrée)"
        onKeyDown={e => {
          const nom = nouvelle.trim()
          if (e.key !== 'Enter' || !nom) return
          setNouvelle('')
          action(() => supabase.from('profils_preparation').insert({ nom }), `Méthode « ${nom} » ajoutée`)
        }}
        className={`${champ} py-2`} style={champStyle} />
    </div>
  )
}

function Bibliotheque({ onglet = 'pieces' }) {
  const { notifier, confirmer } = useNotifications()
  const [d, setD] = useState(null)

  const charger = useCallback(async () => {
    const [cats, pieces, obs, methodes, frais, config, produits, epices, inserts] = await Promise.all([
      supabase.from('categories').select('*').order('ordre', { nullsFirst: false }).order('nom'),
      supabase.from('morceaux').select('*').order('nom'),
      supabase.from('observations_marche').select('*').order('date_observation', { ascending: false }),
      supabase.from('profils_preparation').select('*').order('nom'),
      supabase.from('frais_variables_profil').select('*').order('ordre'),
      supabase.from('config_calculateur').select('*'),
      supabase.from('produits').select('id, nom, prix, visible, morceau_id').order('nom'),
      supabase.from('epices').select('id, nom, visible, categories').order('nom'),
      supabase.from('inserts').select('id, nom, visible, categories').order('nom'),
    ])
    setD({
      categories: cats.data || [], pieces: pieces.data || [], methodes: methodes.data || [],
      obsParPiece: grouper(obs.data, 'morceau_id'), fraisParMethode: grouper(frais.data, 'profil_id'),
      config: config.data || [], produits: produits.data || [],
      epices: epices.data || [], inserts: inserts.data || [],
    })
  }, [])

  useEffect(() => { charger() }, [charger])

  // Exécute une écriture, affiche le résultat, recharge. `question` = confirmation préalable.
  // `messageErreur` remplace le message technique en cas d'échec (ex : pièce utilisée par un produit).
  async function action(travail, succes, messageErreur, question) {
    if (!travail) return notifier(messageErreur, 'info')
    if (question && !(await confirmer(question, { danger: true }))) return
    const r = await travail()
    const erreur = Array.isArray(r) ? r.find(x => x?.error)?.error : r?.error
    if (erreur) notifier(messageErreur || 'Modification non enregistrée : ' + erreur.message, 'erreur')
    else if (succes) notifier(succes)
    charger()
  }

  if (!d) return <p style={{ color: 'var(--f-muted)' }}>Chargement de la bibliothèque…</p>

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="text-2xl" style={{ color: 'var(--f-heading)' }}>{onglet === 'pieces' ? 'Bibliothèque des pièces' : 'Méthodes de préparation'}</h2>
        <p className="text-xs" style={{ color: 'var(--f-muted)' }}>
          {onglet === 'pieces'
            ? "Ce que vous achetez, son prix conseillé et son prix en boutique. Cliquez un prix conseillé pour voir le détail. Tout s'enregistre automatiquement."
            : "Les frais de chaque préparation, ajoutés au prix conseillé des pièces qui l'utilisent. Tout s'enregistre automatiquement."}
        </p>
      </div>
      {onglet === 'pieces' ? <OngletPieces d={d} action={action} /> : <OngletMethodes d={d} action={action} />}
    </div>
  )
}

export default Bibliotheque
