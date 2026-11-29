import { useEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { X, Sparkles, Save, CopyPlus, Eye, EyeOff, SlidersHorizontal, RotateCcw } from 'lucide-react'
import ZonePhotos from './ZonePhotos'
import ChoixOptions from './ChoixOptions'
import { enregistrerProduit, optionsParDefaut } from './donnees'
import { supabase } from '../../../supabase'
import { fourchettePoids } from '../../../utils/prixSuggere'
import Button from '../../../components/ui/Button'
import { useNotifications } from '../../../context/NotificationContext'

const NOUVELLE_PIECE = '__nouvelle__'
const champStyle = { borderColor: 'var(--f-border)', background: 'var(--f-bg)', color: 'var(--f-heading)' }
const champClasse = 'w-full px-3 py-2 rounded-lg border text-sm outline-none focus:border-[var(--f-accent)]'

function Bloc({ titre, children }) {
  return (
    <section className="flex flex-col gap-3 rounded-xl border p-4" style={{ background: 'var(--f-card)', borderColor: 'var(--f-border)' }}>
      {titre && <h3 className="text-sm uppercase tracking-wider" style={{ color: 'var(--f-muted)' }}>{titre}</h3>}
      {children}
    </section>
  )
}

function Champ({ label, children, aide }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-xs font-medium" style={{ color: 'var(--f-text)' }}>{label}</span>
      {children}
      {aide && <span className="text-[11px]" style={{ color: 'var(--f-muted)' }}>{aide}</span>}
    </label>
  )
}

// Produit → état du formulaire (la photo principale est la 1re de la liste `photos`)
function versFormulaire(p) {
  return {
    ...p,
    prix: p.prix ?? '',
    photos: [
      ...(p.photo_url ? [{ url: p.photo_url, legende: p.photo_legende || '' }] : []),
      ...(p.photos || []),
    ],
  }
}

function EditeurProduit({ produit, catalogue, onFerme, onEnregistre, onOptionCreee }) {
  const { notifier, confirmer, demanderTexte } = useNotifications()
  const [form, setForm] = useState(() => {
    const f = versFormulaire(produit)
    // Nouveau produit : options proposées réglées d'après la catégorie
    return produit.id ? f : { ...f, ...optionsParDefaut(catalogue, f.categorie_id) }
  })
  // false = épices/inserts suivent automatiquement la catégorie ; true = ajustés à la main pour ce produit
  const [optionsPerso, setOptionsPerso] = useState(() => {
    if (!produit.id) return false
    const def = optionsParDefaut(catalogue, produit.categorie_id)
    const memes = (a, b) => a.length === b.length && a.every(x => b.includes(x))
    return !(memes(produit.epices || [], def.epices) && memes(produit.inserts || [], def.inserts))
  })
  const [enregistrement, setEnregistrement] = useState(false)

  // Fiche telle qu'à l'ouverture : sert à savoir s'il y a des modifications à ne pas perdre
  const [formInitial] = useState(() => JSON.stringify(form))
  const confirmationOuverte = useRef(false)

  // Fermeture (clic à côté, Échap, croix) : on demande confirmation si la fiche a été modifiée
  async function fermer() {
    if (confirmationOuverte.current) return
    if (JSON.stringify(form) !== formInitial) {
      confirmationOuverte.current = true
      const ok = await confirmer('Vous avez des modifications non enregistrées. Fermer quand même ? Elles seront perdues.', {
        titre: 'Fermer sans enregistrer ?', texteBouton: 'Fermer sans enregistrer', danger: true,
      })
      confirmationOuverte.current = false
      if (!ok) return
    }
    onFerme()
  }
  const maj = (champ, valeur) => setForm(f => ({ ...f, [champ]: valeur }))

  const piecesDeLaCategorie = catalogue.morceaux.filter(m => !form.categorie_id || m.categorie_id === form.categorie_id)
  const suggestion = useMemo(
    () => (form.morceau_id ? catalogue.prixSuggerePour(form.morceau_id) : null),
    [form.morceau_id, catalogue],
  )

  // Applique la catégorie, et les options qui vont avec (sauf si ajustées à la main)
  function avecCategorie(f, categorieId) {
    return { ...f, categorie_id: categorieId, ...(optionsPerso ? {} : optionsParDefaut(catalogue, categorieId)) }
  }

  function choisirPiece(morceauId) {
    const piece = catalogue.morceaux.find(m => m.id === morceauId)
    const sugg = morceauId ? catalogue.prixSuggerePour(morceauId) : null
    setForm(f => ({
      ...avecCategorie(f, piece?.categorie_id || f.categorie_id),
      morceau_id: morceauId,
      nom: f.nom || piece?.nom || '',
      prix: f.prix === '' && sugg?.donneesSuffisantes ? sugg.prix : f.prix,
    }))
  }

  function changerCategorie(categorieId) {
    setForm(f => ({ ...avecCategorie(f, categorieId), morceau_id: '' }))
    if (optionsPerso && categorieId) {
      notifier('Épices et inserts ajustés à la main pour ce produit : ils ne changent pas avec la catégorie. Cliquez sur « Revenir au réglage de la catégorie » pour les mettre à jour.', 'info')
    }
  }

  // Crée la pièce dans la bibliothèque sans quitter la fiche (prix et poids à relever plus tard)
  async function creerPiece() {
    const nom = (await demanderTexte(`Nom de la nouvelle pièce (catégorie « ${nomCategorie} ») :`, {
      titre: 'Nouvelle pièce', valeur: form.nom.trim(), texteBouton: 'Créer la pièce',
    }))?.trim()
    if (!nom) return
    const { data, error } = await supabase.from('morceaux')
      .insert({ nom, categorie_id: form.categorie_id, profil_id: null, temps_prep_min: 0, actif: true })
      .select().single()
    if (error) return notifier('Pièce non créée : ' + error.message, 'erreur')
    onOptionCreee('morceaux', data)
    setForm(f => ({ ...f, morceau_id: data.id, nom: f.nom || nom }))
    notifier(`Pièce « ${nom} » ajoutée à la bibliothèque. Ajoutez-y des relevés de prix pour obtenir un prix conseillé.`)
  }

  function revenirAuxOptionsDeLaCategorie() {
    setOptionsPerso(false)
    setForm(f => ({ ...f, ...optionsParDefaut(catalogue, f.categorie_id) }))
  }

  const nomsOptions = (liste, ids) => liste.filter(o => ids.includes(o.id)).map(o => o.nom)
  const epicesProposees = nomsOptions(catalogue.epices, form.epices)
  const insertsProposes = nomsOptions(catalogue.inserts, form.inserts)
  const nomCategorie = catalogue.categories.find(c => c.id === form.categorie_id)?.nom

  // brouillon = enregistré mais masqué de la boutique : prix et photos peuvent attendre
  async function enregistrer(enchainer = false, brouillon = false) {
    const visible = brouillon ? false : form.visible
    if (!form.nom.trim()) return notifier('Donnez un nom au produit.', 'erreur')
    if (!form.categorie_id) return notifier('Choisissez une catégorie.', 'erreur')
    if (visible && !(parseFloat(form.prix) > 0)) {
      return notifier('Indiquez un prix de vente, ou enregistrez en brouillon pour le compléter plus tard.', 'erreur')
    }

    setEnregistrement(true)
    const [principale, ...autres] = form.photos
    try {
      const id = await enregistrerProduit({
        ...form,
        visible,
        prix: parseFloat(form.prix) || 0,
        photo_url: principale?.url || null,
        photo_legende: principale?.legende || null,
        photos: autres,
      })
      notifier(`« ${form.nom.trim()} » ${produit.id ? 'mis à jour' : 'créé'}${visible ? '' : ' en brouillon (masqué de la boutique)'}`)
      onEnregistre(id, enchainer ? {
        categorie_id: form.categorie_id,
        allergenes: form.allergenes, conservation: form.conservation, visible,
      } : null)
    } catch (e) {
      notifier('Enregistrement impossible : ' + e.message, 'erreur')
    }
    setEnregistrement(false)
  }

  // Raccourcis : Échap pour fermer, Ctrl+Entrée (ou Ctrl+S) pour enregistrer
  useEffect(() => {
    const surTouche = e => {
      if (e.key === 'Escape' && !confirmationOuverte.current) fermer()
      if ((e.ctrlKey || e.metaKey) && (e.key === 'Enter' || e.key === 's')) { e.preventDefault(); enregistrer(false) }
    }
    window.addEventListener('keydown', surTouche)
    return () => window.removeEventListener('keydown', surTouche)
  })

  return (
    <>
      <motion.div className="fixed inset-0 z-40" style={{ background: 'rgba(0,0,0,0.55)' }}
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={fermer} />
      <motion.aside
        className="fixed top-0 right-0 bottom-0 z-50 w-full max-w-2xl flex flex-col border-l"
        style={{ background: 'var(--f-bg)', borderColor: 'var(--f-border)' }}
        initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'spring', damping: 30, stiffness: 300 }}
      >
        <header className="flex items-center justify-between gap-3 px-5 py-4 border-b" style={{ borderColor: 'var(--f-border)' }}>
          <h2 className="text-xl truncate" style={{ color: 'var(--f-heading)' }}>{produit.id ? form.nom || 'Produit' : 'Nouveau produit'}</h2>
          <button onClick={fermer} aria-label="Fermer" style={{ color: 'var(--f-muted)' }}><X size={22} /></button>
        </header>

        <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-4">
          <Bloc titre="Photos">
            <ZonePhotos photos={form.photos} onChange={fn => setForm(f => ({ ...f, photos: typeof fn === 'function' ? fn(f.photos) : fn }))} />
          </Bloc>

          <Bloc titre="Essentiel">
            <div className="grid sm:grid-cols-2 gap-3">
              <Champ label="Catégorie *">
                <select value={form.categorie_id || ''} onChange={e => changerCategorie(e.target.value)}
                  className={champClasse} style={champStyle}>
                  <option value="">— Choisir —</option>
                  {catalogue.categories.map(c => <option key={c.id} value={c.id}>{c.nom}</option>)}
                </select>
              </Champ>
              <Champ label="Pièce de la bibliothèque" aide="Remplit le nom et le prix conseillé">
                <select value={form.morceau_id || ''} onChange={e => e.target.value === NOUVELLE_PIECE ? creerPiece() : choisirPiece(e.target.value)}
                  className={champClasse} style={champStyle}>
                  <option value="">— Aucune —</option>
                  {piecesDeLaCategorie.map(m => <option key={m.id} value={m.id}>{m.nom}</option>)}
                  {form.categorie_id && <option value={NOUVELLE_PIECE}>+ Nouvelle pièce…</option>}
                </select>
              </Champ>
            </div>

            <Champ label="Nom du produit *">
              <input value={form.nom} onChange={e => maj('nom', e.target.value)} autoFocus={!produit.id}
                placeholder="ex : Poitrine de porc fumée" className={champClasse} style={champStyle} />
            </Champ>

            <div className="grid sm:grid-cols-2 gap-3 items-start">
              <Champ label="Prix de vente (€) *">
                <input type="number" step="0.01" min="0" value={form.prix} onChange={e => maj('prix', e.target.value)}
                  className={champClasse} style={champStyle} />
              </Champ>
              {suggestion && (
                <div className="rounded-lg border p-3 text-xs flex flex-col gap-1.5" style={{ borderColor: 'var(--f-border)', background: 'var(--f-bg-subtle)' }}>
                  {suggestion.donneesSuffisantes ? (
                    <>
                      <span style={{ color: 'var(--f-text)' }}>
                        Conseillé : <strong style={{ color: 'var(--f-accent)' }}>{suggestion.prix} €</strong>
                        {' '}(revient {suggestion.prixRevient.toFixed(2)} € + {suggestion.marge} %)
                      </span>
                      {fourchettePoids(suggestion.poidsG) && <span style={{ color: 'var(--f-muted)' }}>Poids moyen : {fourchettePoids(suggestion.poidsG)}</span>}
                      {String(form.prix) !== String(suggestion.prix) && (
                        <button type="button" onClick={() => maj('prix', suggestion.prix)}
                          className="self-start flex items-center gap-1 font-semibold" style={{ color: 'var(--f-accent)' }}>
                          <Sparkles size={13} /> Appliquer {suggestion.prix} €
                        </button>
                      )}
                    </>
                  ) : (
                    <span style={{ color: 'var(--f-muted)' }}>Pas assez de relevés de prix/poids pour cette pièce dans la bibliothèque.</span>
                  )}
                </div>
              )}
            </div>

            <Champ label="Description">
              <textarea value={form.description || ''} onChange={e => maj('description', e.target.value)} rows={3}
                placeholder="Ce qui rend ce produit unique…" className={champClasse + ' resize-y'} style={champStyle} />
            </Champ>

            <button type="button" onClick={() => maj('visible', !form.visible)}
              className="self-start flex items-center gap-2 text-sm px-3 py-2 rounded-lg border"
              style={form.visible
                ? { borderColor: 'var(--f-success)', color: 'var(--f-success)', background: 'rgba(130,186,94,0.1)' }
                : { borderColor: 'var(--f-border)', color: 'var(--f-muted)' }}>
              {form.visible ? <Eye size={16} /> : <EyeOff size={16} />}
              {form.visible ? 'En vente sur la boutique' : 'Masqué (brouillon)'}
            </button>
          </Bloc>

          <Bloc titre="Ce que le client pourra choisir à la commande">
            {!optionsPerso ? (
              <div className="flex flex-col gap-2 text-sm" style={{ color: 'var(--f-text)' }}>
                <p><strong style={{ color: 'var(--f-heading)' }}>Épices ({epicesProposees.length}) :</strong> {epicesProposees.join(', ') || 'aucune'}</p>
                <p><strong style={{ color: 'var(--f-heading)' }}>Inserts ({insertsProposes.length}) :</strong> {insertsProposes.join(', ') || 'aucun'}</p>
                <p className="text-xs" style={{ color: 'var(--f-muted)' }}>
                  {form.categorie_id
                    ? `Réglé automatiquement pour la catégorie « ${nomCategorie} » (modifiable dans Épices & inserts).`
                    : 'Choisissez une catégorie : les options correspondantes seront proposées automatiquement.'}
                </p>
                <button type="button" onClick={() => setOptionsPerso(true)}
                  className="self-start flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--f-accent)' }}>
                  <SlidersHorizontal size={13} /> Ajuster pour ce produit uniquement
                </button>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center gap-2 rounded-lg border px-3 py-2 text-xs" style={{ borderColor: 'var(--f-border)', background: 'var(--f-bg-subtle)', color: 'var(--f-text)' }}>
                  <SlidersHorizontal size={13} style={{ color: 'var(--f-accent)' }} />
                  <span className="flex-1 min-w-0">Ajusté à la main pour ce produit : le changement de catégorie ne modifie pas ces choix.</span>
                  {form.categorie_id && (
                    <button type="button" onClick={revenirAuxOptionsDeLaCategorie} className="flex items-center gap-1 font-semibold" style={{ color: 'var(--f-accent)' }}>
                      <RotateCcw size={13} /> Revenir au réglage « {nomCategorie} »
                    </button>
                  )}
                </div>
                <ChoixOptions titre="Épices" table="epices" options={catalogue.epices} categorieId={form.categorie_id}
                  selection={form.epices} onChange={v => maj('epices', v)} onCree={o => onOptionCreee('epices', o)}
                  aide="Le client choisit parmi celles-ci. La 1re est incluse, chaque épice en plus coûte 0,20 €." />
                <div className="h-px" style={{ background: 'var(--f-border)' }} />
                <ChoixOptions titre="Inserts / garnitures" table="inserts" options={catalogue.inserts} categorieId={form.categorie_id}
                  selection={form.inserts} onChange={v => maj('inserts', v)} onCree={o => onOptionCreee('inserts', o)} />
                <button type="button" onClick={revenirAuxOptionsDeLaCategorie}
                  className="self-start flex items-center gap-1.5 text-xs" style={{ color: 'var(--f-muted)' }}>
                  <RotateCcw size={13} /> Revenir au réglage de la catégorie
                </button>
              </>
            )}
          </Bloc>

          <Bloc titre="Informations alimentaires">
            <Champ label="Allergènes">
              <textarea value={form.allergenes || ''} onChange={e => maj('allergenes', e.target.value)} rows={2}
                placeholder="ex : moutarde, céleri, sulfites — ou « Aucun allergène majeur »" className={champClasse + ' resize-y'} style={champStyle} />
            </Champ>
            <Champ label="Conservation / DLC">
              <textarea value={form.conservation || ''} onChange={e => maj('conservation', e.target.value)} rows={2}
                placeholder="ex : 3 semaines sous vide entre 0 et 4 °C" className={champClasse + ' resize-y'} style={champStyle} />
            </Champ>
          </Bloc>
        </div>

        <footer className="flex flex-wrap items-center justify-end gap-2 px-5 py-3 border-t" style={{ borderColor: 'var(--f-border)', background: 'var(--f-sidebar)' }}>
          <span className="text-[11px] mr-auto hidden sm:block" style={{ color: 'var(--f-muted)' }}>Ctrl + Entrée pour enregistrer · Échap pour fermer</span>
          {form.visible && (
            <Button variant="ghost" size="sm" disabled={enregistrement} onClick={() => enregistrer(false, true)} icon={<EyeOff size={15} />}>
              Enregistrer en brouillon
            </Button>
          )}
          {!produit.id && (
            <Button variant="secondary" size="sm" disabled={enregistrement} onClick={() => enregistrer(true)} icon={<CopyPlus size={15} />}>
              Enregistrer et créer le suivant
            </Button>
          )}
          <Button size="sm" disabled={enregistrement} onClick={() => enregistrer(false)} icon={<Save size={15} />}>
            {enregistrement ? 'Enregistrement…' : 'Enregistrer'}
          </Button>
        </footer>
      </motion.aside>
    </>
  )
}

export default EditeurProduit
