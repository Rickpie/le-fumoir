import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'
import { ChevronDown, ChevronUp, ChevronRight, Trash2, Eye, EyeOff, Plus, Pencil, Sprout, Search, Sparkles, Camera } from 'lucide-react'
import { supabase } from '../../../supabase'
import Interrupteur from '../../../components/admin/Interrupteur'
import {
  chargerCatalogue, enregistrerProduit, optionsParDefaut, estProposee, appliquerCategoriesOption, produitVide,
  calculerAlignements, texteAlignements, appliquerAlignements,
} from '../produits/donnees'
import EditeurProduit from '../produits/EditeurProduit'
import { Vignette, ChampPrix, LigneProduit, PrixAFixer } from './LigneProduit'
import ImportReleves from './ImportReleves'
import { useNotifications } from '../../../context/NotificationContext'
import { calculerPrixSuggere, coutFrais } from '../../../utils/prixSuggere'
import { illustrationPour } from '../../../utils/illustration'
import { envoyerPhoto } from '../../../utils/photos'
import { deuxDecimales } from '../../../utils/montant'

// Bibliothèque : la page centrale du catalogue. Une ligne = une pièce achetée + le(s) produit(s) vendu(s) avec.
//  - Pièces (table morceaux), rangées par catégorie, avec leurs relevés de prix d'achat (observations_marche)
//  - Méthodes de préparation (profils_preparation) et leurs frais (frais_variables_profil)
//  - Colonne « Vente » : prix et mise en vente du produit lié, sans quitter la page

const AUJOURDHUI = new Date().toISOString().slice(0, 10)
const champ = 'px-2 py-1 rounded border text-sm outline-none focus:border-[var(--f-accent)]'
const champStyle = { borderColor: 'var(--f-border)', background: 'var(--f-bg)', color: 'var(--f-heading)' }
const champDiscret = { borderColor: 'transparent', background: 'transparent', color: 'var(--f-heading)' }
// Unité de la pièce : au kg (poids en g) ou au litre (volume en ml)
const unites = piece => (piece?.unite === 'L' ? { prix: '€/L', qte: 'ml', qteLong: 'Volume (ml)' } : { prix: '€/kg', qte: 'g', qteLong: 'Poids (g)' })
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
  const [tout, setTout] = useState(false) // liste courte : les 5 plus récents, le reste sur demande
  const visibles = tout ? releves : releves.slice(0, 5)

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
        {[['prix_kg', unites(piece).prix, 'w-20'], ['poids_g', unites(piece).qteLong, 'w-24'], ['prix_piece', 'Prix payé €', 'w-24']].map(([k, label, w]) => (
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
      {visibles.map(o => (
        <div key={o.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs px-2" style={{ color: 'var(--f-text)' }}>
          <span className="w-20" style={{ color: 'var(--f-muted)' }}>{o.date_observation ? new Date(o.date_observation).toLocaleDateString('fr-FR') : '—'}</span>
          <span className="w-28 truncate">{o.magasin || '—'}</span>
          <span className="w-20">{o.prix_kg ? `${parseFloat(o.prix_kg).toFixed(2)} ${unites(piece).prix}` : '—'}</span>
          <span className="w-16">{o.poids_g ? `${o.poids_g} ${unites(piece).qte}` : '—'}</span>
          <span className="w-20">{o.prix_piece ? euros(o.prix_piece) : ''}</span>
          <button onClick={() => onSupprime(o)} title="Supprimer ce relevé" style={{ color: 'var(--f-danger)' }}><Trash2 size={13} /></button>
        </div>
      ))}
      {releves.length > 5 && (
        <button type="button" onClick={() => setTout(t => !t)} className="self-start text-xs px-2" style={{ color: 'var(--f-accent)' }}>
          {tout ? 'Afficher seulement les 5 derniers' : `Voir les ${releves.length} relevés (le prix conseillé les utilise tous)`}
        </button>
      )}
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
      {ligne('Matière', `${c.prixKg.toFixed(2)} ${unites(piece).prix} × ${c.poidsG} ${unites(piece).qte}`, euros(dt.coutMatiere))}
      {frais.length === 0 && ligne('Frais de préparation', piece.profil_id ? 'aucun frais' : 'aucune méthode', euros(0))}
      {frais.map(f => ligne(f.label, `${euros(f.montant)}${(parseInt(f.quantite) || 1) > 1 ? ` × ${f.quantite}` : ''}${f.type_calcul === 'poids' ? ' au kg' : ''}`, euros(coutFrais(f, c.poidsG))))}
      {piece.accompagnement
        ? ligne('Séance de fumoir', 'accompagnement : fumé avec une autre commande', euros(0))
        : piece.fume_avance
        ? ligne('Fumage', `fumé d'avance : ${euros(piece.cout_fumage_kg || 0)} par ${unites(piece).prix.replace('€/', '')}`, euros(dt.fraisTournee))
        : ligne('Part de tournée', `${euros(dt.totalTournee)} ÷ ${dt.nbPiecesTournee} pièces`, euros(dt.fraisTournee))}
      {ligne("Main-d'œuvre", `${piece.temps_prep_min || 0} min × ${dt.tauxHoraire} €/h`, euros(dt.mainOeuvre))}
      <div className="border-t my-1" style={{ borderColor: 'var(--f-border)' }} />
      {ligne('Prix de revient', '', euros(c.prixRevient), true)}
      {ligne('Marge', `${c.marge} % · ${c.margeSource === 'categorie' ? 'propre à la catégorie' : 'par défaut'}`, '')}
      {ligne('Charges sur la vente', 'cotisations, paiement', euros(c.charges))}
      {ligne('Prix conseillé', "arrondi à l'euro", `${c.prix} €`, true)}
    </div>
  )
}

// ── Onglet Pièces : ce que j'achète + ce que je vends ────────────────────────
const FILTRES = [
  { id: 'tout', label: 'Tout' },
  { id: 'vente', label: 'En vente' },
  { id: 'brouillon', label: 'Brouillons' },
  { id: 'a_completer', label: 'À compléter' },
]

// Ce qui manque à une fiche produit (allergènes pas comptés pour l'instant ; conservation = texte commun)
const manquesFiche = p => [
  !p.photo_url && 'photo',
  !p.description?.trim() && 'description',
].filter(Boolean)

function OngletPieces({ d, action, actions, filtreInitial, pieceInitiale }) {
  const { confirmer, demanderTexte } = useNotifications()
  const [ouverte, setOuverte] = useState(pieceInitiale || null)
  // Arrivée depuis l'onglet Méthodes (?piece=…) : on fait défiler jusqu'à la pièce, dépliée et mise en évidence
  useEffect(() => {
    if (!pieceInitiale) return
    const el = document.getElementById(`piece-${pieceInitiale}`)
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }, [pieceInitiale])
  const [nouvelles, setNouvelles] = useState({}) // nom de pièce saisi par catégorie
  const [optionsOuvertes, setOptionsOuvertes] = useState(null) // catégorie dont on règle les épices
  const [importPhotos, setImportPhotos] = useState(false) // fenêtre « Relevés en photo »
  const [filtre, setFiltre] = useState(() => {
    const f = { pas_en_vente: 'brouillon', sans_photo: 'a_completer' }[filtreInitial] || filtreInitial
    return FILTRES.some(x => x.id === f) ? f : 'tout'
  })
  const [recherche, setRecherche] = useState('')

  const produitsParPiece = useMemo(() => grouper(d.produits, 'morceau_id'), [d.produits])
  const idsPieces = useMemo(() => new Set(d.pieces.map(m => m.id)), [d.pieces])
  const nomCategorie = id => d.categories.find(c => c.id === id)?.nom
  // La pièce porte les réglages de sa catégorie : accompagnement, marge propre
  const avecCategorie = m => {
    const cat = d.categories.find(c => c.id === m.categorie_id)
    return { ...m, accompagnement: !!cat?.accompagnement, marge_categorie: cat?.marge ?? null }
  }
  const margeDefaut = parseFloat(d.config.find(c => c.cle === 'marge_defaut')?.valeur) || 30
  const calcul = m => calculerPrixSuggere(avecCategorie(m), { observations: d.obsParPiece[m.id] || [], fraisProfil: d.fraisParMethode[m.profil_id] || [], config: d.config })

  // Filtre et recherche : sur la pièce et ses produits
  const terme = recherche.trim().toLowerCase()
  const produitCorrespond = p => (filtre === 'tout'
    || (filtre === 'vente' && p.visible) || (filtre === 'brouillon' && !p.visible) || (filtre === 'a_completer' && manquesFiche(p).length > 0))
  function pieceVisible(m) {
    const produits = produitsParPiece[m.id] || []
    if (terme && !m.nom.toLowerCase().includes(terme) && !produits.some(p => p.nom.toLowerCase().includes(terme))) return false
    if (filtre === 'tout') return true
    if (filtre === 'brouillon' && produits.length === 0) return true // jamais mise en vente = brouillon
    return produits.some(produitCorrespond)
  }
  const filtreActif = filtre !== 'tout' || !!terme
  const compte = id => {
    if (id === 'tout') return d.pieces.length
    if (id === 'brouillon') return d.produits.filter(p => !p.visible).length + d.pieces.filter(m => !(produitsParPiece[m.id] || []).length).length
    return d.produits.filter(p => (id === 'vente' && p.visible) || (id === 'a_completer' && manquesFiche(p).length > 0)).length
  }
  const sansPiece = d.produits.filter(p => !p.morceau_id || !idsPieces.has(p.morceau_id))
    .filter(p => (!terme || p.nom.toLowerCase().includes(terme)) && produitCorrespond(p))

  async function alignerCategorie(cat) {
    const ids = d.produits.filter(p => (!cat || p.categorie_id === cat.id) && p.morceau_id).map(p => p.id)
    const r = calculerAlignements(d.catalogue, ids)
    if (!r.changements.length) return action(null, null, `${cat ? `Les prix « ${cat.nom} »` : 'Tous les prix'} sont déjà alignés sur les prix conseillés.`)
    if (!(await confirmer(`Aligner ${r.changements.length} prix ${cat ? `« ${cat.nom} » ` : '(toutes catégories) '}sur le prix conseillé ?\n\n${texteAlignements(r)}`))) return
    action(async () => { try { await appliquerAlignements(r.changements); return {} } catch (e) { return { error: e } } },
      `${r.changements.length} prix mis à jour`)
  }

  async function nouvelleCategorie() {
    const nom = (await demanderTexte('Nom de la nouvelle catégorie (ex : Agneau, Volaille…) :', {
      titre: 'Nouvelle catégorie', texteBouton: 'Créer la catégorie',
    }))?.trim()
    if (!nom) return
    const ordre = Math.max(0, ...d.categories.map(c => c.ordre || 0)) + 1
    action(() => supabase.from('categories').insert({ nom, ordre, est_viande: true }),
      `Catégorie « ${nom} » ajoutée en bas de la liste : réglez ses épices avec son bouton « Épices & inserts »`)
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
      {/* Recherche, filtres, nouveau produit */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={15} className="absolute left-2.5 top-1/2 -translate-y-1/2" style={{ color: 'var(--f-muted)' }} />
          <input value={recherche} onChange={e => setRecherche(e.target.value)} placeholder="Rechercher une pièce ou un produit…"
            className={`${champ} w-full pl-8 py-2`} style={champStyle} />
        </div>
        {FILTRES.map(f => (
          <button key={f.id} onClick={() => setFiltre(f.id)} className="text-xs px-2.5 py-1.5 rounded-full border"
            style={filtre === f.id ? { borderColor: 'var(--f-accent)', background: 'rgba(217,113,43,0.15)', color: 'var(--f-heading)' } : { borderColor: 'var(--f-border)', color: 'var(--f-text)' }}>
            {f.label} <span style={{ color: 'var(--f-muted)' }}>{compte(f.id)}</span>
          </button>
        ))}
        <button onClick={() => setImportPhotos(true)} className="flex items-center gap-1 text-sm px-3 py-1.5 rounded-lg border hover:bg-white/5"
          style={{ borderColor: 'var(--f-border)', color: 'var(--f-text)' }} title="Envoyer des photos d'étiquettes : le site lit les prix et remplit les relevés">
          <Camera size={15} /> Relevés en photo
        </button>
        <button onClick={() => alignerCategorie(null)} className="flex items-center gap-1 text-sm px-3 py-1.5 rounded-lg border hover:bg-white/5"
          style={{ borderColor: 'var(--f-border)', color: 'var(--f-text)' }} title="Mettre tous les prix en boutique (et ceux de chaque format) au prix conseillé — la liste s'affiche avant de valider">
          <Sparkles size={15} /> Aligner tous les prix
        </button>
        <button onClick={nouvelleCategorie} className="flex items-center gap-1 text-sm px-3 py-1.5 rounded-lg font-semibold"
          style={{ background: 'var(--f-accent)', color: '#fff' }} title="Créer une catégorie (ex : Agneau)">
          <Plus size={15} /> Nouvelle catégorie
        </button>
      </div>


      {d.categories.map((cat, i) => {
        const toutes = d.pieces.filter(m => m.categorie_id === cat.id)
        const pieces = toutes.filter(pieceVisible)
        if (filtreActif && pieces.length === 0) return null
        return (
          <section key={cat.id} className="rounded-2xl border overflow-hidden" style={{ borderColor: 'var(--f-border)', background: 'var(--f-card)' }}>
            <header className="flex flex-wrap items-center gap-2 px-3 py-2 border-b" style={{ borderColor: 'var(--f-border)', background: 'var(--f-sidebar)' }}>
              <div className="flex flex-col">
                <button onClick={() => deplacerCategorie(i, -1)} disabled={i === 0} title="Monter (ordre dans la Boutique)" style={{ color: 'var(--f-muted)', opacity: i === 0 ? 0.3 : 1 }}><ChevronUp size={14} /></button>
                <button onClick={() => deplacerCategorie(i, 1)} disabled={i === d.categories.length - 1} title="Descendre (ordre dans la Boutique)" style={{ color: 'var(--f-muted)', opacity: i === d.categories.length - 1 ? 0.3 : 1 }}><ChevronDown size={14} /></button>
              </div>
              <div className="relative" title="Illustration de la catégorie : affichée en boutique sur les produits sans photo. Cliquez ou glissez une image pour la changer.">
                <Vignette photo={cat.illustration_url || illustrationPour(cat.nom, '')} taille="w-9 h-9"
                  onFichier={async f => {
                    try {
                      const url = await envoyerPhoto(f)
                      action(() => supabase.from('categories').update({ illustration_url: url }).eq('id', cat.id), `Illustration de « ${cat.nom} » mise à jour`)
                    } catch (e) { action(null, null, 'Image non envoyée : ' + e.message) }
                  }} />
                {cat.illustration_url && (
                  <button onClick={() => action(() => supabase.from('categories').update({ illustration_url: null }).eq('id', cat.id), 'Illustration retirée (dessin par défaut)')}
                    className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full text-[10px] leading-none" style={{ background: 'var(--f-danger)', color: '#fff' }}
                    title="Retirer cette illustration (revenir au dessin par défaut)">×</button>
                )}
              </div>
              <ChampSurPlace valeur={cat.nom} className="text-lg f-display flex-1 min-w-[120px]" style={{ ...champDiscret, color: 'var(--f-accent)' }}
                onValide={v => v.trim() && action(() => supabase.from('categories').update({ nom: v.trim() }).eq('id', cat.id), 'Catégorie renommée')} />
              <label className="flex items-center gap-1.5 text-xs" style={{ color: 'var(--f-text)' }} title="Affiche aux clients (boutique et fiche produit) : « perte d'environ 30 % du poids en séchant ». À cocher pour ce qu'ils font sécher chez eux.">
                <input type="checkbox" checked={!!cat.est_viande} style={{ accentColor: 'var(--f-accent)' }}
                  onChange={e => action(() => supabase.from('categories').update({ est_viande: e.target.checked }).eq('id', cat.id))} />
                Avertir : perte au séchage
              </label>
              <label className="flex items-center gap-1 text-xs" style={{ color: 'var(--f-text)' }}
                title="Marge appliquée au prix conseillé des pièces de cette catégorie. Vide = marge par défaut (Catalogue → Frais & marge).">
                Marge
                <input type="number" min="0" step="1" defaultValue={cat.marge ?? ''} key={`marge${cat.id}${cat.marge}`} placeholder={String(margeDefaut)}
                  onBlur={e => {
                    const v = e.target.value.trim() === '' ? null : parseFloat(e.target.value)
                    if (v === (cat.marge ?? null) || (v !== null && Number.isNaN(v))) return
                    action(() => supabase.from('categories').update({ marge: v }).eq('id', cat.id),
                      v === null ? `« ${cat.nom} » : marge par défaut (${margeDefaut} %)` : `« ${cat.nom} » : marge ${v} % — prix conseillés recalculés`)
                  }}
                  onKeyDown={e => e.key === 'Enter' && e.currentTarget.blur()}
                  className="w-12 px-1.5 py-0.5 rounded border text-xs text-right outline-none focus:border-[var(--f-accent)]"
                  style={{ ...champStyle, color: cat.marge != null ? 'var(--f-accent)' : 'var(--f-muted)', fontWeight: cat.marge != null ? 600 : 400 }} />
                %{cat.marge == null && <span style={{ color: 'var(--f-muted)' }}>(défaut)</span>}
              </label>
              <label className="flex items-center gap-1.5 text-xs" style={{ color: 'var(--f-text)' }}
                title="Huile, sel… fumés en même temps qu'une commande : pas de séance de fumoir dans le prix, pas de prix dégressif, ne se commande pas seul">
                <input type="checkbox" checked={!!cat.accompagnement} style={{ accentColor: 'var(--f-accent)' }}
                  onChange={e => action(() => supabase.from('categories').update({ accompagnement: e.target.checked }).eq('id', cat.id),
                    e.target.checked ? `« ${cat.nom} » : accompagnement (sans séance de fumoir, à commander avec une viande ou un poisson)` : `« ${cat.nom} » : vendu seul, séance de fumoir comprise`)} />
                Accompagnement
              </label>
              <button type="button" onClick={() => setOptionsOuvertes(optionsOuvertes === cat.id ? null : cat.id)}
                className="flex items-center gap-1 text-xs px-2 py-1 rounded-lg border hover:bg-white/5"
                style={optionsOuvertes === cat.id ? { borderColor: 'var(--f-accent)', color: 'var(--f-heading)' } : { borderColor: 'var(--f-border)', color: 'var(--f-text)' }}
                title="Choisir les épices et inserts proposés aux clients pour cette catégorie">
                <Sprout size={13} /> Épices & inserts ({d.epices.filter(o => estProposee(o, cat.id)).length + d.inserts.filter(o => estProposee(o, cat.id)).length})
              </button>
              <button type="button" onClick={() => alignerCategorie(cat)}
                className="flex items-center gap-1 text-xs px-2 py-1 rounded-lg border hover:bg-white/5" style={{ borderColor: 'var(--f-border)', color: 'var(--f-text)' }}
                title="Mettre le prix de vente de chaque produit de la catégorie au prix conseillé (vous verrez la liste avant)">
                <Sparkles size={13} /> Aligner les prix
              </button>
              <span className="text-xs" style={{ color: 'var(--f-muted)' }}>{toutes.length} pièce(s)</span>
              <button title="Supprimer la catégorie" style={{ color: 'var(--f-danger)', opacity: toutes.length ? 0.3 : 1 }}
                onClick={() => {
                  const produitsCat = d.produits.filter(p => p.categorie_id === cat.id)
                  if (toutes.length) return action(null, null, `Videz d'abord la catégorie (${toutes.length} pièce(s)).`)
                  if (produitsCat.length) {
                    return action(null, null, `Impossible : ${produitsCat.length} produit(s) sont rangés dans « ${cat.nom} » (${produitsCat.map(p => p.nom).join(', ')})${produitsCat.some(p => !p.morceau_id || !idsPieces.has(p.morceau_id)) ? ', visibles dans « Produits à relier » en bas de la page' : ''}. Supprimez-les ou changez leur catégorie d'abord.`)
                  }
                  action(() => supabase.from('categories').delete().eq('id', cat.id), 'Catégorie supprimée',
                    `Impossible : des produits utilisent encore « ${cat.nom} ».`, `Supprimer la catégorie « ${cat.nom} » ?`)
                }}>
                <Trash2 size={15} />
              </button>
            </header>
            {optionsOuvertes === cat.id && <OptionsCategorie cat={cat} d={d} action={action} />}

            {/* Colonnes à largeur fixe : alignées avec les titres ; défilement horizontal sur petit écran */}
            <div className="overflow-x-auto [scrollbar-width:thin] [scrollbar-color:var(--f-border)_transparent]"><div className="min-w-[900px]">
            {pieces.length > 0 && (
              <div className="flex gap-2 px-3 pt-2 text-[10px] uppercase tracking-wider" style={{ color: 'var(--f-muted)' }}>
                <span className="w-4 shrink-0" /><span className="w-11 shrink-0">Photo</span><span className="flex-1 min-w-[110px]">Pièce</span><span className="w-32 shrink-0">Méthode</span>
                <span className="w-14 shrink-0">Prépa</span><span className="w-28 shrink-0 text-right">Achat moyen</span><span className="w-20 shrink-0 text-right">Conseillé</span><span className="w-24 shrink-0 text-right">En boutique</span><span className="w-32 shrink-0 text-center">En vente</span><span className="w-16 shrink-0" />
              </div>
            )}
            {pieces.map(m => {
              const c = calcul(m)
              const nbReleves = (d.obsParPiece[m.id] || []).length
              const produits = produitsParPiece[m.id] || []
              const produit = produits.find(p => p.visible) || produits[0]
              const illustration = illustrationPour(cat.nom, m.nom, cat.illustration_url)
              const conseille = c.donneesSuffisantes ? c.prix : null
              return (
                <div key={m.id} id={`piece-${m.id}`} className="border-b last:border-b-0"
                  style={{ borderColor: 'var(--f-border)', opacity: m.actif === false ? 0.5 : 1, ...(pieceInitiale === m.id ? { boxShadow: 'inset 3px 0 0 var(--f-accent)', background: 'rgba(217,113,43,0.06)' } : {}) }}>
                  <div className="flex items-center gap-2 px-3 py-1.5">
                    <button onClick={() => setOuverte(ouverte === m.id ? null : m.id)} title="Détail : produits, calcul, relevés de prix" className="w-4 shrink-0" style={{ color: 'var(--f-muted)' }}>
                      <ChevronRight size={16} style={{ transform: ouverte === m.id ? 'rotate(90deg)' : 'none' }} />
                    </button>
                    <Vignette photo={produit?.photo_url} illustration={illustration} onFichier={f => actions.photo(produit, f, m, c)} />
                    <div className="flex-1 min-w-[110px] flex flex-col">
                      <div className="flex items-center gap-2">
                        <ChampSurPlace valeur={m.nom} className="flex-1 min-w-0 font-medium"
                          onValide={v => v.trim() && action(() => supabase.from('morceaux').update({ nom: v.trim() }).eq('id', m.id))} />
                      </div>
                      {produit && (() => {
                        const manque = manquesFiche(produit)
                        return (
                          <button onClick={() => actions.ouvrir(produit)} className="self-start px-2 text-[11px] hover:underline"
                            style={{ color: manque.length ? 'var(--f-amber)' : 'var(--f-success)' }} title="Ouvrir la fiche produit">
                            {manque.length ? `à compléter : ${manque.join(', ')}` : '✓ fiche complète'}
                          </button>
                        )
                      })()}
                    </div>
                    <select value={m.profil_id || ''} className={`${champ} w-32 shrink-0`} style={champStyle}
                      onChange={e => action(() => supabase.from('morceaux').update({ profil_id: e.target.value || null }).eq('id', m.id))}>
                      <option value="">— Aucune —</option>
                      {d.methodes.map(p => <option key={p.id} value={p.id}>{p.nom}</option>)}
                    </select>
                    <ChampSurPlace type="number" min="0" valeur={m.temps_prep_min || 0} className="w-14 shrink-0 text-right" style={champStyle}
                      onValide={v => action(() => supabase.from('morceaux').update({ temps_prep_min: parseInt(v) || 0 }).eq('id', m.id))} />
                    <button onClick={() => setOuverte(ouverte === m.id ? null : m.id)} className="w-28 shrink-0 text-right text-xs whitespace-nowrap" style={{ color: 'var(--f-text)' }}
                      title={nbReleves ? `Moyenne de ${nbReleves} relevé(s) de prix` : ''}>
                      {c.donneesSuffisantes ? (
                        <>
                          <span className="block text-sm font-medium" style={{ color: 'var(--f-heading)' }}>{euros(c.detail.coutMatiere)}<span className="text-xs font-normal" style={{ color: 'var(--f-muted)' }}> / pièce</span></span>
                          <span className="block" style={{ color: 'var(--f-muted)' }}>{c.prixKg.toFixed(2)} {unites(m).prix} × {c.poidsG} {unites(m).qte}</span>
                        </>
                      ) : <span style={{ color: 'var(--f-soft-danger)' }}>aucun relevé</span>}
                    </button>
                    <button onClick={() => setOuverte(ouverte === m.id ? null : m.id)} className="w-20 shrink-0 text-right font-semibold"
                      style={{ color: 'var(--f-accent)' }} title="Voir le détail du calcul">
                      {c.donneesSuffisantes ? `${c.prix} €` : '—'}
                    </button>
                    <div className="w-[14.5rem] shrink-0 flex items-center gap-2">
                      {produit ? (
                        <>
                          <div className="w-24 flex justify-end">
                            {produit.formats?.length ? (
                              <button onClick={() => actions.ouvrir(produit)} className="flex flex-col items-end leading-tight" title="Prix par format : ouvrir la fiche">
                                <span className="text-base font-semibold" style={{ color: 'var(--f-heading)' }}>dès {Math.min(...produit.formats.map(f => parseFloat(f.prix) || 0)).toFixed(2).replace('.00', '')} €</span>
                                <span className="text-[11px]" style={{ color: 'var(--f-muted)' }}>{produit.formats.length} format{produit.formats.length > 1 ? 's' : ''}</span>
                              </button>
                            ) : <ChampPrix produit={produit} prixConseille={conseille} onValide={v => actions.prix(produit, v)} />}
                          </div>
                          <div className="w-32 flex items-center justify-center">
                            <Interrupteur actif={produit.visible} onClick={() => actions.vente(produit)} />
                          </div>
                        </>
                      ) : (
                        <>
                        <div className="w-24 flex justify-end"><PrixAFixer prixConseille={conseille} onValide={v => actions.creerAvecPrix(m, v)} /></div>
                        <div className="w-32 flex justify-center">
                          <Interrupteur actif={false} onClick={() => actions.mettreEnVente(m, c)} />
                        </div>
                        </>
                      )}
                    </div>
                    <div className="w-16 shrink-0 flex items-center justify-end gap-1.5">
                      <button onClick={() => (produit ? actions.ouvrir(produit) : actions.creerDepuisPiece(m, c))} style={{ color: 'var(--f-text)' }}
                        title="Fiche produit (photo, description, épices…)"><Pencil size={15} /></button>
                      <button title={m.actif === false ? 'Réactiver la pièce' : 'Désactiver la pièce (n\'apparaît plus dans les listes)'} style={{ color: 'var(--f-text)' }}
                        onClick={() => action(() => supabase.from('morceaux').update({ actif: m.actif === false }).eq('id', m.id))}>
                        {m.actif === false ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                      <button title="Supprimer la pièce" style={{ color: 'var(--f-danger)' }}
                        onClick={() => {
                          // Produit en vente : on protège (l'éteindre d'abord). Fiches en brouillon : supprimées avec la pièce.
                          if (produits.some(p => p.visible)) {
                            return action(null, null, `« ${m.nom} » est en vente : éteignez son interrupteur avant de la supprimer (ou désactivez la pièce avec l'œil).`)
                          }
                          const brouillons = produits.length
                          action(async () => {
                            if (brouillons) {
                              const r = await supabase.from('produits').delete().eq('morceau_id', m.id)
                              if (r.error) return r
                            }
                            return supabase.from('morceaux').delete().eq('id', m.id)
                          }, brouillons ? 'Pièce et fiche brouillon supprimées' : 'Pièce supprimée',
                          'Suppression impossible : un produit utilise encore cette pièce.',
                          brouillons
                            ? `Supprimer « ${m.nom} », ses relevés de prix ET sa fiche produit en brouillon (photo, description) ?`
                            : `Supprimer « ${m.nom} » et ses relevés de prix ?`)
                        }}>
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                  {/* Autres produits de la même pièce (autre version, copie…) : toujours visibles sous la ligne */}
                  {ouverte !== m.id && produits.filter(p => p !== produit).map(p => (
                    <div key={p.id} className="pl-[4.75rem] pr-3 pb-1 -mt-1">
                      <LigneProduit produit={p} illustration={illustration} prixConseille={conseille} actions={actions} />
                    </div>
                  ))}
                  {ouverte === m.id && (
                    <div className="flex flex-col lg:flex-row gap-4 pl-10 pr-2 pb-3">
                      <div className="flex flex-col gap-3 lg:w-80 shrink-0">
                        <label className="flex items-center gap-2 text-xs" style={{ color: 'var(--f-muted)' }}>
                          Catégorie de la pièce :
                          <select value={m.categorie_id} className={`${champ} flex-1`} style={champStyle}
                            onChange={e => action(() => Promise.all([
                              supabase.from('morceaux').update({ categorie_id: e.target.value }).eq('id', m.id),
                              // ses produits suivent la pièce
                              supabase.from('produits').update({ categorie_id: e.target.value }).eq('morceau_id', m.id),
                            ]),
                              `« ${m.nom} » déplacée dans ${nomCategorie(d.categories.find(x => String(x.id) === e.target.value)?.id)}`)}>
                            {d.categories.map(x => <option key={x.id} value={x.id}>{x.nom}</option>)}
                          </select>
                        </label>
                        <label className="flex items-center gap-2 text-xs" style={{ color: 'var(--f-muted)' }}
                          title="Au litre pour les liquides (huile…) : relevés en €/L et volumes en ml">
                          Vendue au :
                          <select value={m.unite || 'kg'} className={champ} style={champStyle}
                            onChange={e => action(() => supabase.from('morceaux').update({ unite: e.target.value }).eq('id', m.id), `« ${m.nom} » : prix au ${e.target.value === 'L' ? 'litre' : 'kilo'}`)}>
                            <option value="kg">kilo (€/kg, poids en g)</option>
                            <option value="L">litre (€/L, volume en ml)</option>
                          </select>
                        </label>
                        <DetailCalcul piece={avecCategorie(m)} c={c} frais={d.fraisParMethode[m.profil_id] || []} />
                      </div>
                      <div className="flex-1 min-w-0 flex flex-col gap-3">
                        <div className="rounded-lg p-2" style={{ background: 'var(--f-bg-subtle)' }}>
                          <p className="text-xs font-semibold mb-1" style={{ color: 'var(--f-accent)' }}>Produits vendus avec cette pièce</p>
                          <p className="text-[11px] mb-1" style={{ color: 'var(--f-muted)' }}>
                            Plusieurs contenances sur la même carte (ex : 250 ml et 1 L) ? Crayon → bloc « Formats (contenances) ».
                          </p>
                          {produits.length === 0 && <p className="text-xs" style={{ color: 'var(--f-muted)' }}>Pas encore de fiche : le crayon de la ligne la crée.</p>}
                          {produits.map(p => <LigneProduit key={p.id} produit={p} illustration={illustration} prixConseille={conseille} actions={actions} />)}
                        </div>
                        <Releves piece={m} releves={d.obsParPiece[m.id] || []}
                          onAjoute={payload => action(() => supabase.from('observations_marche').insert(payload), 'Relevé ajouté')}
                          onSupprime={o => action(() => supabase.from('observations_marche').delete().eq('id', o.id))} />
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
            </div></div>

            {!filtreActif && (
              <div className="flex gap-2 px-3 py-2" style={{ background: 'var(--f-bg-subtle)' }}>
                <input value={nouvelles[cat.id] || ''} onChange={e => setNouvelles(n => ({ ...n, [cat.id]: e.target.value }))}
                  placeholder={`+ Nouvelle pièce ${cat.nom.toLowerCase()}… (tapez le nom, puis Entrée)`}
                  onKeyDown={e => {
                    const nom = (nouvelles[cat.id] || '').trim()
                    if (e.key !== 'Enter' || !nom) return
                    setNouvelles(n => ({ ...n, [cat.id]: '' }))
                    action(() => supabase.from('morceaux').insert({ nom, categorie_id: cat.id, profil_id: null, temps_prep_min: 0, actif: true }),
                      `« ${nom} » ajoutée : choisissez sa méthode, ajoutez un relevé de prix (flèche), puis le crayon pour sa fiche ou l'interrupteur pour la vendre`)
                  }}
                  className={`${champ} flex-1`} style={champStyle} />
              </div>
            )}

          </section>
        )
      })}

      <AnimatePresence>
        {importPhotos && <ImportReleves pieces={d.pieces} onFerme={() => setImportPhotos(false)} onTermine={() => { setImportPhotos(false); action(async () => ({}), 'Prix conseillés recalculés avec les nouveaux relevés') }} />}
      </AnimatePresence>

      {sansPiece.length > 0 && (
        <section className="rounded-2xl border overflow-hidden" style={{ borderColor: 'var(--f-border)', background: 'var(--f-card)' }}>
          <header className="px-3 py-2 border-b" style={{ borderColor: 'var(--f-border)', background: 'var(--f-sidebar)' }}>
            <p className="text-lg f-display" style={{ color: 'var(--f-accent)' }}>Produits à relier</p>
            <p className="text-xs" style={{ color: 'var(--f-muted)' }}>
              Ces fiches produit ne sont rattachées à aucune ligne de la bibliothèque (donc pas de prix conseillé).
              Crayon → « Pièce de la bibliothèque » pour les rattacher, ou corbeille si elles ne servent à rien.
            </p>
          </header>
          <div className="px-3 py-1">
            {sansPiece.map(p => <LigneProduit key={p.id} produit={p} illustration={illustrationPour(nomCategorie(p.categorie_id), p.nom, d.categories.find(c => c.id === p.categorie_id)?.illustration_url)} actions={actions} etiquette={nomCategorie(p.categorie_id) || 'sans catégorie'} />)}
          </div>
        </section>
      )}

      {filtreActif && !d.categories.some(cat => d.pieces.some(m => m.categorie_id === cat.id && pieceVisible(m))) && !sansPiece.length && (
        <p className="text-sm text-center py-6" style={{ color: 'var(--f-muted)' }}>Rien ne correspond.</p>
      )}

    </div>
  )
}

// Liste des pièces qui utilisent une méthode : résumé par catégorie, détail dépliable au-delà de 3 pièces
function UsageMethode({ pieces, categories, onOuvrir }) {
  const [ouvert, setOuvert] = useState(false)
  const parCategorie = categories
    .map(c => ({ ...c, pieces: pieces.filter(m => m.categorie_id === c.id) }))
    .filter(c => c.pieces.length)
  const etiquette = m => (
    <button key={m.id} type="button" onClick={() => onOuvrir(m.id)}
      className="px-2 py-0.5 rounded-full border hover:bg-white/5" style={{ borderColor: 'var(--f-border)', color: 'var(--f-text)' }}
      title="Ouvrir cette pièce dans la Bibliothèque">{m.nom} →</button>
  )
  const court = pieces.length <= 3
  return (
    <div className="flex flex-col gap-1.5 px-3 py-2 border-b text-xs" style={{ borderColor: 'var(--f-border)', background: 'var(--f-bg-subtle)' }}>
      <div className="flex flex-wrap items-center gap-1.5">
        <span style={{ color: 'var(--f-muted)' }}>Utilisée par :</span>
        {pieces.length === 0 && <span style={{ color: 'var(--f-muted)' }}>aucune pièce (supprimable)</span>}
        {court ? pieces.map(etiquette) : (
          <>
            <span style={{ color: 'var(--f-text)' }}>{pieces.length} pièces —</span>
            <span style={{ color: 'var(--f-muted)' }}>{parCategorie.map(c => `${c.nom} (${c.pieces.length})`).join(' · ')}</span>
            <button type="button" onClick={() => setOuvert(o => !o)} className="flex items-center gap-1 font-semibold" style={{ color: 'var(--f-accent)' }}>
              {ouvert ? 'masquer' : 'voir'} <ChevronDown size={12} style={{ transform: ouvert ? 'rotate(180deg)' : 'none' }} />
            </button>
          </>
        )}
      </div>
      {!court && ouvert && parCategorie.map(c => (
        <div key={c.id} className="flex flex-wrap items-center gap-1.5 pl-2">
          <span className="w-20 shrink-0" style={{ color: 'var(--f-muted)' }}>{c.nom}</span>
          {c.pieces.map(etiquette)}
        </div>
      ))}
    </div>
  )
}

// ── Onglet Méthodes de préparation ───────────────────────────────────────────
function OngletMethodes({ d, action }) {
  const navigate = useNavigate()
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
        const piecesUtilisatrices = d.pieces.filter(m => m.profil_id === p.id)
        const utilisateurs = piecesUtilisatrices.length
        const usage = utilisateurs ? `${utilisateurs} pièce(s)` : 'aucune pièce'
        const totalParPiece = frais.filter(f => f.type_calcul !== 'poids').reduce((s, f) => s + coutFrais(f, 0), 0)
        const totalAuKg = frais.filter(f => f.type_calcul === 'poids').reduce((s, f) => s + coutFrais(f, 1000), 0)
        const nf = nouveauxFrais[p.id] || fraisVide
        const majNf = (k, v) => setNouveauxFrais(n => ({ ...n, [p.id]: { ...nf, [k]: v } }))
        return (
          <section key={p.id} className="rounded-2xl border overflow-hidden" style={{ borderColor: 'var(--f-border)', background: 'var(--f-card)' }}>
            <header className="flex items-center gap-2 px-3 py-2 border-b" style={{ borderColor: 'var(--f-border)', background: 'var(--f-sidebar)' }}>
              <ChampSurPlace valeur={p.nom} className="text-lg f-display flex-1" style={{ ...champDiscret, color: 'var(--f-accent)' }}
                onValide={v => v.trim() && action(() => supabase.from('profils_preparation').update({ nom: v.trim() }).eq('id', p.id))} />
              <span className="text-xs" style={{ color: 'var(--f-muted)' }}>utilisée par {usage} · {euros(totalParPiece)} par unité{totalAuKg > 0 ? ` + ${euros(totalAuKg)} par kg` : ''}</span>
              <button title="Supprimer la méthode" style={{ color: 'var(--f-danger)', opacity: utilisateurs ? 0.3 : 1 }}
                onClick={() => (utilisateurs
                  ? action(null, null, `Utilisée par : ${piecesUtilisatrices.map(m => m.nom).join(', ')}. Cliquez leur nom sous le titre de la méthode pour aller changer leur méthode.`)
                  : action(async () => {
                    await supabase.from('frais_variables_profil').delete().eq('profil_id', p.id)
                    return supabase.from('profils_preparation').delete().eq('id', p.id)
                  }, 'Méthode supprimée', null, `Supprimer la méthode « ${p.nom} » et ses frais ?`))}>
                <Trash2 size={15} />
              </button>
            </header>
            {/* Pièces qui utilisent cette méthode, par catégorie (repliable) : un clic ouvre la pièce dans la Bibliothèque */}
            <UsageMethode pieces={piecesUtilisatrices} categories={d.categories} onOuvrir={id => navigate(`/admin/referentiel?piece=${id}`)} />
            {frais.map(f => (
              <div key={f.id} className="flex flex-wrap items-center gap-2 px-3 py-1.5 border-b" style={{ borderColor: 'var(--f-border)' }}>
                <ChampSurPlace valeur={f.label} className="flex-1 min-w-[140px]"
                  onValide={v => v.trim() && action(() => supabase.from('frais_variables_profil').update({ label: v.trim() }).eq('id', f.id))} />
                <ChampSurPlace type="number" step="0.01" min="0" valeur={deuxDecimales(f.montant)} className="w-20 text-right" style={champStyle}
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
  const [searchParams, setSearchParams] = useSearchParams()
  const [d, setD] = useState(null)
  const [edition, setEdition] = useState(null) // produit ouvert dans le panneau (fiche)

  const charger = useCallback(async () => {
    const [cats, pieces, obs, methodes, frais, config, catalogue] = await Promise.all([
      supabase.from('categories').select('*').order('ordre', { nullsFirst: false }).order('nom'),
      supabase.from('morceaux').select('*').order('nom'),
      supabase.from('observations_marche').select('*').order('date_observation', { ascending: false }),
      supabase.from('profils_preparation').select('*').order('nom'),
      supabase.from('frais_variables_profil').select('*').order('ordre'),
      supabase.from('config_calculateur').select('*'),
      chargerCatalogue(),
    ])
    const nouveau = {
      categories: cats.data || [], pieces: pieces.data || [], methodes: methodes.data || [],
      obsParPiece: grouper(obs.data, 'morceau_id'), fraisParMethode: grouper(frais.data, 'profil_id'),
      config: config.data || [], catalogue, produits: catalogue.produits, epices: catalogue.epices, inserts: catalogue.inserts,
    }
    setD(nouveau)
    return nouveau
  }, [])

  useEffect(() => {
    charger().then(nd => {
      // Lien « modifier » (boutique, fiche produit) : /admin/referentiel?edit=<id>
      const id = searchParams.get('edit')
      const p = id && nd.produits.find(x => x.id === id)
      if (p) setEdition(p)
      if (id) setSearchParams(prev => { const n = new URLSearchParams(prev); n.delete('edit'); return n }, { replace: true })
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [charger])

  // Exécute une écriture, affiche le résultat, recharge. `question` = confirmation préalable.
  // `messageErreur` remplace le message technique en cas d'échec (ex : pièce utilisée par un produit).
  async function action(travail, succes, messageErreur, question) {
    if (!travail) return notifier(messageErreur, 'info')
    if (question && !(await confirmer(question, { danger: true }))) return
    const r = await travail()
    const erreur = Array.isArray(r) ? r.find(x => x?.error)?.error : r?.error
    if (erreur) notifier(messageErreur || 'Modification non enregistrée : ' + erreur.message, 'erreur')
    else if (succes) notifier(succes)
    return charger()
  }

  // Toutes les actions sur les produits, depuis la Bibliothèque
  const actions = {
    ouvrir: p => setEdition(p),

    // Pièce jamais vendue : l'interrupteur crée sa fiche et la met en vente au prix conseillé (illustration si pas de photo)
    async mettreEnVente(m, c) {
      if (!c?.donneesSuffisantes) {
        return notifier(`« ${m.nom} » n'a pas encore de prix conseillé : ajoutez un relevé de prix (flèche), ou ouvrez sa fiche (crayon) pour fixer un prix.`, 'info')
      }
      try {
        await enregistrerProduit({
          ...optionsParDefaut(d.catalogue, m.categorie_id),
          nom: m.nom, prix: c.prix, morceau_id: m.id, categorie_id: m.categorie_id, visible: true, photos: [],
        })
        notifier(`« ${m.nom} » mis en vente à ${c.prix} € (illustration en attendant une photo)`)
        charger()
      } catch (e) { notifier('Mise en vente impossible : ' + e.message, 'erreur') }
    },

    // Prix tapé sur une pièce sans fiche : crée la fiche en brouillon avec ce prix (sans l'ouvrir)
    async creerAvecPrix(m, valeur) {
      const prix = parseFloat(String(valeur).replace(',', '.'))
      if (!(prix > 0)) return
      try {
        await enregistrerProduit({
          ...optionsParDefaut(d.catalogue, m.categorie_id),
          nom: m.nom, prix, morceau_id: m.id, categorie_id: m.categorie_id, visible: false, photos: [],
        })
        notifier(`« ${m.nom} » : fiche créée en brouillon à ${prix.toFixed(2)} €. Allumez l'interrupteur pour la mettre en vente.`)
        charger()
      } catch (e) { notifier('Fiche non créée : ' + e.message, 'erreur') }
    },

    // Crée la fiche en brouillon (nom, prix conseillé, options de la catégorie) puis l'ouvre
    async creerDepuisPiece(m, c, photoUrl) {
      try {
        const id = await enregistrerProduit({
          ...optionsParDefaut(d.catalogue, m.categorie_id),
          nom: m.nom, prix: c?.donneesSuffisantes ? c.prix : 0, morceau_id: m.id, categorie_id: m.categorie_id,
          visible: false, photo_url: photoUrl || null, photos: [],
        })
        const nd = await charger()
        if (photoUrl) return notifier(`Photo ajoutée à « ${m.nom} » (en brouillon). Allumez l'interrupteur pour le mettre en vente.`)
        setEdition(nd.produits.find(p => p.id === id) || null)
      } catch (e) { notifier('Produit non créé : ' + e.message, 'erreur') }
    },

    // Photo glissée sur une vignette : devient la photo principale (l'ancienne passe dans le carrousel).
    // Sur une pièce sans produit : crée le produit en brouillon avec cette photo.
    async photo(produit, fichier, piece, c) {
      try {
        const url = await envoyerPhoto(fichier)
        if (!produit) return actions.creerDepuisPiece(piece, c, url)
        const anciennes = produit.photo_url ? [{ url: produit.photo_url, legende: produit.photo_legende || '' }, ...produit.photos] : produit.photos
        await enregistrerProduit({ ...produit, photo_url: url, photo_legende: null, photos: anciennes })
        notifier(`Photo ajoutée à « ${produit.nom} »`)
        charger()
      } catch (e) { notifier('Photo non envoyée : ' + e.message, 'erreur') }
    },

    prix(produit, valeur) {
      const prix = parseFloat(String(valeur).replace(',', '.'))
      if (!(prix >= 0)) return action(null, null, 'Prix invalide.')
      if (produit.visible && !(prix > 0)) return action(null, null, "Un produit en vente doit avoir un prix : retirez-le d'abord de la boutique.")
      action(() => supabase.from('produits').update({ prix }).eq('id', produit.id), `Prix de « ${produit.nom} » : ${prix.toFixed(2)} €`)
    },

    vente(produit) {
      // Produit à formats : chaque contenance doit avoir son prix → on ouvre la fiche pour les appliquer
      const formatsSansPrix = (produit.formats || []).filter(f => !(parseFloat(f.prix) > 0))
      if (!produit.visible && formatsSansPrix.length) {
        notifier(`Format(s) sans prix : ${formatsSansPrix.map(f => f.nom).join(', ')}. Dans « Formats », cliquez « Appliquer » sous chacun (ou tapez un prix), enregistrez, puis rallumez l'interrupteur.`, 'info')
        return setEdition(produit)
      }
      if (!produit.visible && !(parseFloat(produit.prix) > 0)) return action(null, null, `« ${produit.nom} » n'a pas de prix : indiquez-le avant de le mettre en vente.`)
      action(() => supabase.from('produits').update({ visible: !produit.visible }).eq('id', produit.id),
        `« ${produit.nom} » ${produit.visible ? 'retiré de la boutique' : 'mis en vente'}`)
    },

    async dupliquer(produit) {
      try {
        await enregistrerProduit({ ...produit, id: undefined, nom: `${produit.nom} (copie)`, visible: false })
        notifier(`« ${produit.nom} » dupliqué (en brouillon)`)
        charger()
      } catch (e) { notifier('Duplication impossible : ' + e.message, 'erreur') }
    },

    supprimer(produit) {
      action(() => supabase.from('produits').delete().eq('id', produit.id), 'Produit supprimé', null,
        `Supprimer définitivement « ${produit.nom} » ?\nLa pièce et ses relevés restent dans la bibliothèque. Les commandes passées ne sont pas affectées.`)
    },
  }

  // Option créée depuis la fiche (épice, insert, pièce) : ajoutée tout de suite pour la fiche ouverte
  function ajouterOption(table, option) {
    setD(x => {
      const liste = [...x.catalogue[table], option].sort((a, b) => a.nom.localeCompare(b.nom, 'fr'))
      const catalogue = { ...x.catalogue, [table]: liste }
      return { ...x, catalogue, epices: catalogue.epices, inserts: catalogue.inserts }
    })
  }

  if (!d) return <p style={{ color: 'var(--f-muted)' }}>Chargement de la bibliothèque…</p>

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="text-2xl" style={{ color: 'var(--f-heading)' }}>{onglet === 'pieces' ? 'Bibliothèque' : 'Méthodes de préparation'}</h2>
        <p className="text-xs" style={{ color: 'var(--f-muted)' }}>
          {onglet === 'pieces'
            ? "Une ligne = ce que vous achetez + ce que vous vendez. Glissez une photo sur la vignette, cliquez un prix conseillé pour voir le détail. Tout s'enregistre automatiquement."
            : "Les frais de chaque préparation, ajoutés au prix conseillé des pièces qui l'utilisent. Tout s'enregistre automatiquement."}
        </p>
      </div>
      {onglet === 'pieces'
        ? <OngletPieces d={d} action={action} actions={actions} filtreInitial={searchParams.get('filtre')} pieceInitiale={searchParams.get('piece')} />
        : <OngletMethodes d={d} action={action} />}

      <AnimatePresence>
        {edition && (
          <EditeurProduit
            key={edition.id || edition._cle || 'nouveau'}
            produit={edition}
            catalogue={d.catalogue}
            onFerme={() => { setEdition(null); charger() }}
            onOptionCreee={ajouterOption}
            onEnregistre={async (_id, enchainement) => {
              await charger()
              // « Enregistrer et créer le suivant » : nouveau formulaire qui garde catégorie, options et infos
              setEdition(enchainement ? { ...produitVide(enchainement), _cle: Date.now() } : null)
            }}
          />
        )}
      </AnimatePresence>
    </div>
  )
}

export default Bibliotheque
