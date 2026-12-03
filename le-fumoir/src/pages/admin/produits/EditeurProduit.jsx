import { useEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { X, Sparkles, Save, CopyPlus, Eye, EyeOff } from 'lucide-react'
import ZonePhotos from './ZonePhotos'
import OptionsProduit from './OptionsProduit'
import FormatsProduit from './FormatsProduit'
import { TEXTE_CONSERVATION_DEFAUT } from '../../../utils/conservation'
import { enregistrerProduit, optionsParDefaut } from './donnees'
import { supabase } from '../../../supabase'
import { fourchettePoids } from '../../../utils/prixSuggere'
import Button from '../../../components/ui/Button'
import { useNotifications } from '../../../context/NotificationContext'
import { deuxDecimales } from '../../../utils/montant'

const NOUVELLE_PIECE = '__nouvelle__'
const NOUVELLE_CATEGORIE = '__nouvelle_categorie__'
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
    prix: deuxDecimales(p.prix),
    formats: (p.formats || []).map(f => ({ ...f, prix: deuxDecimales(f.prix), cout_emballage: deuxDecimales(f.cout_emballage ?? 0) })),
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
  const [enregistrement, setEnregistrement] = useState(false)

  // Fiche telle qu'à l'ouverture : sert à savoir s'il y a des modifications à ne pas perdre
  const [formInitial] = useState(() => JSON.stringify(form))
  const confirmationOuverte = useRef(false)
  // Épices / inserts créés depuis cette fiche : supprimés si on ferme sans enregistrer
  const optionsCreees = useRef([])
  function optionCreee(table, option) {
    optionsCreees.current.push({ table, id: option.id })
    onOptionCreee(table, option)
  }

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
    for (const { table, id } of optionsCreees.current) await supabase.from(table).delete().eq('id', id)
    onFerme()
  }
  const maj = (champ, valeur) => setForm(f => ({ ...f, [champ]: valeur }))

  // Pièces de la catégorie choisie (+ la pièce actuelle du produit : elle suivra la catégorie à l'enregistrement)
  // Pièce à laquelle la fiche était reliée à l'ouverture (fiche ouverte depuis sa ligne de la Bibliothèque)
  const [pieceInitiale] = useState(() => catalogue.morceaux.find(m => m.id === produit.morceau_id) || null)
  const piecesDeLaCategorie = catalogue.morceaux.filter(m => !form.categorie_id || m.categorie_id === form.categorie_id || m.id === form.morceau_id)
  const suggestion = useMemo(
    () => (form.morceau_id ? catalogue.prixSuggerePour(form.morceau_id) : null),
    [form.morceau_id, catalogue],
  )

  // Applique la catégorie et ses options, en gardant ce qui a été ajouté ou retiré pour ce produit seulement
  function avecCategorie(f, categorieId) {
    const ancien = optionsParDefaut(catalogue, f.categorie_id)
    const nouveau = optionsParDefaut(catalogue, categorieId)
    const ajuste = t => [...new Set([
      ...nouveau[t].filter(id => !(ancien[t].includes(id) && !f[t].includes(id))), // sauf celles retirées à la main
      ...f[t].filter(id => !ancien[t].includes(id)), // + celles ajoutées à la main
    ])]
    return { ...f, categorie_id: categorieId, epices: ajuste('epices'), inserts: ajuste('inserts') }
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

  // Le produit et sa pièce restent ensemble : changer la catégorie garde la pièce, qui sera déplacée à l'enregistrement
  function changerCategorie(categorieId) {
    setForm(f => avecCategorie(f, categorieId))
  }

  // Crée la pièce dans la bibliothèque sans quitter la fiche (prix et poids à relever plus tard)
  // Nouvelle catégorie (ex : Agneau) créée sans quitter la fiche ; elle apparaît aussi dans la Bibliothèque
  async function creerCategorie() {
    const nom = (await demanderTexte('Nom de la nouvelle catégorie (ex : Agneau, Volaille…) :', {
      titre: 'Nouvelle catégorie', texteBouton: 'Créer la catégorie',
    }))?.trim()
    if (!nom) return
    const ordre = Math.max(0, ...catalogue.categories.map(c => c.ordre || 0)) + 1
    const { data, error } = await supabase.from('categories').insert({ nom, ordre, est_viande: true }).select().single()
    if (error) return notifier('Catégorie non créée : ' + error.message, 'erreur')
    onOptionCreee('categories', data)
    changerCategorie(data.id)
    notifier(`Catégorie « ${nom} » créée. Réglez ses épices et inserts depuis la Bibliothèque (bouton « Épices & inserts »).`)
  }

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

  const nomCategorie = catalogue.categories.find(c => c.id === form.categorie_id)?.nom

  // brouillon = enregistré mais masqué de la boutique : prix et photos peuvent attendre
  async function enregistrer(enchainer = false, brouillon = false) {
    const visible = brouillon ? false : form.visible
    if (!form.nom.trim()) return notifier('Donnez un nom au produit.', 'erreur')
    if (!form.categorie_id) return notifier('Choisissez une catégorie.', 'erreur')
    if (form.formats.some(f => !f.nom.trim())) return notifier('Donnez un nom à chaque format (ex : « 250 ml »).', 'erreur')
    if (visible && form.formats.length && form.formats.some(f => !(parseFloat(f.prix) > 0))) {
      return notifier('Chaque format doit avoir un prix pour être mis en vente (ou enregistrez en brouillon).', 'erreur')
    }
    if (visible && !form.formats.length && !(parseFloat(form.prix) > 0)) {
      return notifier('Indiquez un prix de vente, ou enregistrez en brouillon pour le compléter plus tard.', 'erreur')
    }

    setEnregistrement(true)
    const [principale, ...autres] = form.photos
    try {
      // La pièce suit la catégorie du produit (une ligne de la Bibliothèque = la pièce + son produit)
      const piece = catalogue.morceaux.find(m => m.id === form.morceau_id)
      if (piece && piece.categorie_id !== form.categorie_id) {
        const { error } = await supabase.from('morceaux').update({ categorie_id: form.categorie_id }).eq('id', piece.id)
        if (error) throw error
        // les autres produits de la même pièce (copies) suivent aussi
        const { error: errCopies } = await supabase.from('produits').update({ categorie_id: form.categorie_id }).eq('morceau_id', piece.id)
        if (errCopies) throw errCopies
      }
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
        allergenes: form.allergenes, conservation_modele_id: form.conservation_modele_id, visible,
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
                <select value={form.categorie_id || ''} onChange={e => (e.target.value === NOUVELLE_CATEGORIE ? creerCategorie() : changerCategorie(e.target.value))}
                  className={champClasse} style={champStyle}>
                  <option value="">— Choisir —</option>
                  {catalogue.categories.map(c => <option key={c.id} value={c.id}>{c.nom}</option>)}
                  <option value={NOUVELLE_CATEGORIE}>+ Nouvelle catégorie…</option>
                </select>
              </Champ>
              {/* Fiche ouverte depuis sa ligne de la Bibliothèque : la pièce est déjà connue, rien à afficher.
                  Fiche « à relier » seulement : on la rattache à une pièce pour avoir le prix conseillé. */}
              {!pieceInitiale && (
                <Champ label="Relier à une pièce de la Bibliothèque" aide="Donne le prix conseillé">
                  <select value={form.morceau_id || ''} onChange={e => e.target.value === NOUVELLE_PIECE ? creerPiece() : choisirPiece(e.target.value)}
                    className={champClasse} style={champStyle}>
                    <option value="">— Aucune —</option>
                    {piecesDeLaCategorie.map(m => <option key={m.id} value={m.id}>{m.nom}</option>)}
                    {form.categorie_id && <option value={NOUVELLE_PIECE}>+ Nouvelle pièce…</option>}
                  </select>
                </Champ>
              )}
            </div>

            <Champ label="Nom du produit *">
              <input value={form.nom} onChange={e => maj('nom', e.target.value)} autoFocus={!produit.id}
                placeholder="ex : Poitrine de porc fumée" className={champClasse} style={champStyle} />
            </Champ>

            {form.formats.length ? (
              <p className="text-sm" style={{ color: 'var(--f-text)' }}>
                Prix : <strong style={{ color: 'var(--f-heading)' }}>selon le format</strong> (voir « Formats » ci-dessous) — affiché « à partir de {Math.min(...form.formats.map(f => parseFloat(f.prix) || 0)).toFixed(2)} € » en boutique.
              </p>
            ) : (
            <div className="grid sm:grid-cols-2 gap-3 items-start">
                <Champ label="Prix de vente (€) *">
                  <input type="number" step="0.01" min="0" value={form.prix} onChange={e => maj('prix', e.target.value)} onBlur={e => maj('prix', deuxDecimales(e.target.value))}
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
                        {parseFloat(form.prix) !== suggestion.prix && (
                          <button type="button" onClick={() => maj('prix', deuxDecimales(suggestion.prix))}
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
            )}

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

          <Bloc titre="Formats (contenances)">
            <FormatsProduit formats={form.formats} onChange={v => maj('formats', v)} catalogue={catalogue} morceauId={form.morceau_id} />
          </Bloc>

          <Bloc titre="Ce que le client pourra choisir à la commande">
            <OptionsProduit catalogue={catalogue} categorieId={form.categorie_id} nomCategorie={nomCategorie}
              selection={{ epices: form.epices, inserts: form.inserts }} onChange={maj} onCree={optionCreee} />
          </Bloc>

          <Bloc titre="Informations alimentaires">
            <Champ label="Allergènes">
              <textarea value={form.allergenes || ''} onChange={e => maj('allergenes', e.target.value)} rows={2}
                placeholder="ex : moutarde, céleri, sulfites — ou « Aucun allergène majeur »" className={champClasse + ' resize-y'} style={champStyle} />
            </Champ>
            <Champ label="Conservation">
              <select value={form.conservation_modele_id || ''} onChange={e => maj('conservation_modele_id', e.target.value)}
                className={champClasse} style={champStyle}>
                <option value="">Texte par défaut</option>
                {(catalogue.modelesConservation || []).map(m => <option key={m.id} value={m.id}>{m.nom}</option>)}
              </select>
              <p className="text-xs mt-1" style={{ color: 'var(--f-muted)' }}>
                « {(catalogue.modelesConservation || []).find(m => m.id === form.conservation_modele_id)?.texte || TEXTE_CONSERVATION_DEFAUT} »
                {' '}— modèles à gérer dans Catalogue → Conservation.
              </p>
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
