import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'
import { Plus, Layers, Search, Pencil, Copy, Trash2, ImagePlus, Loader2, Eye, EyeOff, Percent, Flame, Sparkles } from 'lucide-react'
import { supabase } from '../../../supabase'
import { chargerCatalogue, enregistrerProduit, produitVide, calculerAlignements, texteAlignements, appliquerAlignements } from './donnees'
import EditeurProduit from './EditeurProduit'
import CreationParLot from './CreationParLot'
import Button from '../../../components/ui/Button'
import { envoyerPhoto } from '../../../utils/photos'
import { useNotifications } from '../../../context/NotificationContext'

const FILTRES = [
  { id: 'tous', label: 'Tous' },
  { id: 'vente', label: 'En vente' },
  { id: 'brouillon', label: 'Brouillons' },
  { id: 'sans_photo', label: 'Sans photo' },
]
const champStyle = { borderColor: 'transparent', background: 'transparent', color: 'var(--f-heading)' }

// Interrupteur visuel "en vente / masqué"
function Interrupteur({ actif, onClick }) {
  return (
    <button type="button" onClick={onClick} role="switch" aria-checked={actif}
      title={actif ? 'En vente — cliquer pour masquer' : 'Masqué — cliquer pour mettre en vente'}
      className="relative w-10 h-6 rounded-full transition-colors shrink-0"
      style={{ background: actif ? 'var(--f-success)' : 'var(--f-border)' }}>
      <span className="absolute top-1 w-4 h-4 rounded-full bg-white transition-all" style={{ left: actif ? 20 : 4 }} />
    </button>
  )
}

// Vignette : cliquer = ouvrir la fiche ; glisser une photo dessus = elle devient la photo principale
function Vignette({ produit, onPhoto, onOuvrir }) {
  const [survol, setSurvol] = useState(false)
  const [envoi, setEnvoi] = useState(false)

  async function deposer(fichiers) {
    const f = [...fichiers].find(x => x.type.startsWith('image/'))
    if (!f) return
    setEnvoi(true)
    await onPhoto(f)
    setEnvoi(false)
  }

  return (
    <button type="button" onClick={onOuvrir}
      onDragOver={e => { e.preventDefault(); setSurvol(true) }} onDragLeave={() => setSurvol(false)}
      onDrop={e => { e.preventDefault(); setSurvol(false); deposer(e.dataTransfer.files) }}
      title="Glissez une photo ici pour l'ajouter"
      className="relative w-14 h-14 rounded-lg overflow-hidden border shrink-0 flex items-center justify-center"
      style={{ borderColor: survol ? 'var(--f-accent)' : 'var(--f-border)', background: 'var(--f-bg-subtle)' }}>
      {envoi ? <Loader2 size={18} className="animate-spin" style={{ color: 'var(--f-accent)' }} />
        : produit.photo_url ? <img src={produit.photo_url} alt="" className="w-full h-full object-cover" />
          : <ImagePlus size={18} style={{ color: 'var(--f-muted)' }} />}
    </button>
  )
}

function Produits() {
  const { notifier, confirmer, demanderTexte } = useNotifications()
  const [searchParams, setSearchParams] = useSearchParams()
  const [catalogue, setCatalogue] = useState(null)
  const [recherche, setRecherche] = useState('')
  // Filtre de départ depuis l'adresse (ex. tâche « sans photo » de la page Aujourd'hui : ?filtre=sans_photo)
  const [filtre, setFiltre] = useState(() => {
    const f = searchParams.get('filtre')
    return FILTRES.some(x => x.id === f) ? f : 'tous'
  })
  const [categorie, setCategorie] = useState('')
  const [selection, setSelection] = useState([])
  const [edition, setEdition] = useState(null) // produit ouvert dans le panneau
  const [lotOuvert, setLotOuvert] = useState(false)

  const recharger = useCallback(async () => {
    const c = await chargerCatalogue()
    setCatalogue(c)
    return c
  }, [])

  useEffect(() => {
    recharger().then(c => {
      // Lien « modifier » depuis la boutique : /admin/produits?edit=<id>
      const id = searchParams.get('edit')
      const p = id && c.produits.find(x => x.id === id)
      if (p) setEdition(p)
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recharger])

  const majLocale = (id, champs) => setCatalogue(c => ({ ...c, produits: c.produits.map(p => (p.id === id ? { ...p, ...champs } : p)) }))

  async function majProduit(id, champs, message) {
    majLocale(id, champs)
    const { error } = await supabase.from('produits').update(champs).eq('id', id)
    if (error) { notifier('Modification non enregistrée : ' + error.message, 'erreur'); recharger() }
    else if (message) notifier(message)
  }

  async function photoGlissee(produit, fichier) {
    try {
      const url = await envoyerPhoto(fichier)
      // L'ancienne photo principale passe en tête du carrousel
      const anciennes = produit.photo_url ? [{ url: produit.photo_url, legende: produit.photo_legende || '' }, ...produit.photos] : produit.photos
      await enregistrerProduit({ ...produit, photo_url: url, photo_legende: null, photos: anciennes })
      majLocale(produit.id, { photo_url: url, photo_legende: null, photos: anciennes })
      notifier(`Photo ajoutée à « ${produit.nom} »`)
    } catch (e) {
      notifier('Photo non envoyée : ' + e.message, 'erreur')
    }
  }

  async function dupliquer(p) {
    try {
      await enregistrerProduit({ ...p, id: undefined, nom: `${p.nom} (copie)`, visible: false })
      notifier(`« ${p.nom} » dupliqué (en brouillon)`)
      recharger()
    } catch (e) { notifier('Duplication impossible : ' + e.message, 'erreur') }
  }

  async function supprimer(ids) {
    const n = ids.length
    const nom = n === 1 ? `« ${catalogue.produits.find(p => p.id === ids[0])?.nom} »` : `${n} produits`
    if (!(await confirmer(`Supprimer définitivement ${nom} ?\nLes commandes passées ne sont pas affectées.`, { danger: true }))) return
    const { error } = await supabase.from('produits').delete().in('id', ids)
    if (error) return notifier('Suppression impossible : ' + error.message, 'erreur')
    notifier(`${n > 1 ? `${n} produits supprimés` : 'Produit supprimé'}`)
    setSelection([])
    recharger()
  }

  async function visibiliteLot(visible) {
    if (visible) {
      const sansPrix = catalogue.produits.filter(p => selection.includes(p.id) && !(parseFloat(p.prix) > 0))
      if (sansPrix.length) {
        return notifier(`Impossible de mettre en vente sans prix : ${sansPrix.map(p => `« ${p.nom} »`).join(', ')}. Indiquez d'abord un prix.`, 'erreur')
      }
    }
    const { error } = await supabase.from('produits').update({ visible }).in('id', selection)
    if (error) return notifier(error.message, 'erreur')
    selection.forEach(id => majLocale(id, { visible }))
    notifier(`${selection.length} produit(s) ${visible ? 'mis en vente' : 'masqués'}`)
    setSelection([])
  }

  async function prixLot() {
    const saisie = await demanderTexte('Variation en % à appliquer aux prix sélectionnés (ex : 10 pour +10 %, -5 pour −5 %)', { titre: 'Ajuster les prix', valeur: '' })
    const pct = parseFloat(String(saisie ?? '').replace(',', '.'))
    if (!pct) return
    const cibles = catalogue.produits.filter(p => selection.includes(p.id))
    await Promise.all(cibles.map(p => {
      const prix = Math.round(parseFloat(p.prix) * (1 + pct / 100) * 100) / 100
      majLocale(p.id, { prix })
      return supabase.from('produits').update({ prix }).eq('id', p.id)
    }))
    notifier(`Prix de ${cibles.length} produit(s) ajustés de ${pct > 0 ? '+' : ''}${pct} %`)
  }

  // Met le prix des produits sélectionnés au prix conseillé de leur pièce (après confirmation détaillée)
  // ids : produits à aligner (par défaut la sélection ; bouton du haut = tous les produits)
  async function alignerPrix(ids = selection) {
    const resultat = calculerAlignements(catalogue, ids)
    if (!resultat.changements.length) {
      return notifier(resultat.sansCalcul.length
        ? `Aucun prix à changer. ${resultat.sansCalcul.length} produit(s) sans pièce de la bibliothèque ou sans relevé de prix.`
        : 'Les prix sont déjà au prix conseillé.', 'info')
    }
    const ok = await confirmer(texteAlignements(resultat),
      { titre: `Aligner ${resultat.changements.length} prix sur le prix conseillé`, texteBouton: 'Appliquer' })
    if (!ok) return
    try {
      await appliquerAlignements(resultat.changements)
      resultat.changements.forEach(c => majLocale(c.id, { prix: c.nouveau }))
      notifier(`${resultat.changements.length} prix alignés sur le prix conseillé`)
    } catch (e) { notifier('Prix non mis à jour : ' + e.message, 'erreur') }
  }

  function ouvrir(p) { setEdition(p); setSearchParams({}, { replace: true }) }
  function ajouterOption(table, option) { setCatalogue(c => ({ ...c, [table]: [...c[table], option].sort((a, b) => a.nom.localeCompare(b.nom, 'fr')) })) }

  const nomCategorie = useMemo(() => Object.fromEntries((catalogue?.categories || []).map(c => [c.id, c.nom])), [catalogue])

  if (!catalogue) return <p style={{ color: 'var(--f-muted)' }}>Chargement des produits…</p>

  const terme = recherche.trim().toLowerCase()
  const liste = catalogue.produits.filter(p =>
    (!terme || p.nom.toLowerCase().includes(terme)) &&
    (!categorie || p.categorie_id === categorie) &&
    (filtre === 'tous' || (filtre === 'vente' && p.visible) || (filtre === 'brouillon' && !p.visible) || (filtre === 'sans_photo' && !p.photo_url)))
  const compte = id => catalogue.produits.filter(p =>
    id === 'tous' || (id === 'vente' && p.visible) || (id === 'brouillon' && !p.visible) || (id === 'sans_photo' && !p.photo_url)).length
  const toutSelectionne = liste.length > 0 && liste.every(p => selection.includes(p.id))

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl" style={{ color: 'var(--f-heading)' }}>Produits</h2>
          <p className="text-xs" style={{ color: 'var(--f-muted)' }}>{compte('vente')} en vente · {compte('brouillon')} brouillon(s)</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" icon={<Sparkles size={15} />} onClick={() => alignerPrix(catalogue.produits.map(p => p.id))}>Aligner tous les prix</Button>
          <Button variant="secondary" size="sm" icon={<Layers size={15} />} onClick={() => setLotOuvert(true)}>Ajouter depuis la bibliothèque</Button>
          <Button size="sm" icon={<Plus size={15} />} onClick={() => ouvrir(produitVide())}>
            Nouveau produit
          </Button>
        </div>
      </div>

      {/* Filtres */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--f-muted)' }} />
          <input value={recherche} onChange={e => setRecherche(e.target.value)} placeholder="Rechercher un produit…"
            className="w-full pl-9 pr-3 py-2 rounded-lg border text-sm outline-none"
            style={{ borderColor: 'var(--f-border)', background: 'var(--f-card)', color: 'var(--f-heading)' }} />
        </div>
        <select value={categorie} onChange={e => setCategorie(e.target.value)}
          className="px-3 py-2 rounded-lg border text-sm outline-none"
          style={{ borderColor: 'var(--f-border)', background: 'var(--f-card)', color: 'var(--f-heading)' }}>
          <option value="">Toutes les catégories</option>
          {catalogue.categories.map(c => <option key={c.id} value={c.id}>{c.nom}</option>)}
        </select>
        <div className="flex gap-1 flex-wrap">
          {FILTRES.map(f => (
            <button key={f.id} onClick={() => setFiltre(f.id)}
              className="text-xs px-3 py-1.5 rounded-full border"
              style={filtre === f.id
                ? { background: 'var(--f-accent)', borderColor: 'var(--f-accent)', color: '#fff' }
                : { borderColor: 'var(--f-border)', color: 'var(--f-text)' }}>
              {f.label} ({compte(f.id)})
            </button>
          ))}
        </div>
      </div>

      {/* Actions groupées */}
      {selection.length > 0 && (
        <div className="sticky top-14 md:top-2 z-10 flex flex-wrap items-center gap-2 rounded-xl border px-3 py-2"
          style={{ background: 'var(--f-card)', borderColor: 'var(--f-accent)' }}>
          <span className="text-sm font-semibold mr-2" style={{ color: 'var(--f-heading)' }}>{selection.length} sélectionné(s)</span>
          <Button size="sm" variant="secondary" icon={<Eye size={14} />} onClick={() => visibiliteLot(true)}>Mettre en vente</Button>
          <Button size="sm" variant="secondary" icon={<EyeOff size={14} />} onClick={() => visibiliteLot(false)}>Masquer</Button>
          <Button size="sm" variant="secondary" icon={<Sparkles size={14} />} onClick={() => alignerPrix()}>Aligner sur le prix conseillé</Button>
          <Button size="sm" variant="secondary" icon={<Percent size={14} />} onClick={prixLot}>Ajuster les prix</Button>
          <Button size="sm" variant="danger" icon={<Trash2 size={14} />} onClick={() => supprimer(selection)}>Supprimer</Button>
          <button className="text-xs ml-auto" style={{ color: 'var(--f-muted)' }} onClick={() => setSelection([])}>Annuler</button>
        </div>
      )}

      {/* Liste */}
      {liste.length === 0 ? (
        <div className="text-center py-16 rounded-xl border" style={{ borderColor: 'var(--f-border)', color: 'var(--f-muted)' }}>
          <Flame size={36} className="mx-auto mb-2" strokeWidth={1.5} />
          {catalogue.produits.length === 0 ? 'Aucun produit pour le moment. Commencez par « Ajouter depuis la bibliothèque » !' : 'Aucun produit ne correspond.'}
        </div>
      ) : (
        <div className="rounded-xl border overflow-hidden" style={{ borderColor: 'var(--f-border)' }}>
          <div className="hidden md:flex items-center gap-3 px-3 py-2 text-[11px] uppercase tracking-wider border-b"
            style={{ color: 'var(--f-muted)', borderColor: 'var(--f-border)', background: 'var(--f-sidebar)' }}>
            <input type="checkbox" checked={toutSelectionne} style={{ accentColor: 'var(--f-accent)' }}
              onChange={e => setSelection(e.target.checked ? liste.map(p => p.id) : [])} />
            <span className="w-14">Photo</span>
            <span className="flex-1">Nom</span>
            <span className="w-32">Catégorie</span>
            <span className="w-24 text-right">Prix</span>
            <span className="w-12 text-center">Vente</span>
            <span className="w-24" />
          </div>
          {liste.map(p => (
            <div key={p.id} className="flex flex-wrap md:flex-nowrap items-center gap-3 px-3 py-2 border-b last:border-b-0"
              style={{ borderColor: 'var(--f-border)', background: selection.includes(p.id) ? 'rgba(217,113,43,0.06)' : 'var(--f-card)' }}>
              <input type="checkbox" checked={selection.includes(p.id)} style={{ accentColor: 'var(--f-accent)' }}
                onChange={e => setSelection(s => (e.target.checked ? [...s, p.id] : s.filter(x => x !== p.id)))} />
              <Vignette produit={p} onOuvrir={() => ouvrir(p)} onPhoto={f => photoGlissee(p, f)} />
              <input defaultValue={p.nom} key={`n${p.id}${p.nom}`} aria-label="Nom"
                onBlur={e => { const v = e.target.value.trim(); if (v && v !== p.nom) majProduit(p.id, { nom: v }) }}
                onKeyDown={e => e.key === 'Enter' && e.currentTarget.blur()}
                className="flex-1 min-w-[140px] px-2 py-1.5 rounded border text-sm font-medium outline-none hover:border-[var(--f-border)] focus:border-[var(--f-accent)]"
                style={champStyle} />
              <span className="w-32 text-xs truncate" style={{ color: 'var(--f-muted)' }}>{nomCategorie[p.categorie_id] || '—'}</span>
              <div className="w-24 flex items-center justify-end gap-1">
                <input type="number" step="0.01" min="0" defaultValue={p.prix} key={`p${p.id}${p.prix}`} aria-label="Prix"
                  onBlur={e => { const v = parseFloat(e.target.value); if (v > 0 && v !== parseFloat(p.prix)) majProduit(p.id, { prix: v }) }}
                  onKeyDown={e => e.key === 'Enter' && e.currentTarget.blur()}
                  className="w-20 px-2 py-1.5 rounded border text-sm text-right outline-none hover:border-[var(--f-border)] focus:border-[var(--f-accent)]"
                  style={{ ...champStyle, color: 'var(--f-accent)' }} />
                <span className="text-xs" style={{ color: 'var(--f-muted)' }}>€</span>
              </div>
              <div className="w-12 flex justify-center">
                <Interrupteur actif={p.visible} onClick={() => (!p.visible && !(parseFloat(p.prix) > 0))
                  ? notifier(`« ${p.nom} » n'a pas encore de prix : indiquez-le avant de le mettre en vente.`, 'erreur')
                  : majProduit(p.id, { visible: !p.visible }, `« ${p.nom} » ${p.visible ? 'masqué' : 'mis en vente'}`)} />
              </div>
              <div className="w-24 flex justify-end gap-1">
                <button onClick={() => ouvrir(p)} title="Modifier" className="p-1.5 rounded hover:bg-white/5" style={{ color: 'var(--f-text)' }}><Pencil size={15} /></button>
                <button onClick={() => dupliquer(p)} title="Dupliquer" className="p-1.5 rounded hover:bg-white/5" style={{ color: 'var(--f-text)' }}><Copy size={15} /></button>
                <button onClick={() => supprimer([p.id])} title="Supprimer" className="p-1.5 rounded hover:bg-white/5" style={{ color: 'var(--f-danger)' }}><Trash2 size={15} /></button>
              </div>
            </div>
          ))}
        </div>
      )}

      <AnimatePresence>
        {edition && (
          <EditeurProduit
            key={edition.id || edition._cle || 'nouveau'}
            produit={edition}
            catalogue={catalogue}
            onFerme={() => setEdition(null)}
            onOptionCreee={ajouterOption}
            onEnregistre={async (_id, enchainement) => {
              await recharger()
              // « Enregistrer et créer le suivant » : nouveau formulaire qui garde catégorie, options et infos
              setEdition(enchainement ? { ...produitVide(enchainement), _cle: Date.now() } : null)
            }}
          />
        )}
        {lotOuvert && (
          <CreationParLot catalogue={catalogue} onFerme={() => setLotOuvert(false)}
            onTermine={() => { setLotOuvert(false); recharger() }} />
        )}
      </AnimatePresence>
    </div>
  )
}

export default Produits
