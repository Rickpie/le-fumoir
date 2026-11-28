import { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { X, Sparkles, Save, CopyPlus, Eye, EyeOff } from 'lucide-react'
import ZonePhotos from './ZonePhotos'
import ChoixOptions from './ChoixOptions'
import { enregistrerProduit } from './donnees'
import { fourchettePoids } from '../../../utils/prixSuggere'
import Button from '../../../components/ui/Button'
import { useNotifications } from '../../../context/NotificationContext'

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
  const { notifier } = useNotifications()
  const [form, setForm] = useState(() => versFormulaire(produit))
  const [enregistrement, setEnregistrement] = useState(false)
  const maj = (champ, valeur) => setForm(f => ({ ...f, [champ]: valeur }))

  const piecesDeLaCategorie = catalogue.morceaux.filter(m => !form.categorie_id || m.categorie_id === form.categorie_id)
  const suggestion = useMemo(
    () => (form.morceau_id ? catalogue.prixSuggerePour(form.morceau_id) : null),
    [form.morceau_id, catalogue],
  )

  function choisirPiece(morceauId) {
    const piece = catalogue.morceaux.find(m => m.id === morceauId)
    const sugg = morceauId ? catalogue.prixSuggerePour(morceauId) : null
    setForm(f => ({
      ...f,
      morceau_id: morceauId,
      categorie_id: piece?.categorie_id || f.categorie_id,
      nom: f.nom || piece?.nom || '',
      prix: f.prix === '' && sugg?.donneesSuffisantes ? sugg.prix : f.prix,
    }))
  }

  async function enregistrer(enchainer = false) {
    if (!form.nom.trim()) return notifier('Donnez un nom au produit.', 'erreur')
    if (!form.categorie_id) return notifier('Choisissez une catégorie.', 'erreur')
    if (!(parseFloat(form.prix) > 0)) return notifier('Indiquez un prix de vente.', 'erreur')

    setEnregistrement(true)
    const [principale, ...autres] = form.photos
    try {
      const id = await enregistrerProduit({
        ...form,
        photo_url: principale?.url || null,
        photo_legende: principale?.legende || null,
        photos: autres,
      })
      notifier(`« ${form.nom.trim()} » ${produit.id ? 'mis à jour' : 'créé'}${form.visible ? '' : ' (masqué de la boutique)'}`)
      onEnregistre(id, enchainer ? {
        categorie_id: form.categorie_id, epices: form.epices, inserts: form.inserts,
        allergenes: form.allergenes, conservation: form.conservation, visible: form.visible,
      } : null)
    } catch (e) {
      notifier('Enregistrement impossible : ' + e.message, 'erreur')
    }
    setEnregistrement(false)
  }

  // Raccourcis : Échap pour fermer, Ctrl+Entrée (ou Ctrl+S) pour enregistrer
  useEffect(() => {
    const surTouche = e => {
      if (e.key === 'Escape') onFerme()
      if ((e.ctrlKey || e.metaKey) && (e.key === 'Enter' || e.key === 's')) { e.preventDefault(); enregistrer(false) }
    }
    window.addEventListener('keydown', surTouche)
    return () => window.removeEventListener('keydown', surTouche)
  })

  return (
    <>
      <motion.div className="fixed inset-0 z-40" style={{ background: 'rgba(0,0,0,0.55)' }}
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onFerme} />
      <motion.aside
        className="fixed top-0 right-0 bottom-0 z-50 w-full max-w-2xl flex flex-col border-l"
        style={{ background: 'var(--f-bg)', borderColor: 'var(--f-border)' }}
        initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'spring', damping: 30, stiffness: 300 }}
      >
        <header className="flex items-center justify-between gap-3 px-5 py-4 border-b" style={{ borderColor: 'var(--f-border)' }}>
          <h2 className="text-xl truncate" style={{ color: 'var(--f-heading)' }}>{produit.id ? form.nom || 'Produit' : 'Nouveau produit'}</h2>
          <button onClick={onFerme} aria-label="Fermer" style={{ color: 'var(--f-muted)' }}><X size={22} /></button>
        </header>

        <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-4">
          <Bloc titre="Photos">
            <ZonePhotos photos={form.photos} onChange={fn => setForm(f => ({ ...f, photos: typeof fn === 'function' ? fn(f.photos) : fn }))} />
          </Bloc>

          <Bloc titre="Essentiel">
            <div className="grid sm:grid-cols-2 gap-3">
              <Champ label="Catégorie *">
                <select value={form.categorie_id || ''} onChange={e => setForm(f => ({ ...f, categorie_id: e.target.value, morceau_id: '' }))}
                  className={champClasse} style={champStyle}>
                  <option value="">— Choisir —</option>
                  {catalogue.categories.map(c => <option key={c.id} value={c.id}>{c.nom}</option>)}
                </select>
              </Champ>
              <Champ label="Pièce de la bibliothèque" aide="Remplit le nom et le prix conseillé">
                <select value={form.morceau_id || ''} onChange={e => choisirPiece(e.target.value)} className={champClasse} style={champStyle}>
                  <option value="">— Aucune —</option>
                  {piecesDeLaCategorie.map(m => <option key={m.id} value={m.id}>{m.nom}</option>)}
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

          <Bloc titre="Options proposées au client">
            <ChoixOptions titre="Épices" table="epices" options={catalogue.epices}
              selection={form.epices} onChange={v => maj('epices', v)} onCree={o => onOptionCreee('epices', o)}
              aide="La 1re épice est incluse, chaque épice en plus coûte 0,20 € au client." />
            <div className="h-px" style={{ background: 'var(--f-border)' }} />
            <ChoixOptions titre="Inserts / garnitures" table="inserts" options={catalogue.inserts}
              selection={form.inserts} onChange={v => maj('inserts', v)} onCree={o => onOptionCreee('inserts', o)} />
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
